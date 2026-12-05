package com.cinema.config;

import com.cinema.entity.*;
import com.cinema.entity.enums.Role;
import com.cinema.entity.enums.RoomType;
import com.cinema.entity.enums.SeatType;
import com.cinema.entity.enums.ShowtimeStatus;
import com.cinema.entity.mongo.Movie;
import com.cinema.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CinemaRepository cinemaRepository;
    private final RoomRepository roomRepository;
    private final SeatRepository seatRepository;
    private final MovieRepository movieRepository;
    private final ShowtimeRepository showtimeRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        seedUsers();
        seedMoviesAndShowtimes();
    }

    private void seedUsers() {
        if (userRepository.count() > 0) return;

        List<User> users = List.of(
                User.builder()
                        .email("admin@cinema.vn")
                        .passwordHash(passwordEncoder.encode("123456"))
                        .fullName("Quản trị viên Hệ thống")
                        .phone("0901000001")
                        .role(Role.ADMIN)
                        .build(),
                User.builder()
                        .email("staff@cinema.vn")
                        .passwordHash(passwordEncoder.encode("123456"))
                        .fullName("Nhân viên Soát vé")
                        .phone("0901000002")
                        .role(Role.STAFF)
                        .build(),
                User.builder()
                        .email("user@cinema.vn")
                        .passwordHash(passwordEncoder.encode("123456"))
                        .fullName("Phạm Quang Minh")
                        .phone("0901000003")
                        .role(Role.USER)
                        .build()
        );
        userRepository.saveAll(users);
        log.info("Đã khởi tạo 3 tài khoản mẫu (mật khẩu mặc định: 123456)");
    }

    private void seedMoviesAndShowtimes() {
        if (cinemaRepository.count() > 0 || movieRepository.count() > 0) return;

        Cinema hanoiCinema = cinemaRepository.save(Cinema.builder()
                .name("TLU Cinema Vincom Bà Triệu")
                .city("Hà Nội")
                .address("191 Bà Triệu, Hai Bà Trưng, Hà Nội")
                .isActive(true)
                .build());

        Cinema hcmCinema = cinemaRepository.save(Cinema.builder()
                .name("TLU Cinema Landmark 81")
                .city("TP. Hồ Chí Minh")
                .address("720A Điện Biên Phủ, Bình Thạnh, TP.HCM")
                .isActive(true)
                .build());

        Room room1 = createRoomWithSeats(hanoiCinema, "Phòng Chiếu 01", RoomType.ROOM_2D, 8, 10);
        Room room2 = createRoomWithSeats(hanoiCinema, "Phòng Chiếu 02 IMAX", RoomType.IMAX, 8, 12);
        Room room3 = createRoomWithSeats(hcmCinema, "Phòng Chiếu 01", RoomType.ROOM_3D, 8, 10);

        Movie dune = movieRepository.save(Movie.builder()
                .title("Dune: Hành Tinh Cát - Phần Hai")
                .slug("dune-hanh-tinh-cat-phan-hai")
                .description("Paul Atreides hợp nhất với Chani và người Fremen trên hành trình báo thù những kẻ đã hủy diệt gia đình mình.")
                .durationMinutes(166)
                .releaseDate(LocalDate.now().minusDays(10))
                .ageRating("T16")
                .genres(List.of("Khoa học viễn tưởng", "Phiêu lưu", "Hành động"))
                .director("Denis Villeneuve")
                .cast(List.of("Timothée Chalamet", "Zendaya", "Rebecca Ferguson"))
                .posterUrl("https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg")
                .trailerUrl("https://www.youtube.com/watch?v=Way9Dexny3w")
                .status("NOW_SHOWING")
                .build());

        Movie oppenheimer = movieRepository.save(Movie.builder()
                .title("Oppenheimer")
                .slug("oppenheimer")
                .description("Câu chuyện về nhà vật lý lý thuyết J. Robert Oppenheimer và vai trò của ông trong Dự án Manhattan.")
                .durationMinutes(180)
                .releaseDate(LocalDate.now().minusDays(20))
                .ageRating("T18")
                .genres(List.of("Tiểu sử", "Chính kịch", "Lịch sử"))
                .director("Christopher Nolan")
                .cast(List.of("Cillian Murphy", "Emily Blunt", "Robert Downey Jr."))
                .posterUrl("https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg")
                .trailerUrl("https://www.youtube.com/watch?v=uYPbbksJxIg")
                .status("NOW_SHOWING")
                .build());

        movieRepository.save(Movie.builder()
                .title("Avengers: Secret Wars")
                .slug("avengers-secret-wars")
                .description("Cuộc chiến đa vũ trụ quy tụ toàn bộ các siêu anh hùng mạnh nhất.")
                .durationMinutes(150)
                .releaseDate(LocalDate.now().plusDays(30))
                .ageRating("T13")
                .genres(List.of("Hành động", "Khoa học viễn tưởng"))
                .director("Anthony Russo, Joe Russo")
                .cast(List.of("Robert Downey Jr.", "Pedro Pascal"))
                .posterUrl("https://image.tmdb.org/t/p/w500/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg")
                .trailerUrl("https://www.youtube.com/watch?v=TcMBFSGVi1c")
                .status("COMING_SOON")
                .build());

        LocalDateTime baseToday = LocalDate.now().atTime(18, 0);
        showtimeRepository.saveAll(List.of(
                Showtime.builder()
                        .movieMongoId(dune.getId())
                        .room(room1)
                        .startTime(baseToday)
                        .endTime(baseToday.plusMinutes(180))
                        .basePrice(new BigDecimal("95000"))
                        .status(ShowtimeStatus.OPEN)
                        .build(),
                Showtime.builder()
                        .movieMongoId(dune.getId())
                        .room(room2)
                        .startTime(baseToday.plusHours(3))
                        .endTime(baseToday.plusHours(3).plusMinutes(180))
                        .basePrice(new BigDecimal("140000"))
                        .status(ShowtimeStatus.OPEN)
                        .build(),
                Showtime.builder()
                        .movieMongoId(oppenheimer.getId())
                        .room(room3)
                        .startTime(baseToday.plusDays(1))
                        .endTime(baseToday.plusDays(1).plusMinutes(195))
                        .basePrice(new BigDecimal("110000"))
                        .status(ShowtimeStatus.OPEN)
                        .build()
        ));
        log.info("Đã khởi tạo dữ liệu mẫu Rạp, Phòng chiếu, Ghế, Phim MongoDB và Suất chiếu MySQL");
    }

    private Room createRoomWithSeats(Cinema cinema, String name, RoomType type, int rows, int cols) {
        Room room = roomRepository.save(Room.builder()
                .cinema(cinema)
                .name(name)
                .roomType(type)
                .totalRows(rows)
                .totalCols(cols)
                .build());

        List<Seat> seats = new ArrayList<>();
        for (int r = 0; r < rows; r++) {
            String rowLabel = String.valueOf((char) ('A' + r));
            SeatType seatType;
            BigDecimal surcharge;

            if (r == rows - 1) {
                seatType = SeatType.COUPLE;
                surcharge = new BigDecimal("40000");
            } else if (r >= 3 && r <= rows - 2) {
                seatType = SeatType.VIP;
                surcharge = new BigDecimal("20000");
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
        return room;
    }
}