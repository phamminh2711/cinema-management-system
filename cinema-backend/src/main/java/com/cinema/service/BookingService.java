package com.cinema.service;

import com.cinema.dto.booking.*;
import com.cinema.entity.*;
import com.cinema.entity.enums.BookingStatus;
import com.cinema.entity.enums.PaymentStatus;
import com.cinema.entity.mongo.Movie;
import com.cinema.entity.mongo.Review;
import com.cinema.exception.BadRequestException;
import com.cinema.exception.ConflictException;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class BookingService {

    public static final String BOOKING_META_PREFIX = "booking:meta:";

    private static final Map<String, ComboInfo> COMBO_CATALOG = Map.of(
            "COMBO_SOLO", new ComboInfo("Combo Solo (1 Bắp + 1 Nước)", new BigDecimal("79000")),
            "COMBO_COUPLE", new ComboInfo("Combo Couple (1 Bắp Lớn + 2 Nước)", new BigDecimal("119000")),
            "COMBO_FAMILY", new ComboInfo("Combo Family (2 Bắp Lớn + 4 Nước)", new BigDecimal("199000"))
    );

    private record ComboInfo(String name, BigDecimal price) {}

    private final BookingRepository bookingRepository;
    private final BookingTicketRepository bookingTicketRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final ShowtimeRepository showtimeRepository;
    private final SeatRepository seatRepository;
    private final MovieRepository movieRepository;
    private final ReviewRepository reviewRepository;
    private final SeatLockService seatLockService;
    private final PaymentService paymentService;
    private final RedisTemplate<String, Object> redisTemplate;

    @Transactional
    public BookingResponse createBooking(Long userId, CreateBookingRequest request, String clientIp) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        Showtime showtime = showtimeRepository.findById(request.getShowtimeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu"));

        List<Long> seatIds = request.getSeatIds().stream().distinct().sorted().toList();

        // 1. Xác nhận quyền giữ ghế hợp lệ trên Redis
        if (!seatLockService.verifySeatsLockedByUser(showtime.getId(), seatIds, userId)) {
            throw new ConflictException("Thời gian giữ ghế đã hết hạn hoặc ghế không thuộc phiên giữ của bạn. Vui lòng chọn lại ghế!");
        }

        // 2. Kiểm tra lần cuối trong MySQL tránh ghế đã bán
        if (bookingTicketRepository.existsByShowtimeIdAndSeatIdIn(showtime.getId(), seatIds)) {
            throw new ConflictException("Một trong các ghế bạn chọn đã được bán");
        }

        List<Seat> seats = seatRepository.findAllById(seatIds);
        if (seats.size() != seatIds.size()) {
            throw new BadRequestException("Danh sách ghế không hợp lệ");
        }

        // 3. Tính tổng tiền (Giá gốc + Phụ thu ghế + Combo bắp nước)
        BigDecimal seatsTotal = seats.stream()
                .map(seat -> showtime.getBasePrice().add(seat.getPriceSurcharge()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal combosTotal = BigDecimal.ZERO;
        List<String> comboSummaries = new ArrayList<>();
        if (request.getCombos() != null) {
            for (ComboOrderItem item : request.getCombos()) {
                ComboInfo info = COMBO_CATALOG.get(item.getComboCode().trim().toUpperCase());
                if (info == null) {
                    throw new BadRequestException("Mã combo không hợp lệ: " + item.getComboCode());
                }
                BigDecimal lineTotal = info.price().multiply(BigDecimal.valueOf(item.getQuantity()));
                combosTotal = combosTotal.add(lineTotal);
                comboSummaries.add(info.name() + " x" + item.getQuantity());
            }
        }

        BigDecimal totalAmount = seatsTotal.add(combosTotal);
        String bookingCode = generateUniqueBookingCode();

        // 4. Lưu đơn PENDING vào MySQL
        Booking booking = bookingRepository.save(Booking.builder()
                .bookingCode(bookingCode)
                .user(user)
                .showtime(showtime)
                .totalAmount(totalAmount)
                .status(BookingStatus.PENDING)
                .isCheckedIn(false)
                .build());

        paymentRepository.save(Payment.builder()
                .booking(booking)
                .provider(request.getProvider())
                .amount(totalAmount)
                .status(PaymentStatus.INIT)
                .build());

        // Lưu metadata ghế & combo tạm trên Redis (30 phút) để IPN chèn booking_tickets khi thanh toán thành công
        Map<String, Object> bookingMeta = new HashMap<>();
        bookingMeta.put("seatIds", seatIds);
        bookingMeta.put("combos", comboSummaries);
        redisTemplate.opsForValue().set(BOOKING_META_PREFIX + bookingCode, bookingMeta, 30, TimeUnit.MINUTES);

        // 5. Gọi cổng thanh toán tạo URL
        String paymentUrl = paymentService.createPaymentUrl(booking, request.getProvider(), clientIp);

        Movie movie = movieRepository.findById(showtime.getMovieMongoId()).orElse(null);
        List<String> seatCodes = seats.stream().map(s -> s.getRowLabel() + s.getSeatNumber()).toList();

        return BookingResponse.builder()
                .bookingId(booking.getId())
                .bookingCode(booking.getBookingCode())
                .showtimeId(showtime.getId())
                .movieMongoId(showtime.getMovieMongoId())
                .movieTitle(movie != null ? movie.getTitle() : "Phim đang cập nhật")
                .posterUrl(movie != null ? movie.getPosterUrl() : null)
                .cinemaName(showtime.getRoom().getCinema().getName())
                .roomName(showtime.getRoom().getName())
                .startTime(showtime.getStartTime())
                .seats(seatCodes)
                .combos(comboSummaries)
                .totalAmount(totalAmount)
                .status(booking.getStatus())
                .isCheckedIn(booking.getIsCheckedIn())
                .paymentUrl(paymentUrl)
                .createdAt(booking.getCreatedAt())
                .build();
    }

    @Transactional(readOnly = true)
    @SuppressWarnings("unchecked")
    public List<BookingResponse> getMyTickets(Long userId) {
        List<Booking> bookings = bookingRepository.findByUserIdOrderByCreatedAtDesc(userId);
        List<BookingResponse> responses = new ArrayList<>(bookings.size());

        for (Booking booking : bookings) {
            Showtime showtime = booking.getShowtime();
            Movie movie = movieRepository.findById(showtime.getMovieMongoId()).orElse(null);

            List<String> seatCodes;
            List<BookingTicket> tickets = bookingTicketRepository.findByBookingId(booking.getId());
            if (!tickets.isEmpty()) {
                seatCodes = tickets.stream()
                        .map(t -> t.getSeat().getRowLabel() + t.getSeat().getSeatNumber())
                        .toList();
            } else {
                Object metaObj = redisTemplate.opsForValue().get(BOOKING_META_PREFIX + booking.getBookingCode());
                if (metaObj instanceof Map<?, ?> metaMap && metaMap.get("seatIds") instanceof List<?> rawIds) {
                    List<Long> sIds = rawIds.stream().map(id -> Long.valueOf(id.toString())).toList();
                    seatCodes = seatRepository.findAllById(sIds).stream()
                            .map(s -> s.getRowLabel() + s.getSeatNumber())
                            .toList();
                } else {
                    seatCodes = List.of();
                }
            }

            responses.add(BookingResponse.builder()
                    .bookingId(booking.getId())
                    .bookingCode(booking.getBookingCode())
                    .showtimeId(showtime.getId())
                    .movieMongoId(showtime.getMovieMongoId())
                    .movieTitle(movie != null ? movie.getTitle() : "Phim đang cập nhật")
                    .posterUrl(movie != null ? movie.getPosterUrl() : null)
                    .cinemaName(showtime.getRoom().getCinema().getName())
                    .roomName(showtime.getRoom().getName())
                    .startTime(showtime.getStartTime())
                    .seats(seatCodes)
                    .totalAmount(booking.getTotalAmount())
                    .status(booking.getStatus())
                    .isCheckedIn(booking.getIsCheckedIn())
                    .createdAt(booking.getCreatedAt())
                    .build());
        }

        return responses;
    }

    public Review createMovieReview(Long userId, String movieId, ReviewRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        Movie movie = movieRepository.findById(movieId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim với ID: " + movieId));

        boolean hasPurchased = bookingTicketRepository.existsByBookingUserIdAndShowtimeMovieMongoIdAndBookingStatus(
                userId, movieId, BookingStatus.PAID
        );
        if (!hasPurchased) {
            throw new BadRequestException("Bạn chỉ có thể đánh giá sau khi đã mua vé thành công cho bộ phim này");
        }

        if (reviewRepository.existsByMovieIdAndUserId(movieId, userId)) {
            throw new ConflictException("Bạn đã gửi đánh giá cho bộ phim này rồi");
        }

        Review savedReview = reviewRepository.save(Review.builder()
                .movieId(movieId)
                .userId(user.getId())
                .userFullName(user.getFullName())
                .rating(request.getRating())
                .comment(request.getComment().trim())
                .verifiedPurchase(true)
                .createdAt(LocalDateTime.now())
                .build());

        List<Review> allReviews = reviewRepository.findByMovieIdOrderByCreatedAtDesc(movieId);
        double avg = allReviews.stream().mapToInt(Review::getRating).average().orElse(0.0);
        double roundedAvg = Math.round(avg * 10.0) / 10.0;

        movie.setRatingSummary(new Movie.RatingSummary(roundedAvg, allReviews.size()));
        movieRepository.save(movie);

        return savedReview;
    }

    private String generateUniqueBookingCode() {
        String datePart = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMdd"));
        for (int i = 0; i < 5; i++) {
            int randomNum = ThreadLocalRandom.current().nextInt(100000, 999999);
            String code = "TLU" + datePart + randomNum;
            if (bookingRepository.findByBookingCode(code).isEmpty()) {
                return code;
            }
        }
        return "TLU" + System.currentTimeMillis();
    }
}