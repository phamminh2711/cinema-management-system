package com.cinema.service;

import com.cinema.dto.admin.CinemaResponse;
import com.cinema.dto.admin.ShowtimeResponse;
import com.cinema.dto.catalog.ShowtimeSeatMapResponse;
import com.cinema.dto.catalog.ShowtimeSeatMapResponse.SeatStatusItem;
import com.cinema.entity.Room;
import com.cinema.entity.Seat;
import com.cinema.entity.Showtime;
import com.cinema.entity.mongo.Movie;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PublicShowtimeService {

    public static final String SEAT_MAP_CACHE_PREFIX = "cache:showtime:seats:";
    public static final String SEAT_LOCK_KEY_FORMAT = "lock:showtime:%d:seat:%d";

    private final CinemaRepository cinemaRepository;
    private final ShowtimeRepository showtimeRepository;
    private final SeatRepository seatRepository;
    private final BookingTicketRepository bookingTicketRepository;
    private final MovieRepository movieRepository;
    private final RedisTemplate<String, Object> redisTemplate;

    @Transactional(readOnly = true)
    public List<CinemaResponse> getActiveCinemas() {
        return cinemaRepository.findByIsActiveTrue().stream()
                .map(CinemaResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ShowtimeResponse> getShowtimes(String movieId, Long cinemaId, LocalDate date) {
        LocalDate targetDate = (date != null) ? date : LocalDate.now();
        LocalDateTime startOfDay = (date != null) ? targetDate.atStartOfDay() : LocalDateTime.now().minusMinutes(15);
        LocalDateTime endOfDay = (date != null) ? targetDate.atTime(LocalTime.MAX) : targetDate.plusDays(7).atTime(LocalTime.MAX);

        String normalizedMovieId = StringUtils.hasText(movieId) ? movieId.trim() : null;

        List<Showtime> showtimes = showtimeRepository.searchShowtimes(
                normalizedMovieId, cinemaId, startOfDay, endOfDay
        );

        Set<String> movieIds = showtimes.stream()
                .map(Showtime::getMovieMongoId)
                .collect(Collectors.toSet());

        Map<String, String> movieTitleMap = new HashMap<>();
        movieRepository.findAllById(movieIds)
                .forEach(movie -> movieTitleMap.put(movie.getId(), movie.getTitle()));

        return showtimes.stream()
                .map(st -> ShowtimeResponse.fromEntity(
                        st,
                        movieTitleMap.getOrDefault(st.getMovieMongoId(), "Phim đang cập nhật")
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public ShowtimeSeatMapResponse getShowtimeSeatMap(Long showtimeId) {
        String cacheKey = SEAT_MAP_CACHE_PREFIX + showtimeId;

        Object cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached instanceof ShowtimeSeatMapResponse cachedResponse) {
            return cachedResponse;
        }

        Showtime showtime = showtimeRepository.findById(showtimeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu với ID: " + showtimeId));

        Room room = showtime.getRoom();
        String movieTitle = movieRepository.findById(showtime.getMovieMongoId())
                .map(Movie::getTitle)
                .orElse("Phim đang cập nhật");

        List<Seat> seats = seatRepository.findByRoomIdOrderByRowLabelAscSeatNumberAsc(room.getId());
        Set<Long> soldSeatIds = new HashSet<>(bookingTicketRepository.findSoldSeatIdsByShowtimeId(showtimeId));

        List<String> lockKeys = seats.stream()
                .map(seat -> String.format(SEAT_LOCK_KEY_FORMAT, showtimeId, seat.getId()))
                .toList();

        List<Object> lockValues = lockKeys.isEmpty()
                ? List.of()
                : redisTemplate.opsForValue().multiGet(lockKeys);

        List<SeatStatusItem> seatItems = new ArrayList<>(seats.size());
        for (int i = 0; i < seats.size(); i++) {
            Seat seat = seats.get(i);
            Object lockVal = (lockValues != null && i < lockValues.size()) ? lockValues.get(i) : null;

            String status;
            Long lockedByUserId = null;

            if (soldSeatIds.contains(seat.getId())) {
                status = "SOLD";
            } else if (lockVal != null) {
                status = "LOCKED";
                lockedByUserId = Long.valueOf(lockVal.toString());
            } else {
                status = "AVAILABLE";
            }

            seatItems.add(SeatStatusItem.builder()
                    .seatId(seat.getId())
                    .rowLabel(seat.getRowLabel())
                    .seatNumber(seat.getSeatNumber())
                    .seatCode(seat.getRowLabel() + seat.getSeatNumber())
                    .seatType(seat.getSeatType().name())
                    .price(showtime.getBasePrice().add(seat.getPriceSurcharge()))
                    .status(status)
                    .lockedByUserId(lockedByUserId)
                    .build());
        }

        ShowtimeSeatMapResponse response = ShowtimeSeatMapResponse.builder()
                .showtimeId(showtime.getId())
                .movieMongoId(showtime.getMovieMongoId())
                .movieTitle(movieTitle)
                .cinemaName(room.getCinema().getName())
                .roomName(room.getName())
                .roomType(room.getRoomType().name())
                .startTime(showtime.getStartTime().toString())
                .basePrice(showtime.getBasePrice())
                .totalRows(room.getTotalRows())
                .totalCols(room.getTotalCols())
                .seats(seatItems)
                .build();

        redisTemplate.opsForValue().set(cacheKey, response, 30, TimeUnit.SECONDS);
        return response;
    }
}