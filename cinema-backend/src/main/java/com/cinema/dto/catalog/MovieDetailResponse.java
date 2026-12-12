package com.cinema.dto.catalog;

import com.cinema.entity.mongo.Movie;
import com.cinema.entity.mongo.Review;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MovieDetailResponse {
    private Movie movie;
    private List<Review> reviews;
}