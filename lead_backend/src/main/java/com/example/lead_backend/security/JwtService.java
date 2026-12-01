package com.example.lead_backend.security;

import com.example.lead_backend.config.AppProperties;
import com.example.lead_backend.model.UserDocument;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;

@Service
public class JwtService {

    public static final String CLAIM_EMAIL = "email";
    public static final String CLAIM_FULL_NAME = "full_name";
    public static final String CLAIM_ROLE = "role";
    public static final String CLAIM_TOKEN_TYPE = "token_type";
    public static final String CLAIM_MFA_PURPOSE = "mfa_purpose";

    public static final String TYPE_ACCESS = "access";
    public static final String TYPE_MFA_SESSION = "mfa_session";
    public static final String TYPE_MFA_MANAGEMENT = "mfa_management";

    private final SecretKey signingKey;
    private final long accessExpirationMs;
    private final long mfaExpirationMs;

    public JwtService(AppProperties appProperties) {
        byte[] raw = appProperties.getJwt().getSecret().getBytes(StandardCharsets.UTF_8);
        if (raw.length < 32) {
            raw = sha256(raw);
        }
        this.signingKey = Keys.hmacShaKeyFor(raw);
        this.accessExpirationMs = appProperties.getJwt().getExpirationMs();
        this.mfaExpirationMs = appProperties.getJwt().getMfaExpirationMs();
    }

    public String generateAccessToken(UserDocument user) {
        return buildToken(user, TYPE_ACCESS, null, accessExpirationMs);
    }

    public String generateMfaSessionToken(UserDocument user, String purpose) {
        return buildToken(user, TYPE_MFA_SESSION, purpose, mfaExpirationMs);
    }

    public String generateMfaManagementToken(UserDocument user) {
        return buildToken(user, TYPE_MFA_MANAGEMENT, "manage", mfaExpirationMs);
    }

    private String buildToken(UserDocument user, String tokenType, String purpose, long ttlMs) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + ttlMs);
        var builder = Jwts.builder()
                .subject(user.getId())
                .claim(CLAIM_EMAIL, user.getEmail())
                .claim(CLAIM_FULL_NAME, user.getFullName() != null ? user.getFullName() : "")
                .claim(CLAIM_ROLE, user.getRole() != null ? user.getRole() : "user")
                .claim(CLAIM_TOKEN_TYPE, tokenType)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey);
        if (purpose != null) {
            builder.claim(CLAIM_MFA_PURPOSE, purpose);
        }
        return builder.compact();
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public UserPrincipal toPrincipal(Claims claims) {
        return new UserPrincipal(
                claims.getSubject(),
                claims.get(CLAIM_EMAIL, String.class),
                claims.get(CLAIM_FULL_NAME, String.class),
                claims.get(CLAIM_ROLE, String.class)
        );
    }

    private static byte[] sha256(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
