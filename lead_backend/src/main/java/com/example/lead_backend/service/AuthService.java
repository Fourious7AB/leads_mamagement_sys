package com.example.lead_backend.service;

import com.example.lead_backend.config.AppProperties;
import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.AccountActivityDocument;
import com.example.lead_backend.model.SalesRepDocument;
import com.example.lead_backend.model.UserDocument;
import com.example.lead_backend.repository.AccountActivityRepository;
import com.example.lead_backend.repository.SalesRepRepository;
import com.example.lead_backend.repository.UserRepository;
import com.example.lead_backend.security.JwtService;
import com.example.lead_backend.security.UserPrincipal;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final SalesRepRepository salesRepRepository;
    private final AccountActivityRepository accountActivityRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TotpService totpService;
    private final AppProperties appProperties;

    public Map<String, Object> login(String emailRaw, String password, String mfaAction) {
        String email = normalizeEmail(emailRaw);
        UserDocument user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CREDENTIALS", "Invalid email or password"));

        if (user.getPasswordHash() == null || !passwordEncoder.matches(password != null ? password : "", user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CREDENTIALS", "Invalid email or password");
        }
        if (!user.isEmailVerified()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMAIL_NOT_VERIFIED", "Please verify your email address with the OTP code first");
        }

        boolean manageMode = "manage".equalsIgnoreCase(mfaAction);
        boolean hasMfa = user.getMfaMethods() != null && !user.getMfaMethods().isEmpty();

        if (manageMode || hasMfa) {
            Map<String, Object> challenge = new LinkedHashMap<>();
            challenge.put("mfa_session_token", jwtService.generateMfaSessionToken(user, manageMode ? "manage" : "signin"));
            challenge.put("next_step", hasMfa ? "verify" : "enroll");
            challenge.put("mfa_methods", new ArrayList<>(user.getMfaMethods() != null ? user.getMfaMethods() : Set.of()));
            challenge.put("phone_hint", user.getPhoneHint());
            return challenge;
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("access_token", jwtService.generateAccessToken(user));
        result.put("user", toUserDto(user));
        return result;
    }

    public Map<String, Object> register(String emailRaw, String password, String fullName) {
        String email = normalizeEmail(emailRaw);
        if (email.isBlank() || !email.contains("@")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_EMAIL", "Valid email address is required");
        }
        if (password == null || password.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "WEAK_PASSWORD", "Password must be at least 6 characters");
        }

        Optional<UserDocument> existingOpt = userRepository.findByEmailIgnoreCase(email);
        if (existingOpt.isPresent() && existingOpt.get().isEmailVerified()) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "An account with this email already exists");
        }

        String otp = generateSixDigitCode();
        Instant now = Instant.now();

        UserDocument user = existingOpt.orElseGet(UserDocument::new);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setFullName(fullName != null && !fullName.isBlank() ? fullName.trim() : deriveNameFromEmail(email));
        if (user.getRole() == null || user.getRole().isBlank()) {
            user.setRole("user");
        }
        user.setEmailVerified(false);
        user.setOtpCode(otp);
        user.setOtpExpiresAt(now.plus(10, ChronoUnit.MINUTES));
        if (user.getCreatedDate() == null) {
            user.setCreatedDate(now);
        }
        user.setUpdatedDate(now);

        userRepository.save(user);
        log.info("=== VAIS CRM REGISTRATION OTP for {} : {} ===", email, otp);

        return Map.of("message", "Verification code sent", "email", email);
    }

    public Map<String, Object> verifyOtp(String emailRaw, String otpCode) {
        String email = normalizeEmail(emailRaw);
        UserDocument user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_OTP", "Invalid verification code"));

        if (user.getOtpCode() == null || user.getOtpExpiresAt() == null
                || Instant.now().isAfter(user.getOtpExpiresAt())
                || !user.getOtpCode().equals(otpCode != null ? otpCode.trim() : "")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_OTP", "Invalid or expired verification code");
        }

        user.setEmailVerified(true);
        user.setOtpCode(null);
        user.setOtpExpiresAt(null);
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("access_token", jwtService.generateAccessToken(user));
        result.put("user", toUserDto(user));
        return result;
    }

    public Map<String, Object> resendOtp(String emailRaw) {
        String email = normalizeEmail(emailRaw);
        UserDocument user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "No pending registration found for that email"));

        String otp = generateSixDigitCode();
        user.setOtpCode(otp);
        user.setOtpExpiresAt(Instant.now().plus(10, ChronoUnit.MINUTES));
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);

        log.info("=== VAIS CRM RESENT REGISTRATION OTP for {} : {} ===", email, otp);
        return Map.of("message", "Verification code sent");
    }

    public Map<String, Object> requestPasswordReset(String emailRaw) {
        String email = normalizeEmail(emailRaw);
        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
            String token = UUID.randomUUID().toString();
            user.setResetToken(token);
            user.setResetTokenExpiresAt(Instant.now().plus(1, ChronoUnit.HOURS));
            user.setUpdatedDate(Instant.now());
            userRepository.save(user);
            String resetUrl = appProperties.getFrontendUrl() + "/reset-password?token=" + token;
            log.info("=== VAIS CRM PASSWORD RESET LINK for {} : {} ===", email, resetUrl);
        });
        return Map.of("ok", true);
    }

    public Map<String, Object> resetPassword(String resetToken, String newPassword) {
        if (resetToken == null || resetToken.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "Reset token is required");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "WEAK_PASSWORD", "New password must be at least 6 characters");
        }

        UserDocument user = userRepository.findByResetToken(resetToken.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "Invalid or expired password reset link"));

        if (user.getResetTokenExpiresAt() == null || Instant.now().isAfter(user.getResetTokenExpiresAt())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EXPIRED_TOKEN", "This password reset link has expired");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setEmailVerified(true);
        user.setResetToken(null);
        user.setResetTokenExpiresAt(null);
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);

        accountActivityRepository.save(AccountActivityDocument.builder()
                .action("Password reset completed")
                .actor(user.getEmail())
                .actorRole(user.getRole())
                .target(user.getEmail())
                .actorUserId(user.getId())
                .targetUserId(user.getId())
                .detail("Set a new password via reset link.")
                .createdDate(Instant.now())
                .build());

        return Map.of("ok", true);
    }

    public Map<String, Object> changePassword(UserPrincipal principal, String userId, String currentPassword, String newPassword) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication required");
        }
        String targetUserId = (userId != null && !userId.isBlank()) ? userId : principal.getId();
        if (!principal.isAdmin() && !principal.getId().equals(targetUserId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Cannot change another user's password");
        }

        UserDocument user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found"));

        if (currentPassword == null || !passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PASSWORD", "Current password is incorrect");
        }
        if (newPassword == null || newPassword.length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "WEAK_PASSWORD", "New password must be at least 8 characters");
        }
        if (newPassword.equals(currentPassword)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SAME_PASSWORD", "New password must be different from your current password");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);
        return Map.of("ok", true);
    }

    // --- User Profile & Admin User Operations ---

    public Map<String, Object> getCurrentUser(UserPrincipal principal) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication required");
        }
        UserDocument user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User no longer exists"));
        return toUserDto(user);
    }

    public Map<String, Object> updateCurrentUser(UserPrincipal principal, Map<String, Object> updates) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication required");
        }
        UserDocument user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User not found"));
        if (updates != null && updates.containsKey("full_name")) {
            Object raw = updates.get("full_name");
            user.setFullName(raw != null ? String.valueOf(raw).trim() : "");
        }
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);
        return toUserDto(user);
    }

    public List<Map<String, Object>> listUsers() {
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(u -> u.getEmail() != null ? u.getEmail() : ""))
                .map(this::toUserDto)
                .toList();
    }

    public Map<String, Object> inviteUser(String emailRaw, String roleRaw) {
        String email = normalizeEmail(emailRaw);
        if (email.isBlank() || !email.contains("@")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_EMAIL", "Valid email address is required");
        }
        String role = "admin".equalsIgnoreCase(roleRaw) ? "admin" : "user";
        Instant now = Instant.now();
        String resetToken = UUID.randomUUID().toString();

        UserDocument user = userRepository.findByEmailIgnoreCase(email).orElseGet(UserDocument::new);
        boolean isNew = user.getId() == null;
        if (isNew) {
            user.setEmail(email);
            user.setFullName(deriveNameFromEmail(email));
            user.setPasswordHash(passwordEncoder.encode("Staff@123"));
            user.setCreatedDate(now);
        }
        user.setRole(role);
        user.setEmailVerified(true);
        user.setResetToken(resetToken);
        user.setResetTokenExpiresAt(now.plus(7, ChronoUnit.DAYS));
        user.setUpdatedDate(now);

        // Link to existing SalesRep if email matches
        if (user.getSalesRepId() == null) {
            Optional<SalesRepDocument> repOpt = salesRepRepository.findByEmailIgnoreCase(email);
            repOpt.ifPresent(rep -> user.setSalesRepId(rep.getId()));
        }

        UserDocument saved = userRepository.save(user);
        String inviteUrl = appProperties.getFrontendUrl() + "/reset-password?token=" + resetToken;
        log.info("=== VAIS CRM INVITE LINK for {} ({}) : {} (dev temp password if new: Staff@123) ===",
                email, role, inviteUrl);

        return toUserDto(saved);
    }

    // --- MFA Flows ---

    public UserDocument authenticateMfaToken(String authHeader, String requiredType) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "MFA_UNAUTHORIZED", "Your sign-in expired. Please sign in again.");
        }
        String token = authHeader.substring(7).trim();
        try {
            Claims claims = jwtService.parseClaims(token);
            String tokenType = claims.get(JwtService.CLAIM_TOKEN_TYPE, String.class);
            boolean valid = requiredType == null
                    ? (JwtService.TYPE_MFA_SESSION.equals(tokenType) || JwtService.TYPE_MFA_MANAGEMENT.equals(tokenType))
                    : requiredType.equals(tokenType);
            if (!valid) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "MFA_UNAUTHORIZED", "Your sign-in expired. Please sign in again.");
            }
            return userRepository.findById(claims.getSubject())
                    .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "MFA_UNAUTHORIZED", "Your sign-in expired."));
        } catch (JwtException | IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "MFA_UNAUTHORIZED", "Your sign-in expired. Please sign in again.");
        }
    }

    public boolean isManageSession(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) return false;
        Claims claims = jwtService.parseClaims(authHeader.substring(7).trim());
        String type = claims.get(JwtService.CLAIM_TOKEN_TYPE, String.class);
        String purpose = claims.get(JwtService.CLAIM_MFA_PURPOSE, String.class);
        return JwtService.TYPE_MFA_MANAGEMENT.equals(type) || "manage".equals(purpose);
    }

    public Map<String, Object> setupTotp(UserDocument user) {
        String secret = totpService.generateSecret();
        user.setPendingTotpSecret(secret);
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("qr_code", totpService.buildQrDataUri(appProperties.getName(), user.getEmail(), secret));
        res.put("secret_formatted", totpService.formatSecret(secret));
        res.put("mfa_management_token", jwtService.generateMfaManagementToken(user));
        return res;
    }

    public Map<String, Object> confirmTotp(UserDocument user, String code, boolean isManage) {
        String secret = user.getPendingTotpSecret() != null ? user.getPendingTotpSecret() : user.getTotpSecret();
        if (secret == null || !totpService.verifyCode(secret, code)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_MFA_CODE", "Invalid authenticator code");
        }
        user.setTotpSecret(secret);
        user.setPendingTotpSecret(null);
        user.getMfaMethods().add("totp");
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);

        return mfaFinishResponse(user, isManage);
    }

    public Map<String, Object> sendSmsCode(UserDocument user, String phoneNumber, boolean isManage) {
        String targetPhone = (phoneNumber != null && !phoneNumber.isBlank()) ? phoneNumber.trim() : user.getPhoneNumber();
        if (targetPhone == null || targetPhone.replaceAll("\\D", "").length() < 7) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PHONE", "Invalid phone number. Please check the number and try again.");
        }
        String code = generateSixDigitCode();
        user.setPendingPhoneNumber(targetPhone);
        user.setSmsMfaCode(code);
        user.setSmsMfaExpiresAt(Instant.now().plus(5, ChronoUnit.MINUTES));
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);

        log.info("=== VAIS CRM SMS MFA CODE for {} ({}) : {} ===", user.getEmail(), targetPhone, code);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", true);
        if (isManage) {
            res.put("mfa_management_token", jwtService.generateMfaManagementToken(user));
        }
        return res;
    }

    public Map<String, Object> confirmSms(UserDocument user, String code, boolean isManage) {
        if (user.getSmsMfaCode() == null || user.getSmsMfaExpiresAt() == null
                || Instant.now().isAfter(user.getSmsMfaExpiresAt())
                || !user.getSmsMfaCode().equals(code != null ? code.trim() : "")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_MFA_CODE", "Invalid or expired verification code");
        }
        if (user.getPendingPhoneNumber() != null && !user.getPendingPhoneNumber().isBlank()) {
            String phone = user.getPendingPhoneNumber();
            user.setPhoneNumber(phone);
            String digits = phone.replaceAll("\\D", "");
            String tail = digits.length() > 4 ? digits.substring(digits.length() - 4) : digits;
            user.setPhoneHint("••• ••• " + tail);
            user.setPendingPhoneNumber(null);
        }
        user.setSmsMfaCode(null);
        user.setSmsMfaExpiresAt(null);
        user.getMfaMethods().add("sms");
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);

        return mfaFinishResponse(user, isManage);
    }

    public Map<String, Object> verifyMfa(UserDocument user, String code, String method, boolean isManage) {
        if ("totp".equalsIgnoreCase(method)) {
            if (!totpService.verifyCode(user.getTotpSecret(), code)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_MFA_CODE", "Invalid authenticator code");
            }
        } else if ("sms".equalsIgnoreCase(method)) {
            if (user.getSmsMfaCode() == null || user.getSmsMfaExpiresAt() == null
                    || Instant.now().isAfter(user.getSmsMfaExpiresAt())
                    || !user.getSmsMfaCode().equals(code != null ? code.trim() : "")) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_MFA_CODE", "Invalid or expired SMS code");
            }
            user.setSmsMfaCode(null);
            user.setSmsMfaExpiresAt(null);
            userRepository.save(user);
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_METHOD", "Unsupported MFA method");
        }
        return mfaFinishResponse(user, isManage);
    }

    public Map<String, Object> getMfaStatus(UserDocument user) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("methods", new ArrayList<>(user.getMfaMethods() != null ? user.getMfaMethods() : Set.of()));
        res.put("phone_hint", user.getPhoneHint());
        return res;
    }

    public Map<String, Object> disableMfaMethod(UserDocument user, String method, String code, String verificationMethod) {
        verifyMfa(user, code, verificationMethod != null ? verificationMethod : method, true);
        user.getMfaMethods().remove(method);
        if ("totp".equalsIgnoreCase(method)) {
            user.setTotpSecret(null);
            user.setPendingTotpSecret(null);
        } else if ("sms".equalsIgnoreCase(method)) {
            user.setPhoneNumber(null);
            user.setPhoneHint(null);
        }
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);
        return Map.of("mfa_management_token", jwtService.generateMfaManagementToken(user));
    }

    public Map<String, Object> clearTrustedDevices(UserDocument user, String code, String method) {
        verifyMfa(user, code, method, true);
        user.getTrustedDeviceTokens().clear();
        user.setUpdatedDate(Instant.now());
        userRepository.save(user);
        return Map.of("mfa_management_token", jwtService.generateMfaManagementToken(user));
    }

    private Map<String, Object> mfaFinishResponse(UserDocument user, boolean isManage) {
        Map<String, Object> res = new LinkedHashMap<>();
        if (isManage) {
            res.put("mfa_management_token", jwtService.generateMfaManagementToken(user));
        } else {
            res.put("access_token", jwtService.generateAccessToken(user));
            res.put("user", toUserDto(user));
        }
        return res;
    }

    public Map<String, Object> toUserDto(UserDocument user) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", user.getId());
        dto.put("full_name", user.getFullName() != null ? user.getFullName() : "");
        dto.put("email", user.getEmail());
        dto.put("role", user.getRole() != null ? user.getRole() : "user");
        return dto;
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String generateSixDigitCode() {
        return String.format("%06d", RANDOM.nextInt(1_000_000));
    }

    private static String deriveNameFromEmail(String email) {
        String local = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String[] parts = local.replace('.', ' ').replace('_', ' ').replace('-', ' ').trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            if (p.isEmpty()) continue;
            if (!sb.isEmpty()) sb.append(' ');
            sb.append(Character.toUpperCase(p.charAt(0))).append(p.substring(1));
        }
        return sb.isEmpty() ? "Team Member" : sb.toString();
    }
}
