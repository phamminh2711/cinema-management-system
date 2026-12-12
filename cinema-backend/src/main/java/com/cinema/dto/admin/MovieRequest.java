package com.cinema.dto.admin;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class MovieRequest {

    @NotBlank(message = "Tên phim không được để trống")
    private String title;

    private String slug;

    @NotBlank(message = "Mô tả phim không được để trống")
    private String description;

    @NotNull(message = "Thời lượng phim không được để trống")
    @Min(value = 30, message = "Thời lượng phim tối thiểu 30 phút")
    private Integer durationMinutes;

    @NotNull(message = "Ngày khởi chiếu không được để trống")
    private LocalDate releaseDate;

    @NotBlank(message = "Phân loại độ tuổi không được để trống (P, T13, T16, T18)")
    private String ageRating;

    @NotEmpty(message = "Danh sách thể loại không được để trống")
    private List<String> genres;

    @NotBlank(message = "Tên đạo diễn không được để trống")
    private String director;

    private List<String> cast;

    @NotBlank(message = "URL poster không được để trống")
    private String posterUrl;

    private String trailerUrl;

    private String status; // NOW_SHOWING, COMING_SOON, ENDED
}