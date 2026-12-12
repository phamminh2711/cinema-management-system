package com.cinema.controller;

import com.cinema.dto.admin.*;
import com.cinema.entity.mongo.Movie;
import com.cinema.service.AdminAnalyticsService;
import com.cinema.service.AdminCinemaService;
import com.cinema.service.AdminMovieService;
import com.cinema.service.AdminShowtimeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminMovieService adminMovieService;
    private final AdminCinemaService adminCinemaService;
    private final AdminShowtimeService adminShowtimeService;
    private final AdminAnalyticsService adminAnalyticsService;

    // --- 1. Quản lý Phim (MongoDB) ---
    @PostMapping("/movies")
    public ResponseEntity<Movie> createMovie(@Valid @RequestBody MovieRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminMovieService.createMovie(request));
    }

    @PutMapping("/movies/{id}")
    public ResponseEntity<Movie> updateMovie(@PathVariable String id, @Valid @RequestBody MovieRequest request) {
        return ResponseEntity.ok(adminMovieService.updateMovie(id, request));
    }

    @DeleteMapping("/movies/{id}")
    public ResponseEntity<Object> deleteMovie(@PathVariable String id) {
        adminMovieService.deleteMovie(id);
        return ResponseEntity.ok(Map.of("message", "Đã chuyển trạng thái phim sang ngừng chiếu (ENDED)"));
    }

    // --- 2. Quản lý Cụm rạp, Phòng chiếu & Ma trận ghế ---
    @GetMapping("/cinemas")
    public ResponseEntity<List<CinemaResponse>> getAllCinemas() {
        return ResponseEntity.ok(adminCinemaService.getAllCinemas());
    }

    @PostMapping("/cinemas")
    public ResponseEntity<CinemaResponse> createCinema(@Valid @RequestBody CinemaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminCinemaService.createCinema(request));
    }

    @PutMapping("/cinemas/{id}")
    public ResponseEntity<CinemaResponse> updateCinema(@PathVariable Long id, @Valid @RequestBody CinemaRequest request) {
        return ResponseEntity.ok(adminCinemaService.updateCinema(id, request));
    }

    @DeleteMapping("/cinemas/{id}")
    public ResponseEntity<Object> deleteCinema(@PathVariable Long id) {
        adminCinemaService.deactivateCinema(id);
        return ResponseEntity.ok(Map.of("message", "Đã vô hiệu hóa cụm rạp"));
    }

    @GetMapping("/cinemas/{cinemaId}/rooms")
    public ResponseEntity<List<RoomResponse>> getRoomsByCinema(@PathVariable Long cinemaId) {
        return ResponseEntity.ok(adminCinemaService.getRoomsByCinema(cinemaId));
    }

    @PostMapping("/rooms")
    public ResponseEntity<RoomResponse> createRoom(@Valid @RequestBody RoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminCinemaService.createRoomWithMatrix(request));
    }

    // --- 3. Quản lý Suất chiếu ---
    @PostMapping("/showtimes")
    public ResponseEntity<ShowtimeResponse> createShowtime(@Valid @RequestBody ShowtimeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminShowtimeService.createShowtime(request));
    }

    @DeleteMapping("/showtimes/{id}")
    public ResponseEntity<Object> cancelShowtime(@PathVariable Long id) {
        adminShowtimeService.cancelShowtime(id);
        return ResponseEntity.ok(Map.of("message", "Đã hủy suất chiếu"));
    }

    // --- 4. Thống kê doanh thu & Tỷ lệ lấp đầy ---
    @GetMapping("/analytics/revenue")
    public ResponseEntity<RevenueAnalyticsResponse> getRevenueAnalytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        return ResponseEntity.ok(adminAnalyticsService.getRevenueAnalytics(fromDate, toDate));
    }
}