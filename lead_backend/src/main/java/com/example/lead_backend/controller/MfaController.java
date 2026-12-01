package com.example.lead_backend.controller;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.UserDocument;
import com.example.lead_backend.security.JwtService;
import com.example.lead_backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/apps/{appId}/auth/mfa")
@RequiredArgsConstructor
public class MfaController {

    private final AuthService authService;

    @PostMapping("/exchange")
    public Map<String, Object> exchange(@RequestBody(required = false) Map<String, String> body) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "MFA_EXCHANGE_UNAVAILABLE", "PKCE MFA exchange requires an external OAuth provider");
    }

    @PostMapping("/handoff")
    public Map<String, Object> handoff(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        authService.authenticateMfaToken(authHeader, null);
        throw new ApiException(HttpStatus.BAD_REQUEST, "MFA_HANDOFF_UNAVAILABLE", "Platform handoff is unavailable in standalone mode");
    }

    @PostMapping("/verify")
    public Map<String, Object> verify(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, JwtService.TYPE_MFA_SESSION);
        boolean isManage = authService.isManageSession(authHeader);
        String code = asString(body.get("code"));
        String method = asString(body.get("method"));
        return authService.verifyMfa(user, code, method, isManage);
    }

    @PostMapping("/resend")
    public Map<String, Object> resend(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, JwtService.TYPE_MFA_SESSION);
        boolean isManage = authService.isManageSession(authHeader);
        return authService.sendSmsCode(user, null, isManage);
    }

    @PostMapping("/totp/setup")
    public Map<String, Object> setupTotp(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, null);
        return authService.setupTotp(user);
    }

    @PostMapping("/totp/verify")
    public Map<String, Object> verifyTotp(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, null);
        boolean isManage = authService.isManageSession(authHeader);
        return authService.confirmTotp(user, asString(body.get("code")), isManage);
    }

    @PostMapping("/sms/send-code")
    public Map<String, Object> sendSmsCode(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, null);
        boolean isManage = authService.isManageSession(authHeader);
        String phone = body != null ? asString(body.get("phone_number")) : null;
        return authService.sendSmsCode(user, phone, isManage);
    }

    @PostMapping("/sms/verify")
    public Map<String, Object> verifySms(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, null);
        boolean isManage = authService.isManageSession(authHeader);
        return authService.confirmSms(user, asString(body.get("code")), isManage);
    }

    @GetMapping("/status")
    public Map<String, Object> status(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, JwtService.TYPE_MFA_MANAGEMENT);
        return authService.getMfaStatus(user);
    }

    @PostMapping("/disable")
    public Map<String, Object> disable(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, JwtService.TYPE_MFA_MANAGEMENT);
        return authService.disableMfaMethod(
                user,
                asString(body.get("method")),
                asString(body.get("code")),
                asString(body.get("verification_method"))
        );
    }

    @PostMapping("/trusted-devices/clear")
    public Map<String, Object> clearTrustedDevices(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        UserDocument user = authService.authenticateMfaToken(authHeader, JwtService.TYPE_MFA_MANAGEMENT);
        return authService.clearTrustedDevices(user, asString(body.get("code")), asString(body.get("method")));
    }

    private static String asString(Object v) {
        return v == null ? null : String.valueOf(v);
    }
}
