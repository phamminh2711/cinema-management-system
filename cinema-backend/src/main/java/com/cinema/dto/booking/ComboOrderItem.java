package com.cinema.dto.booking;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ComboOrderItem {

    @NotBlank(message = "Mã combo không được để trống")
    private String comboCode; // COMBO_SOLO, COMBO_COUPLE, COMBO_FAMILY

    @Min(value = 1, message = "Số lượng combo tối thiểu là 1")
    private int quantity;
}