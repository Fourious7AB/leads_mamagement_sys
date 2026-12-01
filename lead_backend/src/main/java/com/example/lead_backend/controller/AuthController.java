package com.example.lead_backend.controller;

import com.example.lead_backend.security.UserPrincipal;
import com.example.lead_backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/apps/{appId}/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public Map<String, Object> login(
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "X-App-Mfa-Action", required = false) String mfaAction
    ) {
        return authService.login(body.get("email"), body.get("password"), mfaAction);
    }

    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody Map<String, String> body) {
        return authService.register(body.get("email"), body.get("password"), body.get("full_name"));
    }

    @PostMapping("/verify-otp")
    public Map<String, Object> verifyOtp(@RequestBody Map<String, String> body) {
        String code = body.get("otp_code") != null ? body.get("otp_code") : body.get("otpCode");
        return authService.verifyOtp(body.get("email"), code);
    }

    @PostMapping("/resend-otp")
    public Map<String, Object> resendOtp(@RequestBody Map<String, String> body) {
        return authService.resendOtp(body.get("email"));
    }

    @PostMapping("/reset-password-request")
    public Map<String, Object> resetPasswordRequest(@RequestBody Map<String, String> body) {
        return authService.requestPasswordReset(body.get("email"));
    }

    @PostMapping("/reset-password")
    public Map<String, Object> resetPassword(@RequestBody Map<String, String> body) {
        String token = body.get("reset_token") != null ? body.get("reset_token") : body.get("resetToken");
        String next = body.get("new_password") != null ? body.get("new_password") : body.get("newPassword");
        return authService.resetPassword(token, next);
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, String> body
    ) {
        String userId = body.get("user_id") != null ? body.get("user_id") : body.get("userId");
        String current = body.get("current_password") != null ? body.get("current_password") : body.get("currentPassword");
        String next = body.get("new_password") != null ? body.get("new_password") : body.get("newPassword");
        return authService.changePassword(principal, userId, current, next);
    }
}
