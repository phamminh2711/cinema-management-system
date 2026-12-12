package com.cinema.dto.booking;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class CheckInResponse {
    private String bookingCode;
    private String customerName;
    private String movieTitle;
    private String cinemaName;
    private String roomName;
    private LocalDateTime startTime;
    private List<String> seats;
    private LocalDateTime checkedInAt;
    private String message;
}