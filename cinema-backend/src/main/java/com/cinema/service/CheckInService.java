package com.cinema.service;

import com.cinema.dto.booking.CheckInResponse;
import com.cinema.entity.Booking;
import com.cinema.entity.BookingTicket;
import com.cinema.entity.Showtime;
import com.cinema.entity.enums.BookingStatus;
import com.cinema.entity.enums.ShowtimeStatus;
import com.cinema.entity.mongo.Movie;
import com.cinema.exception.BadRequestException;
import com.cinema.exception.ConflictException;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.BookingRepository;
import com.cinema.repository.BookingTicketRepository;
import com.cinema.repository.MovieRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CheckInService {

    private final BookingRepository bookingRepository;
    private final BookingTicketRepository bookingTicketRepository;
    private final MovieRepository movieRepository;

    @Transactional
    public CheckInResponse checkInTicket(String rawBookingCode) {
        String bookingCode = rawBookingCode.trim().toUpperCase();

        Booking booking = bookingRepository.findByBookingCode(bookingCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã vé: " + bookingCode));

        if (booking.getStatus() != BookingStatus.PAID) {
            throw new BadRequestException("Vé không hợp lệ để vào rạp (Trạng thái hiện tại: " + booking.getStatus() + ")");
        }

        if (Boolean.TRUE.equals(booking.getIsCheckedIn())) {
            throw new ConflictException("Cảnh báo: Mã vé " + bookingCode + " đã được check-in trước đó!");
        }

        Showtime showtime = booking.getShowtime();
        if (showtime.getStatus() == ShowtimeStatus.CANCELLED) {
            throw new BadRequestException("Suất chiếu của vé này đã bị hủy");
        }

        if (LocalDateTime.now().isAfter(showtime.getEndTime())) {
            throw new BadRequestException("Vé đã hết hạn sử dụng do suất chiếu đã kết thúc");
        }

        booking.setIsCheckedIn(true);
        bookingRepository.save(booking);

        List<BookingTicket> tickets = bookingTicketRepository.findByBookingId(booking.getId());
        List<String> seatCodes = tickets.stream()
                .map(t -> t.getSeat().getRowLabel() + t.getSeat().getSeatNumber())
                .toList();

        String movieTitle = movieRepository.findById(showtime.getMovieMongoId())
                .map(Movie::getTitle)
                .orElse("Phim chiếu rạp");

        return CheckInResponse.builder()
                .bookingCode(booking.getBookingCode())
                .customerName(booking.getUser().getFullName())
                .movieTitle(movieTitle)
                .cinemaName(showtime.getRoom().getCinema().getName())
                .roomName(showtime.getRoom().getName())
                .startTime(showtime.getStartTime())
                .seats(seatCodes)
                .checkedInAt(LocalDateTime.now())
                .message("Soát vé thành công! Mời khách vào phòng chiếu.")
                .build();
    }
}