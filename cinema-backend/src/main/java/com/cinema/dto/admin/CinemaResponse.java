package com.cinema.dto.admin;

import com.cinema.entity.Cinema;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CinemaResponse {
    private Long id;
    private String name;
    private String city;
    private String address;
    private Boolean isActive;

    public static CinemaResponse fromEntity(Cinema cinema) {
        return CinemaResponse.builder()
                .id(cinema.getId())
                .name(cinema.getName())
                .city(cinema.getCity())
                .address(cinema.getAddress())
                .isActive(cinema.getIsActive())
                .build();
    }
}