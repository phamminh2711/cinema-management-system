package com.cinema.service;

import com.cinema.dto.admin.CinemaRequest;
import com.cinema.dto.admin.CinemaResponse;
import com.cinema.dto.admin.RoomRequest;
import com.cinema.dto.admin.RoomResponse;
import com.cinema.entity.Cinema;
import com.cinema.entity.Room;
import com.cinema.entity.Seat;
import com.cinema.entity.enums.SeatType;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.CinemaRepository;
import com.cinema.repository.RoomRepository;
import com.cinema.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminCinemaService {

    private final CinemaRepository cinemaRepository;
    private final RoomRepository roomRepository;
    private final SeatRepository seatRepository;

    public List<CinemaResponse> getAllCinemas() {
        return cinemaRepository.findAll().stream()
                .map(CinemaResponse::fromEntity)
                .toList();
    }

    @Transactional
    public CinemaResponse createCinema(CinemaRequest request) {
        Cinema cinema = Cinema.builder()
                .name(request.getName().trim())
                .city(request.getCity().trim())
                .address(request.getAddress().trim())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();
        return CinemaResponse.fromEntity(cinemaRepository.save(cinema));
    }

    @Transactional
    public CinemaResponse updateCinema(Long id, CinemaRequest request) {
        Cinema cinema = cinemaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cụm rạp với ID: " + id));
        cinema.setName(request.getName().trim());
        cinema.setCity(request.getCity().trim());
        cinema.setAddress(request.getAddress().trim());
        if (request.getIsActive() != null) {
            cinema.setIsActive(request.getIsActive());
        }
        return CinemaResponse.fromEntity(cinemaRepository.save(cinema));
    }

    @Transactional
    public void deactivateCinema(Long id) {
        Cinema cinema = cinemaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cụm rạp với ID: " + id));
        cinema.setIsActive(false);
        cinemaRepository.save(cinema);
    }

    public List<RoomResponse> getRoomsByCinema(Long cinemaId) {
        if (!cinemaRepository.existsById(cinemaId)) {
            throw new ResourceNotFoundException("Không tìm thấy cụm rạp với ID: " + cinemaId);
        }
        return roomRepository.findByCinemaId(cinemaId).stream()
                .map(RoomResponse::fromEntity)
                .toList();
    }

    @Transactional
    public RoomResponse createRoomWithMatrix(RoomRequest request) {
        Cinema cinema = cinemaRepository.findById(request.getCinemaId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cụm rạp với ID: " + request.getCinemaId()));

        Room room = roomRepository.save(Room.builder()
                .cinema(cinema)
                .name(request.getName().trim())
                .roomType(request.getRoomType())
                .totalRows(request.getTotalRows())
                .totalCols(request.getTotalCols())
                .build());

        BigDecimal vipSurcharge = request.getVipSurcharge() != null
                ? request.getVipSurcharge()
                : new BigDecimal("20000");
        BigDecimal coupleSurcharge = request.getCoupleSurcharge() != null
                ? request.getCoupleSurcharge()
                : new BigDecimal("40000");

        int rows = request.getTotalRows();
        int cols = request.getTotalCols();
        List<Seat> seats = new ArrayList<>(rows * cols);

        for (int r = 0; r < rows; r++) {
            String rowLabel = String.valueOf((char) ('A' + r));
            SeatType seatType;
            BigDecimal surcharge;

            if (r == rows - 1) {
                seatType = SeatType.COUPLE;
                surcharge = coupleSurcharge;
            } else if (r >= 2 && r <= rows - 2) {
                seatType = SeatType.VIP;
                surcharge = vipSurcharge;
            } else {
                seatType = SeatType.STANDARD;
                surcharge = BigDecimal.ZERO;
            }

            for (int c = 1; c <= cols; c++) {
                seats.add(Seat.builder()
                        .room(room)
                        .rowLabel(rowLabel)
                        .seatNumber(c)
                        .seatType(seatType)
                        .priceSurcharge(surcharge)
                        .build());
            }
        }

        seatRepository.saveAll(seats);
        return RoomResponse.fromEntity(room);
    }
}