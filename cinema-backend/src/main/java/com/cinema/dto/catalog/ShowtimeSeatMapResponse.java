package com.cinema.dto.catalog;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShowtimeSeatMapResponse {
    private Long showtimeId;
    private String movieMongoId;
    private String movieTitle;
    private String cinemaName;
    private String roomName;
    private String roomType;
    private String startTime;
    private BigDecimal basePrice;
    private Integer totalRows;
    private Integer totalCols;
    private List<SeatStatusItem> seats;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SeatStatusItem {
        private Long seatId;
        private String rowLabel;
        private Integer seatNumber;
        private String seatCode;
        private String seatType;
        private BigDecimal price;
        private String status;         // AVAILABLE, LOCKED, SOLD
        private Long lockedByUserId;   // ID người đang giữ ghế (null nếu AVAILABLE hoặc SOLD)
    }
}