package com.cinema.service;

import com.cinema.dto.auth.AuthResponse;
import com.cinema.dto.auth.LoginRequest;
import com.cinema.dto.auth.RegisterRequest;
import com.cinema.dto.auth.UserResponse;
import com.cinema.entity.User;
import com.cinema.entity.enums.Role;
import com.cinema.exception.BadRequestException;
import com.cinema.exception.ConflictException;
import com.cinema.exception.ResourceNotFoundException;
import com.cinema.repository.UserRepository;
import com.cinema.security.CustomUserDetails;
import com.cinema.security.JwtTokenProvider;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final RedisTemplate<String, Object> redisTemplate;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ConflictException("Email đã được sử dụng bởi tài khoản khác");
        }

        User user = User.builder()
                .email(request.getEmail().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .phone(request.getPhone())
                .role(Role.USER)
                .build();

        User savedUser = userRepository.save(user);
        return buildAuthResponse(savedUser);
    }

    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail().trim().toLowerCase(),
                        request.getPassword()
                )
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        return buildAuthResponse(user);
    }

    public AuthResponse refreshToken(String refreshToken) {
        if (!StringUtils.hasText(refreshToken) || !jwtTokenProvider.validateToken(refreshToken)) {
            throw new BadRequestException("Refresh token không hợp lệ hoặc đã hết hạn");
        }

        Claims claims = jwtTokenProvider.parseClaims(refreshToken);
        if (!"REFRESH".equals(claims.get("type", String.class))) {
            throw new BadRequestException("Loại token không hợp lệ");
        }

        String jti = claims.getId();
        if (Boolean.TRUE.equals(redisTemplate.hasKey("jwt:blacklist:" + jti))) {
            throw new BadRequestException("Phiên đăng nhập đã bị thu hồi");
        }

        User user = userRepository.findByEmail(claims.getSubject())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        CustomUserDetails userDetails = new CustomUserDetails(user);
        String newAccessToken = jwtTokenProvider.generateAccessToken(userDetails);

        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .tokenType("Bearer")
                .expiresIn(jwtTokenProvider.getAccessExpirationMs() / 1000)
                .user(UserResponse.fromEntity(user))
                .refreshToken(refreshToken)
                .build();
    }

    public void logout(String bearerHeader, String refreshToken) {
        blacklistTokenIfValid(extractToken(bearerHeader));
        blacklistTokenIfValid(refreshToken);
    }

    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin người dùng"));
        return UserResponse.fromEntity(user);
    }

    private AuthResponse buildAuthResponse(User user) {
        CustomUserDetails userDetails = new CustomUserDetails(user);
        String accessToken = jwtTokenProvider.generateAccessToken(userDetails);
        String refreshToken = jwtTokenProvider.generateRefreshToken(userDetails);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(jwtTokenProvider.getAccessExpirationMs() / 1000)
                .user(UserResponse.fromEntity(user))
                .refreshToken(refreshToken)
                .build();
    }

    private void blacklistTokenIfValid(String token) {
        if (StringUtils.hasText(token) && jwtTokenProvider.validateToken(token)) {
            String jti = jwtTokenProvider.getJtiFromToken(token);
            long remainingMs = jwtTokenProvider.getRemainingExpirationMs(token);
            if (remainingMs > 0) {
                redisTemplate.opsForValue().set(
                        "jwt:blacklist:" + jti,
                        "revoked",
                        remainingMs,
                        TimeUnit.MILLISECONDS
                );
            }
        }
    }

    private String extractToken(String bearerHeader) {
        if (StringUtils.hasText(bearerHeader) && bearerHeader.startsWith("Bearer ")) {
            return bearerHeader.substring(7);
        }
        return null;
    }
}