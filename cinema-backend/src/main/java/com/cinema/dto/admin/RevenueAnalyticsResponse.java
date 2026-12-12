package com.cinema.dto.admin;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
public class RevenueAnalyticsResponse {
    private LocalDate fromDate;
    private LocalDate toDate;
    private BigDecimal totalRevenue;
    private long totalPaidBookings;
    private long totalTicketsSold;
    private double averageOccupancyRate;
    private List<DailyRevenueItem> dailyRevenue;
    private List<MonthlyRevenueItem> monthlyRevenue;
    private List<MovieRevenueItem> movieRevenue;

    @Data
    @Builder
    public static class DailyRevenueItem {
        private String date;
        private BigDecimal revenue;
        private long bookingsCount;
    }

    @Data
    @Builder
    public static class MonthlyRevenueItem {
        private String month;
        private BigDecimal revenue;
        private long bookingsCount;
    }

    @Data
    @Builder
    public static class MovieRevenueItem {
        private String movieId;
        private String movieTitle;
        private BigDecimal revenue;
        private long ticketsSold;
    }
}