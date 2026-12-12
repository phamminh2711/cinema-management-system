package com.cinema.dto.booking;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ReviewRequest {

    @NotNull(message = "Điểm đánh giá không được để trống")
    @Min(value = 1, message = "Điểm đánh giá từ 1 đến 5 sao")
    @Max(value = 5, message = "Điểm đánh giá từ 1 đến 5 sao")
    private Integer rating;

    @NotBlank(message = "Nội dung bình luận không được để trống")
    private String comment;
}