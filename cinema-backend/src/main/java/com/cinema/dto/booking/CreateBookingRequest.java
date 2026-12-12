package com.cinema.dto.booking;

import com.cinema.entity.enums.PaymentProvider;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class CreateBookingRequest {

    @NotNull(message = "ID suất chiếu không được để trống")
    private Long showtimeId;

    @NotEmpty(message = "Danh sách ghế đặt không được để trống")
    private List<Long> seatIds;

    @Valid
    private List<ComboOrderItem> combos;

    @NotNull(message = "Cổng thanh toán không được để trống (VNPAY hoặc MOMO)")
    private PaymentProvider provider;
}