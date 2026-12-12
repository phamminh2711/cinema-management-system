package com.cinema.repository;

import com.cinema.entity.Showtime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ShowtimeRepository extends JpaRepository<Showtime, Long> {

    List<Showtime> findByMovieMongoIdAndStartTimeBetweenOrderByStartTimeAsc(
            String movieMongoId, LocalDateTime start, LocalDateTime end
    );

    List<Showtime> findByStartTimeBetweenOrderByStartTimeAsc(LocalDateTime start, LocalDateTime end);

    @Query("""
        SELECT COUNT(s) > 0 FROM Showtime s
        WHERE s.room.id = :roomId
          AND s.status <> com.cinema.entity.enums.ShowtimeStatus.CANCELLED
          AND s.startTime < :endTime
          AND s.endTime > :startTime
    """)
    boolean existsOverlappingShowtime(
            @Param("roomId") Long roomId,
            @Param("startTime") LocalDateTime startTime,
            @Param("endTime") LocalDateTime endTime
    );

    @Query("""
        SELECT s FROM Showtime s
        JOIN FETCH s.room r
        JOIN FETCH r.cinema c
        WHERE s.status <> com.cinema.entity.enums.ShowtimeStatus.CANCELLED
          AND (:movieMongoId IS NULL OR s.movieMongoId = :movieMongoId)
          AND (:cinemaId IS NULL OR c.id = :cinemaId)
          AND s.startTime >= :startOfDay
          AND s.startTime <= :endOfDay
        ORDER BY s.startTime ASC
    """)
    List<Showtime> searchShowtimes(
            @Param("movieMongoId") String movieMongoId,
            @Param("cinemaId") Long cinemaId,
            @Param("startOfDay") LocalDateTime startOfDay,
            @Param("endOfDay") LocalDateTime endOfDay
    );
}