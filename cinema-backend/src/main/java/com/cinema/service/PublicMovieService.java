package com.cinema.service;

import com.cinema.dto.catalog.MovieDetailResponse;
import com.cinema.dto.catalog.PageResponse;
import com.cinema.entity.mongo.Movie;
import com.cinema.entity.mongo.Review;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.MovieRepository;
import com.cinema.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class PublicMovieService {

    private final MovieRepository movieRepository;
    private final ReviewRepository reviewRepository;
    private final MongoTemplate mongoTemplate;

    public PageResponse<Movie> getMovies(String status, String genre, String keyword, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "releaseDate"));

        List<Criteria> criteriaList = new ArrayList<>();

        if (StringUtils.hasText(status)) {
            criteriaList.add(Criteria.where("status").is(status.trim().toUpperCase()));
        } else {
            criteriaList.add(Criteria.where("status").ne("ENDED"));
        }

        if (StringUtils.hasText(genre)) {
            criteriaList.add(Criteria.where("genres").regex("^" + Pattern.quote(genre.trim()) + "$", "i"));
        }

        if (StringUtils.hasText(keyword)) {
            criteriaList.add(Criteria.where("title").regex(Pattern.quote(keyword.trim()), "i"));
        }

        Query query = new Query();
        if (!criteriaList.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }

        long totalElements = mongoTemplate.count(query, Movie.class);
        query.with(pageable);
        List<Movie> movies = mongoTemplate.find(query, Movie.class);

        int totalPages = (int) Math.ceil((double) totalElements / safeSize);

        return PageResponse.<Movie>builder()
                .content(movies)
                .page(safePage)
                .size(safeSize)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .last(safePage + 1 >= totalPages)
                .build();
    }

    public MovieDetailResponse getMovieBySlug(String slug) {
        Movie movie = movieRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim với đường dẫn: " + slug));

        List<Review> reviews = reviewRepository.findByMovieIdOrderByCreatedAtDesc(movie.getId());

        return MovieDetailResponse.builder()
                .movie(movie)
                .reviews(reviews)
                .build();
    }
}