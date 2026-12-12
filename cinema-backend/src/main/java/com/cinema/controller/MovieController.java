package com.cinema.controller;

import com.cinema.dto.catalog.MovieDetailResponse;
import com.cinema.dto.catalog.PageResponse;
import com.cinema.entity.mongo.Movie;
import com.cinema.service.PublicMovieService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/movies")
@RequiredArgsConstructor
public class MovieController {

    private final PublicMovieService publicMovieService;

    @GetMapping
    public ResponseEntity<PageResponse<Movie>> getMovies(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(publicMovieService.getMovies(status, genre, keyword, page, size));
    }

    @GetMapping("/{slug}")
    public ResponseEntity<MovieDetailResponse> getMovieBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(publicMovieService.getMovieBySlug(slug));
    }
}