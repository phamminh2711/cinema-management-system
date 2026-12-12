package com.cinema.service;

import com.cinema.dto.admin.ShowtimeRequest;
import com.cinema.dto.admin.ShowtimeResponse;
import com.cinema.entity.Room;
import com.cinema.entity.Showtime;
import com.cinema.entity.enums.ShowtimeStatus;
import com.cinema.entity.mongo.Movie;
import com.cinema.exception.ConflictException;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.MovieRepository;
import com.cinema.repository.RoomRepository;
import com.cinema.repository.ShowtimeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AdminShowtimeService {

    private static final int CLEANING_BUFFER_MINUTES = 15;

    private final ShowtimeRepository showtimeRepository;
    private final MovieRepository movieRepository;
    private final RoomRepository roomRepository;

    @Transactional
    public ShowtimeResponse createShowtime(ShowtimeRequest request) {
        Movie movie = movieRepository.findById(request.getMovieMongoId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim trong MongoDB với ID: " + request.getMovieMongoId()));

        Room room = roomRepository.findById(request.getRoomId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phòng chiếu với ID: " + request.getRoomId()));

        LocalDateTime startTime = request.getStartTime();
        LocalDateTime endTime = startTime.plusMinutes(movie.getDurationMinutes() + CLEANING_BUFFER_MINUTES);

        boolean hasOverlap = showtimeRepository.existsOverlappingShowtime(room.getId(), startTime, endTime);
        if (hasOverlap) {
            throw new ConflictException(
                    String.format("Phòng '%s' đã có suất chiếu trùng trong khung giờ %s - %s (đã tính 15 phút dọn phòng)",
                            room.getName(), startTime, endTime)
            );
        }

        Showtime showtime = showtimeRepository.save(Showtime.builder()
                .movieMongoId(movie.getId())
                .room(room)
                .startTime(startTime)
                .endTime(endTime)
                .basePrice(request.getBasePrice())
                .status(ShowtimeStatus.OPEN)
                .build());

        return ShowtimeResponse.fromEntity(showtime, movie.getTitle());
    }

    @Transactional
    public void cancelShowtime(Long id) {
        Showtime showtime = showtimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu với ID: " + id));
        showtime.setStatus(ShowtimeStatus.CANCELLED);
        showtimeRepository.save(showtime);
    }
}