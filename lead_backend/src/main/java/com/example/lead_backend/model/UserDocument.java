package com.example.lead_backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "users")
public class UserDocument {

    @Id
    private String id;

    @Indexed(unique = true)
    private String email;

    @JsonIgnore
    @Field("password_hash")
    private String passwordHash;

    @JsonProperty("full_name")
    @Field("full_name")
    private String fullName;

    @Builder.Default
    private String role = "user";

    @JsonIgnore
    @Field("email_verified")
    @Builder.Default
    private boolean emailVerified = false;

    @JsonIgnore
    @Field("otp_code")
    private String otpCode;

    @JsonIgnore
    @Field("otp_expires_at")
    private Instant otpExpiresAt;

    @JsonIgnore
    @Field("reset_token")
    private String resetToken;

    @JsonIgnore
    @Field("reset_token_expires_at")
    private Instant resetTokenExpiresAt;

    @JsonIgnore
    @Field("mfa_methods")
    @Builder.Default
    private Set<String> mfaMethods = new HashSet<>();

    @JsonIgnore
    @Field("totp_secret")
    private String totpSecret;

    @JsonIgnore
    @Field("pending_totp_secret")
    private String pendingTotpSecret;

    @JsonIgnore
    @Field("phone_number")
    private String phoneNumber;

    @JsonIgnore
    @Field("pending_phone_number")
    private String pendingPhoneNumber;

    @JsonIgnore
    @Field("phone_hint")
    private String phoneHint;

    @JsonIgnore
    @Field("sms_mfa_code")
    private String smsMfaCode;

    @JsonIgnore
    @Field("sms_mfa_expires_at")
    private Instant smsMfaExpiresAt;

    @JsonIgnore
    @Field("trusted_device_tokens")
    @Builder.Default
    private List<String> trustedDeviceTokens = new ArrayList<>();

    @JsonIgnore
    @Field("sales_rep_id")
    private String salesRepId;

    @JsonProperty("created_date")
    @Field("created_date")
    private Instant createdDate;

    @JsonProperty("updated_date")
    @Field("updated_date")
    private Instant updatedDate;
}
