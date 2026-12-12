package com.cinema.dto.booking;

import com.cinema.entity.enums.BookingStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class BookingResponse {
    private Long bookingId;
    private String bookingCode;
    private Long showtimeId;
    private String movieMongoId;
    private String movieTitle;
    private String posterUrl;
    private String cinemaName;
    private String roomName;
    private LocalDateTime startTime;
    private List<String> seats;
    private List<String> combos;
    private BigDecimal totalAmount;
    private BookingStatus status;
    private Boolean isCheckedIn;
    private String paymentUrl;
    private LocalDateTime createdAt;
}