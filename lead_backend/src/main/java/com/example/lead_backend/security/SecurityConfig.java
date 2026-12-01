package com.example.lead_backend.security;

import com.example.lead_backend.config.AppProperties;
import com.example.lead_backend.repository.UserRepository;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(eh -> eh
                        .authenticationEntryPoint((req, res, ex) -> {
                            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            objectMapper.writeValue(res.getWriter(), Map.of(
                                    "message", "Authentication required",
                                    "code", "UNAUTHORIZED",
                                    "error", Map.of("code", "UNAUTHORIZED", "message", "Authentication required")
                            ));
                        })
                        .accessDeniedHandler((req, res, ex) -> {
                            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            objectMapper.writeValue(res.getWriter(), Map.of(
                                    "message", "Admin access required",
                                    "code", "FORBIDDEN",
                                    "error", Map.of("code", "FORBIDDEN", "message", "Admin access required")
                            ));
                        })
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/health").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/app-logs/**").permitAll()
                        .requestMatchers("/api/apps/public/**").permitAll()
                        .requestMatchers("/api/apps/auth/**").permitAll()
                        .requestMatchers(
                                "/api/apps/*/auth/login",
                                "/api/apps/*/auth/register",
                                "/api/apps/*/auth/verify-otp",
                                "/api/apps/*/auth/resend-otp",
                                "/api/apps/*/auth/reset-password-request",
                                "/api/apps/*/auth/reset-password",
                                "/api/apps/*/auth/mfa/**",
                                "/api/apps/*/auth/sso/**"
                        ).permitAll()
                        .requestMatchers("/api/apps/*/analytics/**").permitAll()
                        .requestMatchers("/ws-user-apps/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/apps/*/entities/User").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/apps/*/runtime/users/invite-user").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/apps/*/entities/Lead", "/api/apps/*/entities/Lead/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/apps/*/entities/SalesRep", "/api/apps/*/entities/SalesRep/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/apps/*/entities/SalesRep/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/apps/*/entities/SalesRep/*").hasRole("ADMIN")
                        .requestMatchers("/api/apps/**").authenticated()
                        .anyRequest().permitAll()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public UserDetailsService userDetailsService(UserRepository userRepository) {
        return email -> userRepository.findByEmailIgnoreCase(email)
                .map(UserPrincipal::from)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(appProperties.getCors().getAllowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Retry-After"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
