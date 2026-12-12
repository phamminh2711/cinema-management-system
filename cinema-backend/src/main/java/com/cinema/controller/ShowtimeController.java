package com.cinema.controller;

import com.cinema.dto.admin.CinemaResponse;
import com.cinema.dto.admin.ShowtimeResponse;
import com.cinema.dto.catalog.ShowtimeSeatMapResponse;
import com.cinema.service.PublicShowtimeService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class ShowtimeController {

    private final PublicShowtimeService publicShowtimeService;

    @GetMapping("/cinemas")
    public ResponseEntity<List<CinemaResponse>> getActiveCinemas() {
        return ResponseEntity.ok(publicShowtimeService.getActiveCinemas());
    }

    @GetMapping("/showtimes")
    public ResponseEntity<List<ShowtimeResponse>> getShowtimes(
            @RequestParam(required = false) String movieId,
            @RequestParam(required = false) Long cinemaId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(publicShowtimeService.getShowtimes(movieId, cinemaId, date));
    }

    @GetMapping("/showtimes/{id}/seats")
    public ResponseEntity<ShowtimeSeatMapResponse> getShowtimeSeats(@PathVariable Long id) {
        return ResponseEntity.ok(publicShowtimeService.getShowtimeSeatMap(id));
    }
}