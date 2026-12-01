package com.example.lead_backend.controller;

import com.example.lead_backend.config.AppProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class BootstrapController {

    private final AppProperties appProperties;
    private final ObjectProvider<MongoTemplate> mongoTemplateProvider;

    @GetMapping("/api/health")
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("app_id", appProperties.getId());
        body.put("name", appProperties.getName());
        body.put("timestamp", Instant.now().toString());

        MongoTemplate mongoTemplate = mongoTemplateProvider.getIfAvailable();
        if (mongoTemplate == null) {
            body.put("status", "ok");
            body.put("database", "unconfigured");
            return ResponseEntity.ok(body);
        }

        try {
            mongoTemplate.executeCommand("{ \"ping\": 1 }");
            body.put("status", "ok");
            body.put("database", "up");
            return ResponseEntity.ok(body);
        } catch (Exception ex) {
            body.put("status", "degraded");
            body.put("database", "down");
            body.put("message", "Database connection unavailable");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
        }
    }

    @GetMapping("/api/apps/public/prod/public-settings/by-id/{appId}")
    public Map<String, Object> getPublicSettings(@PathVariable String appId) {
        return Map.of(
                "id", appId,
                "public_settings", Map.of(
                        "name", appProperties.getName(),
                        "app_id", appId
                )
        );
    }

    @GetMapping("/api/apps/public/login-info/by-id/{appId}")
    public Map<String, Object> getPublicLoginInfo(@PathVariable String appId) {
        Map<String, Object> authConfig = new LinkedHashMap<>();
        authConfig.put("mfa_policy", "optional");
        authConfig.put("enable_google_login", false);
        authConfig.put("enable_microsoft_login", false);
        authConfig.put("enable_facebook_login", false);
        authConfig.put("enable_apple_login", false);
        authConfig.put("enable_sso_login", false);
        authConfig.put("use_workspace_sso", false);
        authConfig.put("enable_username_password", true);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("name", appProperties.getName());
        res.put("organization_id", null);
        res.put("auth_config", authConfig);
        return res;
    }

    @GetMapping("/api/apps/auth/logout")
    public ResponseEntity<Void> logout(@RequestParam(value = "from_url", required = false) String fromUrl) {
        String target = resolveSafeRedirect(fromUrl, "/login");
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, target)
                .build();
    }

    @GetMapping({
            "/api/apps/auth/login",
            "/api/apps/auth/{provider}/login",
            "/api/apps/{appId}/auth/sso/login"
    })
    public ResponseEntity<Void> oauthFallback(
            @RequestParam(value = "from_url", required = false) String fromUrl
    ) {
        String target = appProperties.getFrontendUrl() + "/login?oauth=unconfigured";
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, target)
                .build();
    }

    @PostMapping("/api/apps/{appId}/analytics/track/batch")
    public Map<String, Object> trackAnalytics(@PathVariable String appId, @RequestBody(required = false) Map<String, Object> body) {
        return Map.of("ok", true);
    }

    @PostMapping("/api/app-logs/{appId}/log-user-in-app/{pageName}")
    public Map<String, Object> logUserInApp(
            @PathVariable String appId,
            @PathVariable String pageName,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        return Map.of("ok", true);
    }

    private String resolveSafeRedirect(String candidate, String fallbackPath) {
        String fallback = appProperties.getFrontendUrl() + fallbackPath;
        if (candidate == null || candidate.isBlank()) {
            return fallback;
        }
        String trimmed = candidate.trim();
        if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.contains("\\")) {
            return appProperties.getFrontendUrl() + trimmed;
        }
        try {
            URI uri = URI.create(trimmed);
            String origin = uri.getScheme() + "://" + uri.getAuthority();
            if (appProperties.getFrontendUrl().equalsIgnoreCase(origin)
                    || appProperties.getCors().getAllowedOrigins().stream().anyMatch(o -> o.equalsIgnoreCase(origin))) {
                return trimmed;
            }
        } catch (IllegalArgumentException ignored) {
        }
        return fallback;
    }
}
