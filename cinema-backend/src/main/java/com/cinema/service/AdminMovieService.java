package com.cinema.service;

import com.cinema.dto.admin.MovieRequest;
import com.cinema.entity.mongo.Movie;
import com.cinema.exception.ConflictException;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.MovieRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AdminMovieService {

    private final MovieRepository movieRepository;

    public Movie createMovie(MovieRequest request) {
        String slug = StringUtils.hasText(request.getSlug())
                ? toSlug(request.getSlug())
                : toSlug(request.getTitle());

        if (movieRepository.findBySlug(slug).isPresent()) {
            throw new ConflictException("Slug phim đã tồn tại: " + slug);
        }

        Movie movie = Movie.builder()
                .title(request.getTitle().trim())
                .slug(slug)
                .description(request.getDescription().trim())
                .durationMinutes(request.getDurationMinutes())
                .releaseDate(request.getReleaseDate())
                .ageRating(request.getAgeRating().trim().toUpperCase())
                .genres(request.getGenres())
                .director(request.getDirector().trim())
                .cast(request.getCast() != null ? request.getCast() : List.of())
                .posterUrl(request.getPosterUrl().trim())
                .trailerUrl(request.getTrailerUrl())
                .status(StringUtils.hasText(request.getStatus()) ? request.getStatus().toUpperCase() : "NOW_SHOWING")
                .build();

        return movieRepository.save(movie);
    }

    public Movie updateMovie(String id, MovieRequest request) {
        Movie existing = movieRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim với ID: " + id));

        String newSlug = StringUtils.hasText(request.getSlug())
                ? toSlug(request.getSlug())
                : toSlug(request.getTitle());

        movieRepository.findBySlug(newSlug).ifPresent(found -> {
            if (!found.getId().equals(id)) {
                throw new ConflictException("Slug phim đã được dùng bởi phim khác: " + newSlug);
            }
        });

        existing.setTitle(request.getTitle().trim());
        existing.setSlug(newSlug);
        existing.setDescription(request.getDescription().trim());
        existing.setDurationMinutes(request.getDurationMinutes());
        existing.setReleaseDate(request.getReleaseDate());
        existing.setAgeRating(request.getAgeRating().trim().toUpperCase());
        existing.setGenres(request.getGenres());
        existing.setDirector(request.getDirector().trim());
        existing.setCast(request.getCast() != null ? request.getCast() : List.of());
        existing.setPosterUrl(request.getPosterUrl().trim());
        existing.setTrailerUrl(request.getTrailerUrl());
        if (StringUtils.hasText(request.getStatus())) {
            existing.setStatus(request.getStatus().toUpperCase());
        }

        return movieRepository.save(existing);
    }

    public void deleteMovie(String id) {
        Movie existing = movieRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim với ID: " + id));
        existing.setStatus("ENDED");
        movieRepository.save(existing);
    }

    private String toSlug(String input) {
        String normalized = Normalizer.normalize(input.trim(), Normalizer.Form.NFD);
        Pattern pattern = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
        String noAccent = pattern.matcher(normalized).replaceAll("")
                .replace('đ', 'd')
                .replace('Đ', 'D');
        return noAccent.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-")
                .replaceAll("-+", "-")
                .replaceAll("^-|-$", "");
    }
}