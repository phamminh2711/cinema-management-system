package com.cinema.service;

import com.cinema.dto.booking.LockSeatsRequest;
import com.cinema.dto.booking.LockSeatsResponse;
import com.cinema.entity.Seat;
import com.cinema.entity.Showtime;
import com.cinema.entity.enums.ShowtimeStatus;
import com.cinema.exception.BadRequestException;
import com.cinema.exception.ConflictException;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.BookingTicketRepository;
import com.cinema.repository.SeatRepository;
import com.cinema.repository.ShowtimeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SeatLockService {

    public static final long LOCK_TTL_SECONDS = 600L; // 10 phút
    private static final int MAX_LOCK_REQUESTS_PER_MINUTE = 15;

    private final RedisTemplate<String, Object> redisTemplate;
    private final ShowtimeRepository showtimeRepository;
    private final SeatRepository seatRepository;
    private final BookingTicketRepository bookingTicketRepository;

    @Transactional(readOnly = true)
    public LockSeatsResponse lockSeats(Long userId, LockSeatsRequest request) {
        enforceRateLimit(userId);

        Showtime showtime = showtimeRepository.findById(request.getShowtimeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu với ID: " + request.getShowtimeId()));

        if (showtime.getStatus() != ShowtimeStatus.OPEN && showtime.getStatus() != ShowtimeStatus.SCHEDULED) {
            throw new BadRequestException("Suất chiếu hiện không mở bán vé");
        }

        List<Long> sortedSeatIds = request.getSeatIds().stream()
                .distinct()
                .sorted()
                .toList();

        List<Seat> seats = seatRepository.findAllById(sortedSeatIds);
        if (seats.size() != sortedSeatIds.size()) {
            throw new BadRequestException("Một hoặc nhiều ghế không tồn tại trong hệ thống");
        }

        Long roomId = showtime.getRoom().getId();
        boolean allInRoom = seats.stream().allMatch(s -> s.getRoom().getId().equals(roomId));
        if (!allInRoom) {
            throw new BadRequestException("Danh sách ghế không thuộc phòng chiếu của suất này");
        }

        // 1. Kiểm tra ghế đã bán (PAID) trong MySQL
        Set<Long> soldSeatIds = new HashSet<>(bookingTicketRepository.findSoldSeatIdsByShowtimeId(showtime.getId()));
        Map<Long, String> seatCodeMap = seats.stream()
                .collect(Collectors.toMap(Seat::getId, s -> s.getRowLabel() + s.getSeatNumber()));

        for (Long seatId : sortedSeatIds) {
            if (soldSeatIds.contains(seatId)) {
                throw new ConflictException("Ghế " + seatCodeMap.get(seatId) + " đã được bán");
            }
        }

        // 2. Thực thi khóa nguyên tử SET NX EX 600 trên Redis kèm Atomic Rollback
        List<String> newlyAcquiredKeys = new ArrayList<>();
        for (Long seatId : sortedSeatIds) {
            String lockKey = buildLockKey(showtime.getId(), seatId);
            Boolean acquired = redisTemplate.opsForValue()
                    .setIfAbsent(lockKey, userId, LOCK_TTL_SECONDS, TimeUnit.SECONDS);

            if (Boolean.TRUE.equals(acquired)) {
                newlyAcquiredKeys.add(lockKey);
            } else {
                Object currentHolder = redisTemplate.opsForValue().get(lockKey);
                if (currentHolder != null && Long.valueOf(currentHolder.toString()).equals(userId)) {
                    // Chính người dùng này đang giữ ghế -> gia hạn lại 600s
                    redisTemplate.expire(lockKey, LOCK_TTL_SECONDS, TimeUnit.SECONDS);
                } else {
                    // Ghế bị người khác giữ trước -> Hoàn tác cục bộ (Atomic Rollback) toàn bộ ghế vừa khóa
                    if (!newlyAcquiredKeys.isEmpty()) {
                        redisTemplate.delete(newlyAcquiredKeys);
                    }
                    throw new ConflictException(
                            "Ghế " + seatCodeMap.get(seatId) + " đang được khách hàng khác giữ. Vui lòng chọn ghế khác!"
                    );
                }
            }
        }

        // Xóa cache snapshot sơ đồ ghế để cập nhật trạng thái tức thì
        redisTemplate.delete(PublicShowtimeService.SEAT_MAP_CACHE_PREFIX + showtime.getId());

        return LockSeatsResponse.builder()
                .showtimeId(showtime.getId())
                .lockedSeatIds(sortedSeatIds)
                .expiresInSeconds(LOCK_TTL_SECONDS)
                .expiresAt(LocalDateTime.now().plusSeconds(LOCK_TTL_SECONDS))
                .build();
    }

    public boolean verifySeatsLockedByUser(Long showtimeId, List<Long> seatIds, Long userId) {
        for (Long seatId : seatIds) {
            Object holder = redisTemplate.opsForValue().get(buildLockKey(showtimeId, seatId));
            if (holder == null || !Long.valueOf(holder.toString()).equals(userId)) {
                return false;
            }
        }
        return true;
    }

    public void releaseSeatLocks(Long showtimeId, List<Long> seatIds) {
        List<String> keys = seatIds.stream()
                .map(seatId -> buildLockKey(showtimeId, seatId))
                .toList();
        if (!keys.isEmpty()) {
            redisTemplate.delete(keys);
        }
        redisTemplate.delete(PublicShowtimeService.SEAT_MAP_CACHE_PREFIX + showtimeId);
    }

    public String buildLockKey(Long showtimeId, Long seatId) {
        return String.format(PublicShowtimeService.SEAT_LOCK_KEY_FORMAT, showtimeId, seatId);
    }

    private void enforceRateLimit(Long userId) {
        String rateKey = "rate:lock-seats:user:" + userId;
        Long count = redisTemplate.opsForValue().increment(rateKey);
        if (count != null && count == 1L) {
            redisTemplate.expire(rateKey, 60, TimeUnit.SECONDS);
        }
        if (count != null && count > MAX_LOCK_REQUESTS_PER_MINUTE) {
            throw new BadRequestException("Bạn thao tác chọn ghế quá nhanh (tối đa 15 lần/phút). Vui lòng thử lại sau giây lát!");
        }
    }
}