package com.cinema.dto.admin;

import com.cinema.entity.enums.RoomType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class RoomRequest {

    @NotNull(message = "ID cụm rạp không được để trống")
    private Long cinemaId;

    @NotBlank(message = "Tên phòng chiếu không được để trống")
    private String name;

    @NotNull(message = "Loại phòng chiếu không được để trống (ROOM_2D, ROOM_3D, IMAX)")
    private RoomType roomType;

    @NotNull(message = "Số hàng ghế không được để trống")
    @Min(value = 3, message = "Số hàng ghế tối thiểu là 3")
    @Max(value = 26, message = "Số hàng ghế tối đa là 26 (A-Z)")
    private Integer totalRows;

    @NotNull(message = "Số cột ghế không được để trống")
    @Min(value = 4, message = "Số cột ghế tối thiểu là 4")
    @Max(value = 30, message = "Số cột ghế tối đa là 30")
    private Integer totalCols;

    private BigDecimal vipSurcharge;
    private BigDecimal coupleSurcharge;
}