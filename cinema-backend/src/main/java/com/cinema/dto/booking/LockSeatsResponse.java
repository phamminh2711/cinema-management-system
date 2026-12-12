package com.cinema.dto.booking;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class LockSeatsResponse {
    private Long showtimeId;
    private List<Long> lockedSeatIds;
    private long expiresInSeconds;
    private LocalDateTime expiresAt;
}