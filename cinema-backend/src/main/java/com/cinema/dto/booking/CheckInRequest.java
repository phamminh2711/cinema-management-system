package com.cinema.dto.booking;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CheckInRequest {

    @NotBlank(message = "Mã đặt vé (bookingCode) không được để trống")
    private String bookingCode;
}