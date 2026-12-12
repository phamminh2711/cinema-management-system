package com.cinema.controller;

import com.cinema.dto.booking.*;
import com.cinema.entity.mongo.Review;
import com.cinema.security.CustomUserDetails;
import com.cinema.service.BookingService;
import com.cinema.service.SeatLockService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class BookingController {

    private final SeatLockService seatLockService;
    private final BookingService bookingService;

    @PostMapping("/bookings/lock-seats")
    public ResponseEntity<LockSeatsResponse> lockSeats(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody LockSeatsRequest request
    ) {
        return ResponseEntity.ok(seatLockService.lockSeats(userDetails.getId(), request));
    }

    @PostMapping("/bookings")
    public ResponseEntity<BookingResponse> createBooking(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody CreateBookingRequest request,
            HttpServletRequest httpRequest
    ) {
        String clientIp = extractClientIp(httpRequest);
        BookingResponse response = bookingService.createBooking(userDetails.getId(), request, clientIp);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/bookings/my-tickets")
    public ResponseEntity<List<BookingResponse>> getMyTickets(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(bookingService.getMyTickets(userDetails.getId()));
    }

    @PostMapping("/movies/{id}/reviews")
    public ResponseEntity<Review> createMovieReview(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable("id") String movieId,
            @Valid @RequestBody ReviewRequest request
    ) {
        Review review = bookingService.createMovieReview(userDetails.getId(), movieId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(review);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}