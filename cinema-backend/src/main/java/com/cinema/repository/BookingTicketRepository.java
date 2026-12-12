package com.cinema.repository;

import com.cinema.entity.BookingTicket;
import com.cinema.entity.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BookingTicketRepository extends JpaRepository<BookingTicket, Long> {

    @Query("""
        SELECT bt.seat.id FROM BookingTicket bt
        WHERE bt.showtime.id = :showtimeId
          AND bt.booking.status = com.cinema.entity.enums.BookingStatus.PAID
    """)
    List<Long> findSoldSeatIdsByShowtimeId(@Param("showtimeId") Long showtimeId);

    boolean existsByShowtimeIdAndSeatIdIn(Long showtimeId, List<Long> seatIds);

    long countByShowtimeIdAndBookingStatus(Long showtimeId, BookingStatus status);

    List<BookingTicket> findByBookingId(Long bookingId);

    boolean existsByBookingUserIdAndShowtimeMovieMongoIdAndBookingStatus(
            Long userId, String movieMongoId, BookingStatus status
    );
}