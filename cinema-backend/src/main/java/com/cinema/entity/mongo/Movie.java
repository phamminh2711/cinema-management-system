package com.cinema.entity.mongo;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.util.List;

@Document(collection = "movies")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Movie {

    @Id
    private String id;

    private String title;

    @Indexed(unique = true)
    private String slug;

    private String description;

    private Integer durationMinutes;

    private LocalDate releaseDate;

    private String ageRating;

    private List<String> genres;

    private String director;

    private List<String> cast;

    private String posterUrl;

    private String trailerUrl;

    @Builder.Default
    private String status = "NOW_SHOWING"; // NOW_SHOWING, COMING_SOON, ENDED

    @Builder.Default
    private RatingSummary ratingSummary = new RatingSummary(0.0, 0);

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class RatingSummary {
        private Double average;
        private Integer totalReviews;
    }
}