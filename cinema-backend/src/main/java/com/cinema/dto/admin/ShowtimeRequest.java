package com.cinema.dto.admin;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class ShowtimeRequest {

    @NotBlank(message = "ID phim (MongoDB) không được để trống")
    private String movieMongoId;

    @NotNull(message = "ID phòng chiếu không được để trống")
    private Long roomId;

    @NotNull(message = "Thời gian bắt đầu không được để trống")
    @Future(message = "Thời gian bắt đầu suất chiếu phải ở tương lai")
    private LocalDateTime startTime;

    @NotNull(message = "Giá vé cơ bản không được để trống")
    @DecimalMin(value = "10000", message = "Giá vé cơ bản tối thiểu 10.000 VNĐ")
    private BigDecimal basePrice;
}