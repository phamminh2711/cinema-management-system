package com.cinema.service;

import com.cinema.dto.admin.RevenueAnalyticsResponse;
import com.cinema.dto.admin.RevenueAnalyticsResponse.DailyRevenueItem;
import com.cinema.dto.admin.RevenueAnalyticsResponse.MonthlyRevenueItem;
import com.cinema.dto.admin.RevenueAnalyticsResponse.MovieRevenueItem;
import com.cinema.entity.Booking;
import com.cinema.entity.Showtime;
import com.cinema.entity.enums.BookingStatus;
import com.cinema.entity.enums.ShowtimeStatus;
import com.cinema.entity.mongo.Movie;
import com.cinema.repository.BookingRepository;
import com.cinema.repository.BookingTicketRepository;
import com.cinema.repository.MovieRepository;
import com.cinema.repository.ShowtimeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminAnalyticsService {

    private final BookingRepository bookingRepository;
    private final BookingTicketRepository bookingTicketRepository;
    private final ShowtimeRepository showtimeRepository;
    private final MovieRepository movieRepository;

    @Transactional(readOnly = true)
    public RevenueAnalyticsResponse getRevenueAnalytics(LocalDate fromDate, LocalDate toDate) {
        LocalDate effectiveTo = (toDate != null) ? toDate : LocalDate.now();
        LocalDate effectiveFrom = (fromDate != null) ? fromDate : effectiveTo.minusDays(29);

        LocalDateTime startDateTime = effectiveFrom.atStartOfDay();
        LocalDateTime endDateTime = effectiveTo.atTime(LocalTime.MAX);

        List<Booking> paidBookings = bookingRepository.findByStatusAndCreatedAtBetween(
                BookingStatus.PAID, startDateTime, endDateTime
        );

        Map<String, String> movieTitleMap = movieRepository.findAll().stream()
                .collect(Collectors.toMap(Movie::getId, Movie::getTitle, (a, b) -> a));

        BigDecimal totalRevenue = paidBookings.stream()
                .map(Booking::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // 1. Doanh thu theo ngày
        Map<LocalDate, List<Booking>> byDate = paidBookings.stream()
                .collect(Collectors.groupingBy(b -> b.getCreatedAt().toLocalDate(), TreeMap::new, Collectors.toList()));

        List<DailyRevenueItem> dailyRevenue = byDate.entrySet().stream()
                .map(entry -> DailyRevenueItem.builder()
                        .date(entry.getKey().toString())
                        .revenue(entry.getValue().stream().map(Booking::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add))
                        .bookingsCount(entry.getValue().size())
                        .build())
                .toList();

        // 2. Doanh thu theo tháng
        Map<YearMonth, List<Booking>> byMonth = paidBookings.stream()
                .collect(Collectors.groupingBy(b -> YearMonth.from(b.getCreatedAt()), TreeMap::new, Collectors.toList()));

        List<MonthlyRevenueItem> monthlyRevenue = byMonth.entrySet().stream()
                .map(entry -> MonthlyRevenueItem.builder()
                        .month(entry.getKey().toString())
                        .revenue(entry.getValue().stream().map(Booking::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add))
                        .bookingsCount(entry.getValue().size())
                        .build())
                .toList();

        // 3. Doanh thu theo phim & tổng số vé bán ra
        Map<String, BigDecimal> movieRevAcc = new HashMap<>();
        Map<String, Long> movieTicketAcc = new HashMap<>();
        long totalTicketsSold = 0;

        for (Booking booking : paidBookings) {
            String movieId = booking.getShowtime().getMovieMongoId();
            long ticketsInBooking = bookingTicketRepository.countByShowtimeIdAndBookingStatus(
                    booking.getShowtime().getId(), BookingStatus.PAID
            );
            movieRevAcc.merge(movieId, booking.getTotalAmount(), BigDecimal::add);
        }

        List<Showtime> showtimesInPeriod = showtimeRepository.findByStartTimeBetweenOrderByStartTimeAsc(
                startDateTime, endDateTime
        );

        long totalCapacity = 0;
        long soldSeatsInShowtimes = 0;

        for (Showtime st : showtimesInPeriod) {
            if (st.getStatus() == ShowtimeStatus.CANCELLED) continue;
            long roomCapacity = (long) st.getRoom().getTotalRows() * st.getRoom().getTotalCols();
            long soldCount = bookingTicketRepository.countByShowtimeIdAndBookingStatus(st.getId(), BookingStatus.PAID);

            totalCapacity += roomCapacity;
            soldSeatsInShowtimes += soldCount;
            movieTicketAcc.merge(st.getMovieMongoId(), soldCount, Long::sum);
        }

        totalTicketsSold = soldSeatsInShowtimes;
        double averageOccupancyRate = totalCapacity > 0
                ? Math.round((soldSeatsInShowtimes * 10000.0) / totalCapacity) / 100.0
                : 0.0;

        Set<String> allMovieIds = new HashSet<>();
        allMovieIds.addAll(movieRevAcc.keySet());
        allMovieIds.addAll(movieTicketAcc.keySet());

        List<MovieRevenueItem> movieRevenue = allMovieIds.stream()
                .map(movieId -> MovieRevenueItem.builder()
                        .movieId(movieId)
                        .movieTitle(movieTitleMap.getOrDefault(movieId, "Phim không xác định"))
                        .revenue(movieRevAcc.getOrDefault(movieId, BigDecimal.ZERO))
                        .ticketsSold(movieTicketAcc.getOrDefault(movieId, 0L))
                        .build())
                .sorted(Comparator.comparing(MovieRevenueItem::getRevenue).reversed())
                .toList();

        return RevenueAnalyticsResponse.builder()
                .fromDate(effectiveFrom)
                .toDate(effectiveTo)
                .totalRevenue(totalRevenue)
                .totalPaidBookings(paidBookings.size())
                .totalTicketsSold(totalTicketsSold)
                .averageOccupancyRate(averageOccupancyRate)
                .dailyRevenue(dailyRevenue)
                .monthlyRevenue(monthlyRevenue)
                .movieRevenue(movieRevenue)
                .build();
    }
}