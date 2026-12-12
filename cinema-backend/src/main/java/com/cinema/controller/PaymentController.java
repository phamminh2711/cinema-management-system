package com.cinema.controller;

import com.cinema.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @RequestMapping(value = {"/vnpay-ipn", "/vnpay/ipn"}, method = {RequestMethod.GET, RequestMethod.POST})
    public ResponseEntity<Object> vnpayIpn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(paymentService.processVnpayIpn(params));
    }

    @PostMapping({"/momo-ipn", "/momo/ipn"})
    public ResponseEntity<Object> momoIpn(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(paymentService.processMomoIpn(payload));
    }
}