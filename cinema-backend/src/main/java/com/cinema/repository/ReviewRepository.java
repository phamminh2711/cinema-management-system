package com.cinema.repository;

import com.cinema.entity.mongo.Review;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ReviewRepository extends MongoRepository<Review, String> {
    List<Review> findByMovieIdOrderByCreatedAtDesc(String movieId);
    boolean existsByMovieIdAndUserId(String movieId, Long userId);
}