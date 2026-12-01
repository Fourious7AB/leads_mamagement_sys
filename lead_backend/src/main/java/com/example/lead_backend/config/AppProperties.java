package com.example.lead_backend.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@Data
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private String id = "6ab9f1da14963fda8e6000f7";
    private String name = "Vais CRM";
    private String frontendUrl = "http://localhost:5173";
    private Cors cors = new Cors();
    private Jwt jwt = new Jwt();
    private Upload upload = new Upload();
    private Seed seed = new Seed();

    @Data
    public static class Cors {
        private List<String> allowedOrigins = List.of("http://localhost:5173", "http://127.0.0.1:5173");
    }

    @Data
    public static class Jwt {
        private String secret = "vais-crm-example-jwt-secret-key-for-local-dev-change-in-prod-2026-32bytes";
        private long expirationMs = 86_400_000L;
        private long mfaExpirationMs = 600_000L;
    }

    @Data
    public static class Upload {
        private String dir = System.getProperty("java.io.tmpdir") + "/vais-crm-uploads";
    }

    @Data
    public static class Seed {
        private boolean enabled = true;
    }
}
