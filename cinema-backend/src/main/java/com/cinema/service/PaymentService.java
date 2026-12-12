package com.cinema.service;

import com.cinema.entity.*;
import com.cinema.entity.enums.BookingStatus;
import com.cinema.entity.enums.PaymentProvider;
import com.cinema.entity.enums.PaymentStatus;
import com.cinema.exception.BadRequestException;
import com.cinema.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final BookingRepository bookingRepository;
    private final BookingTicketRepository bookingTicketRepository;
    private final PaymentRepository paymentRepository;
    private final SeatRepository seatRepository;
    private final SeatLockService seatLockService;
    private final RedisTemplate<String, Object> redisTemplate;

    @Value("${vnpay.tmn-code}")
    private String vnpTmnCode;

    @Value("${vnpay.hash-secret}")
    private String vnpHashSecret;

    @Value("${vnpay.pay-url}")
    private String vnpPayUrl;

    @Value("${vnpay.return-url}")
    private String vnpReturnUrl;

    @Value("${momo.partner-code}")
    private String momoPartnerCode;

    @Value("${momo.access-key}")
    private String momoAccessKey;

    @Value("${momo.secret-key}")
    private String momoSecretKey;

    @Value("${momo.endpoint}")
    private String momoEndpoint;

    @Value("${momo.redirect-url}")
    private String momoRedirectUrl;

    @Value("${momo.ipn-url}")
    private String momoIpnUrl;

    public String createPaymentUrl(Booking booking, PaymentProvider provider, String clientIp) {
        if (provider == PaymentProvider.VNPAY) {
            return buildVnpayUrl(booking, clientIp);
        }
        return buildMomoUrl(booking);
    }

    private String buildVnpayUrl(Booking booking, String clientIp) {
        ZoneId vnZone = ZoneId.of("Asia/Ho_Chi_Minh");
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
        LocalDateTime now = LocalDateTime.now(vnZone);

        long amountInSubunit = booking.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValue();

        Map<String, String> vnpParams = new TreeMap<>();
        vnpParams.put("vnp_Version", "2.1.0");
        vnpParams.put("vnp_Command", "pay");
        vnpParams.put("vnp_TmnCode", vnpTmnCode);
        vnpParams.put("vnp_Amount", String.valueOf(amountInSubunit));
        vnpParams.put("vnp_CurrCode", "VND");
        vnpParams.put("vnp_TxnRef", booking.getBookingCode());
        vnpParams.put("vnp_OrderInfo", "Thanh toan ve xem phim " + booking.getBookingCode());
        vnpParams.put("vnp_OrderType", "other");
        vnpParams.put("vnp_Locale", "vn");
        vnpParams.put("vnp_ReturnUrl", vnpReturnUrl);
        vnpParams.put("vnp_IpAddr", StringUtils.hasText(clientIp) ? clientIp : "127.0.0.1");
        vnpParams.put("vnp_CreateDate", now.format(formatter));
        vnpParams.put("vnp_ExpireDate", now.plusMinutes(15).format(formatter));

        String queryData = buildCanonicalQuery(vnpParams);
        String secureHash = hmacHex("HmacSHA512", vnpHashSecret, queryData);

        return vnpPayUrl + "?" + queryData + "&vnp_SecureHash=" + secureHash;
    }

    @SuppressWarnings("unchecked")
    private String buildMomoUrl(Booking booking) {
        String requestId = booking.getBookingCode() + "_" + System.currentTimeMillis();
        String orderId = booking.getBookingCode();
        long amount = booking.getTotalAmount().longValue();
        String orderInfo = "Thanh toan ve xem phim " + booking.getBookingCode();
        String requestType = "captureWallet";
        String extraData = "";

        String rawSignature = "accessKey=" + momoAccessKey
                + "&amount=" + amount
                + "&extraData=" + extraData
                + "&ipnUrl=" + momoIpnUrl
                + "&orderId=" + orderId
                + "&orderInfo=" + orderInfo
                + "&partnerCode=" + momoPartnerCode
                + "&redirectUrl=" + momoRedirectUrl
                + "&requestId=" + requestId
                + "&requestType=" + requestType;

        String signature = hmacHex("HmacSHA256", momoSecretKey, rawSignature);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("partnerCode", momoPartnerCode);
        body.put("accessKey", momoAccessKey);
        body.put("requestId", requestId);
        body.put("amount", amount);
        body.put("orderId", orderId);
        body.put("orderInfo", orderInfo);
        body.put("redirectUrl", momoRedirectUrl);
        body.put("ipnUrl", momoIpnUrl);
        body.put("extraData", extraData);
        body.put("requestType", requestType);
        body.put("signature", signature);
        body.put("lang", "vi");

        try {
            RestClient restClient = RestClient.create();
            Map<String, Object> response = restClient.post()
                    .uri(momoEndpoint)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("payUrl") != null) {
                return response.get("payUrl").toString();
            }
        } catch (Exception ex) {
            log.warn("Không kết nối được tới MoMo Sandbox trực tiếp, trả về URL mô phỏng cục bộ: {}", ex.getMessage());
        }

        return momoRedirectUrl + "?orderId=" + orderId + "&resultCode=0&signature=" + signature;
    }

    @Transactional
    public Map<String, String> processVnpayIpn(Map<String, String> params) {
        String receivedHash = params.get("vnp_SecureHash");
        if (!StringUtils.hasText(receivedHash)) {
            return Map.of("RspCode", "97", "Message", "Invalid signature");
        }

        Map<String, String> sortedFields = new TreeMap<>();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            String key = entry.getKey();
            if (!"vnp_SecureHash".equals(key) && !"vnp_SecureHashType".equals(key) && StringUtils.hasText(entry.getValue())) {
                sortedFields.put(key, entry.getValue());
            }
        }

        String signData = buildCanonicalQuery(sortedFields);
        String expectedSha512 = hmacHex("HmacSHA512", vnpHashSecret, signData);
        String expectedSha256 = hmacHex("HmacSHA256", vnpHashSecret, signData);

        if (!receivedHash.equalsIgnoreCase(expectedSha512) && !receivedHash.equalsIgnoreCase(expectedSha256)) {
            log.warn("Phát hiện gói tin VNPay IPN sai chữ ký!");
            return Map.of("RspCode", "97", "Message", "Invalid signature");
        }

        String bookingCode = params.get("vnp_TxnRef");
        Optional<Booking> bookingOpt = bookingRepository.findByBookingCode(bookingCode);
        if (bookingOpt.isEmpty()) {
            return Map.of("RspCode", "01", "Message", "Order not found");
        }

        Booking booking = bookingOpt.get();

        // Kiểm tra tính lũy đẳng (Idempotency)
        if (booking.getStatus() == BookingStatus.PAID) {
            return Map.of("RspCode", "00", "Message", "Order already confirmed");
        }

        // Đối chiếu số tiền
        long vnpAmount = Long.parseLong(params.getOrDefault("vnp_Amount", "0")) / 100;
        if (booking.getTotalAmount().longValue() != vnpAmount) {
            return Map.of("RspCode", "04", "Message", "Invalid amount");
        }

        String responseCode = params.get("vnp_ResponseCode");
        String transactionNo = params.getOrDefault("vnp_TransactionNo", "VNP_" + System.currentTimeMillis());

        if ("00".equals(responseCode)) {
            finalizeSuccessfulPayment(booking, transactionNo);
        } else {
            markPaymentFailed(booking, transactionNo);
        }

        return Map.of("RspCode", "00", "Message", "Confirm Success");
    }

    @Transactional
    public Map<String, Object> processMomoIpn(Map<String, Object> payload) {
        String orderId = String.valueOf(payload.getOrDefault("orderId", ""));
        String requestId = String.valueOf(payload.getOrDefault("requestId", ""));
        String amount = String.valueOf(payload.getOrDefault("amount", "0"));
        String orderInfo = String.valueOf(payload.getOrDefault("orderInfo", ""));
        String orderType = String.valueOf(payload.getOrDefault("orderType", "momo_wallet"));
        String transId = String.valueOf(payload.getOrDefault("transId", ""));
        String resultCode = String.valueOf(payload.getOrDefault("resultCode", "-1"));
        String message = String.valueOf(payload.getOrDefault("message", ""));
        String payType = String.valueOf(payload.getOrDefault("payType", ""));
        String responseTime = String.valueOf(payload.getOrDefault("responseTime", ""));
        String extraData = String.valueOf(payload.getOrDefault("extraData", ""));
        String receivedSignature = String.valueOf(payload.getOrDefault("signature", ""));

        String rawHash = "accessKey=" + momoAccessKey
                + "&amount=" + amount
                + "&extraData=" + extraData
                + "&message=" + message
                + "&orderId=" + orderId
                + "&orderInfo=" + orderInfo
                + "&orderType=" + orderType
                + "&partnerCode=" + momoPartnerCode
                + "&payType=" + payType
                + "&requestId=" + requestId
                + "&responseTime=" + responseTime
                + "&resultCode=" + resultCode
                + "&transId=" + transId;

        String expectedSignature = hmacHex("HmacSHA256", momoSecretKey, rawHash);
        if (!receivedSignature.equalsIgnoreCase(expectedSignature)) {
            throw new BadRequestException("Chữ ký MoMo IPN không hợp lệ");
        }

        Booking booking = bookingRepository.findByBookingCode(orderId)
                .orElseThrow(() -> new BadRequestException("Không tìm thấy đơn đặt vé: " + orderId));

        if (booking.getStatus() == BookingStatus.PAID) {
            return Map.of("resultCode", 0, "message", "Already confirmed");
        }

        if (booking.getTotalAmount().longValue() != Long.parseLong(amount)) {
            throw new BadRequestException("Số tiền thanh toán không khớp với đơn hàng");
        }

        if ("0".equals(resultCode)) {
            finalizeSuccessfulPayment(booking, transId);
        } else {
            markPaymentFailed(booking, transId);
        }

        return Map.of("resultCode", 0, "message", "Confirm Success");
    }

    @SuppressWarnings("unchecked")
    private void finalizeSuccessfulPayment(Booking booking, String transactionNo) {
        booking.setStatus(BookingStatus.PAID);
        bookingRepository.save(booking);

        paymentRepository.findByBookingId(booking.getId()).ifPresent(payment -> {
            payment.setStatus(PaymentStatus.SUCCESS);
            payment.setTransactionNo(transactionNo);
            payment.setPaidAt(LocalDateTime.now());
            paymentRepository.save(payment);
        });

        String metaKey = BookingService.BOOKING_META_PREFIX + booking.getBookingCode();
        Object metaObj = redisTemplate.opsForValue().get(metaKey);
        if (metaObj instanceof Map<?, ?> metaMap) {
            List<?> rawSeatIds = (List<?>) metaMap.get("seatIds");
            if (rawSeatIds != null && !rawSeatIds.isEmpty()) {
                List<Long> seatIds = rawSeatIds.stream()
                        .map(id -> Long.valueOf(id.toString()))
                        .toList();

                Showtime showtime = booking.getShowtime();
                List<Seat> seats = seatRepository.findAllById(seatIds);

                List<BookingTicket> tickets = seats.stream()
                        .map(seat -> BookingTicket.builder()
                                .booking(booking)
                                .showtime(showtime)
                                .seat(seat)
                                .price(showtime.getBasePrice().add(seat.getPriceSurcharge()))
                                .build())
                        .toList();

                bookingTicketRepository.saveAll(tickets);
                seatLockService.releaseSeatLocks(showtime.getId(), seatIds);
            }
            redisTemplate.delete(metaKey);
        }
    }

    private void markPaymentFailed(Booking booking, String transactionNo) {
        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        paymentRepository.findByBookingId(booking.getId()).ifPresent(payment -> {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setTransactionNo(transactionNo);
            paymentRepository.save(payment);
        });
    }

    public String buildCanonicalQuery(Map<String, String> params) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            if (sb.length() > 0) sb.append('&');
            sb.append(URLEncoder.encode(entry.getKey(), StandardCharsets.US_ASCII));
            sb.append('=');
            sb.append(URLEncoder.encode(entry.getValue(), StandardCharsets.US_ASCII));
        }
        return sb.toString();
    }

    public String hmacHex(String algorithm, String key, String data) {
        try {
            Mac mac = Mac.getInstance(algorithm);
            SecretKeySpec secretKeySpec = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), algorithm);
            mac.init(secretKeySpec);
            byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(rawHmac.length * 2);
            for (byte b : rawHmac) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Lỗi tạo chữ ký điện tử HMAC", e);
        }
    }
}