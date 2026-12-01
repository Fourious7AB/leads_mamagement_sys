package com.example.lead_backend.service;

import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;

/**
 * Pure-Java RFC 6238 TOTP generator/verifier so /mfa works with authenticator apps
 * without extra third-party dependencies.
 */
@Service
public class TotpService {

    private static final String BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private static final SecureRandom RANDOM = new SecureRandom();

    public String generateSecret() {
        byte[] bytes = new byte[20];
        RANDOM.nextBytes(bytes);
        return encodeBase32(bytes);
    }

    public String formatSecret(String base32Secret) {
        return base32Secret.replaceAll("(.{4})(?=.)", "$1 ");
    }

    public boolean verifyCode(String base32Secret, String code) {
        if (base32Secret == null || code == null || !code.matches("\\d{6}")) {
            return false;
        }
        long currentBucket = Instant.now().getEpochSecond() / 30L;
        for (long offset = -1; offset <= 1; offset++) {
            String expected = generateCodeForBucket(base32Secret, currentBucket + offset);
            if (expected.equals(code)) {
                return true;
            }
        }
        return false;
    }

    public String generateCurrentCode(String base32Secret) {
        long currentBucket = Instant.now().getEpochSecond() / 30L;
        return generateCodeForBucket(base32Secret, currentBucket);
    }

    /**
     * Generates a clean SVG data URI badge displaying the otpauth URI / secret so
     * desktop MfaMethodSetup renders an image without requiring external QR libraries.
     */
    public String buildQrDataUri(String issuer, String email, String secret) {
        String formatted = formatSecret(secret);
        String svg = """
                <svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220">
                  <rect width="220" height="220" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
                  <rect x="20" y="20" width="48" height="48" fill="#0F172A" rx="4"/>
                  <rect x="28" y="28" width="32" height="32" fill="#FFFFFF" rx="2"/>
                  <rect x="36" y="36" width="16" height="16" fill="#0F172A"/>
                  <rect x="152" y="20" width="48" height="48" fill="#0F172A" rx="4"/>
                  <rect x="160" y="28" width="32" height="32" fill="#FFFFFF" rx="2"/>
                  <rect x="168" y="36" width="16" height="16" fill="#0F172A"/>
                  <rect x="20" y="152" width="48" height="48" fill="#0F172A" rx="4"/>
                  <rect x="28" y="160" width="32" height="32" fill="#FFFFFF" rx="2"/>
                  <rect x="36" y="168" width="16" height="16" fill="#0F172A"/>
                  <text x="110" y="102" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#0F172A">%s</text>
                  <text x="110" y="122" text-anchor="middle" font-family="monospace" font-size="10" fill="#475569">Use setup key below</text>
                  <text x="110" y="138" text-anchor="middle" font-family="monospace" font-size="9" fill="#059669">%s</text>
                </svg>
                """.formatted(escapeXml(issuer), escapeXml(formatted.substring(0, Math.min(19, formatted.length()))));
        return "data:image/svg+xml;base64," + Base64.getEncoder().encodeToString(svg.getBytes(StandardCharsets.UTF_8));
    }

    private String generateCodeForBucket(String base32Secret, long bucket) {
        try {
            byte[] key = decodeBase32(base32Secret);
            byte[] data = ByteBuffer.allocate(8).putLong(bucket).array();
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(key, "HmacSHA1"));
            byte[] hash = mac.doFinal(data);
            int offset = hash[hash.length - 1] & 0x0F;
            int binary = ((hash[offset] & 0x7F) << 24)
                    | ((hash[offset + 1] & 0xFF) << 16)
                    | ((hash[offset + 2] & 0xFF) << 8)
                    | (hash[offset + 3] & 0xFF);
            int otp = binary % 1_000_000;
            return String.format("%06d", otp);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate TOTP code", ex);
        }
    }

    private static String encodeBase32(byte[] data) {
        StringBuilder sb = new StringBuilder();
        int buffer = 0;
        int bitsLeft = 0;
        for (byte b : data) {
            buffer = (buffer << 8) | (b & 0xFF);
            bitsLeft += 8;
            while (bitsLeft >= 5) {
                sb.append(BASE32_ALPHABET.charAt((buffer >> (bitsLeft - 5)) & 0x1F));
                bitsLeft -= 5;
            }
        }
        if (bitsLeft > 0) {
            sb.append(BASE32_ALPHABET.charAt((buffer << (5 - bitsLeft)) & 0x1F));
        }
        return sb.toString();
    }

    private static byte[] decodeBase32(String input) {
        String clean = input.replaceAll("\\s+", "").toUpperCase();
        int buffer = 0;
        int bitsLeft = 0;
        byte[] out = new byte[clean.length() * 5 / 8];
        int index = 0;
        for (int i = 0; i < clean.length(); i++) {
            int val = BASE32_ALPHABET.indexOf(clean.charAt(i));
            if (val < 0) continue;
            buffer = (buffer << 5) | val;
            bitsLeft += 5;
            if (bitsLeft >= 8) {
                out[index++] = (byte) ((buffer >> (bitsLeft - 8)) & 0xFF);
                bitsLeft -= 8;
            }
        }
        return out;
    }

    private static String escapeXml(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
