package com.cinema.dto.admin;

import com.cinema.entity.Showtime;
import com.cinema.entity.enums.RoomType;
import com.cinema.entity.enums.ShowtimeStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class ShowtimeResponse {
    private Long id;
    private String movieMongoId;
    private String movieTitle;
    private Long cinemaId;
    private String cinemaName;
    private Long roomId;
    private String roomName;
    private RoomType roomType;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private BigDecimal basePrice;
    private ShowtimeStatus status;

    public static ShowtimeResponse fromEntity(Showtime showtime, String movieTitle) {
        return ShowtimeResponse.builder()
                .id(showtime.getId())
                .movieMongoId(showtime.getMovieMongoId())
                .movieTitle(movieTitle)
                .cinemaId(showtime.getRoom().getCinema().getId())
                .cinemaName(showtime.getRoom().getCinema().getName())
                .roomId(showtime.getRoom().getId())
                .roomName(showtime.getRoom().getName())
                .roomType(showtime.getRoom().getRoomType())
                .startTime(showtime.getStartTime())
                .endTime(showtime.getEndTime())
                .basePrice(showtime.getBasePrice())
                .status(showtime.getStatus())
                .build();
    }
}