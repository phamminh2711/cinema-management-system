package com.cinema.dto.admin;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CinemaRequest {

    @NotBlank(message = "Tên cụm rạp không được để trống")
    private String name;

    @NotBlank(message = "Thành phố không được để trống")
    private String city;

    @NotBlank(message = "Địa chỉ không được để trống")
    private String address;

    private Boolean isActive;
}