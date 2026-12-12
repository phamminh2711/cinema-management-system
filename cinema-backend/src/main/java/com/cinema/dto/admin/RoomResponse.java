package com.cinema.dto.admin;

import com.cinema.entity.Room;
import com.cinema.entity.enums.RoomType;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class RoomResponse {
    private Long id;
    private Long cinemaId;
    private String cinemaName;
    private String name;
    private RoomType roomType;
    private Integer totalRows;
    private Integer totalCols;
    private Integer totalSeats;

    public static RoomResponse fromEntity(Room room) {
        return RoomResponse.builder()
                .id(room.getId())
                .cinemaId(room.getCinema().getId())
                .cinemaName(room.getCinema().getName())
                .name(room.getName())
                .roomType(room.getRoomType())
                .totalRows(room.getTotalRows())
                .totalCols(room.getTotalCols())
                .totalSeats(room.getTotalRows() * room.getTotalCols())
                .build();
    }
}