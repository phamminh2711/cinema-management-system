package com.cinema.repository;

import com.cinema.entity.mongo.Movie;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface MovieRepository extends MongoRepository<Movie, String> {
    Optional<Movie> findBySlug(String slug);
    List<Movie> findByStatus(String status);
}