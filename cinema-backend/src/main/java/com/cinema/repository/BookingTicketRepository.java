package com.cinema.repository;

import com.cinema.entity.BookingTicket;
import com.cinema.entity.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BookingTicketRepository extends JpaRepository<BookingTicket, Long> {

    List<BookingTicket> findByBookingId(Long bookingId);

    @Query("SELECT bt.seat.id FROM BookingTicket bt WHERE bt.showtime.id = :showtimeId AND bt.booking.status = :status")
    List<Long> findSeatIdsByShowtimeIdAndStatus(
            @Param("showtimeId") Long showtimeId,
            @Param("status") BookingStatus status
    );

    default List<Long> findSoldSeatIdsByShowtimeId(Long showtimeId) {
        return findSeatIdsByShowtimeIdAndStatus(showtimeId, BookingStatus.PAID);
    }
}