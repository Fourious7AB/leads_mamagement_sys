package com.example.lead_backend;

import com.example.lead_backend.config.AppProperties;
import com.example.lead_backend.config.MongoIndexConfig;
import com.example.lead_backend.controller.*;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.LeadScoring;
import com.example.lead_backend.model.UserDocument;
import com.example.lead_backend.repository.*;
import com.example.lead_backend.security.JwtAuthenticationFilter;
import com.example.lead_backend.security.JwtService;
import com.example.lead_backend.security.SecurityConfig;
import com.example.lead_backend.service.*;
import com.example.lead_backend.websocket.MeetingRealtimeHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {
        BootstrapController.class,
        AuthController.class,
        MfaController.class,
        UserController.class,
        EntityController.class,
        CoreIntegrationController.class
})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        TotpService.class,
        AuthService.class,
        LeadScoringService.class,
        LeadService.class,
        MeetingService.class,
        ContactLogService.class,
        SalesRepService.class,
        AccountActivityService.class,
        SpreadsheetExtractionService.class
})
class ApiWebMvcIntegrationTest {

    private static final String APP_ID = "6ab9f1da14963fda8e6000f7";

    @Autowired MockMvc mockMvc;
    @Autowired JwtService jwtService;
    @Autowired PasswordEncoder passwordEncoder;

    @MockitoBean UserRepository userRepository;
    @MockitoBean SalesRepRepository salesRepRepository;
    @MockitoBean LeadRepository leadRepository;
    @MockitoBean ContactLogRepository contactLogRepository;
    @MockitoBean MeetingRepository meetingRepository;
    @MockitoBean AccountActivityRepository accountActivityRepository;
    @MockitoBean EntityQueryService entityQueryService;
    @MockitoBean MeetingRealtimeHandler realtimeHandler;
    @MockitoBean MongoIndexConfig mongoIndexConfig;

    @Test
    void publicBootstrapAndLoginInfoWorkWithoutToken() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));

        mockMvc.perform(post("/api/app-logs/" + APP_ID + "/log-user-in-app/home"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));

        mockMvc.perform(get("/api/nonexistent-endpoint"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));

        mockMvc.perform(get("/api/apps/public/prod/public-settings/by-id/" + APP_ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(APP_ID));

        mockMvc.perform(get("/api/apps/public/login-info/by-id/" + APP_ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.auth_config.enable_username_password").value(true));
    }

    @Test
    void protectedEndpointsRequireJwtAndEnforceAdminRbac() throws Exception {
        mockMvc.perform(get("/api/apps/" + APP_ID + "/entities/User/me"))
                .andExpect(status().isUnauthorized());

        UserDocument staff = UserDocument.builder()
                .id("u-staff").email("priya@vaiscrm.com").fullName("Priya Nair")
                .role("user").emailVerified(true)
                .passwordHash(passwordEncoder.encode("Staff@123")).build();
        UserDocument admin = UserDocument.builder()
                .id("u-admin").email("admin@vaiscrm.com").fullName("Vais Admin")
                .role("admin").emailVerified(true)
                .passwordHash(passwordEncoder.encode("Admin@123")).build();

        when(userRepository.findById("u-staff")).thenReturn(Optional.of(staff));
        when(userRepository.findById("u-admin")).thenReturn(Optional.of(admin));
        when(userRepository.findAll()).thenReturn(List.of(admin, staff));
        when(leadRepository.findById("lead-1")).thenReturn(Optional.of(LeadDocument.builder().id("lead-1").name("Aarav").build()));
        when(leadRepository.findById("lead-hot")).thenReturn(Optional.of(LeadDocument.builder()
                .id("lead-hot").name("Hot Lead").stage("negotiation")
                .lastConnectedAt(java.time.LocalDate.now().toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true).interestedInWebsite(true)
                        .askedForDemo(true).pricingSettled(true).build())
                .build()));
        when(meetingRepository.findAllByLeadId("lead-1")).thenReturn(List.of());

        String staffJwt = jwtService.generateAccessToken(staff);
        String adminJwt = jwtService.generateAccessToken(admin);

        // Staff can read /User/me but cannot list all users or delete leads
        mockMvc.perform(get("/api/apps/" + APP_ID + "/entities/User/me")
                        .header("Authorization", "Bearer " + staffJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("priya@vaiscrm.com"))
                .andExpect(jsonPath("$.role").value("user"));

        mockMvc.perform(get("/api/apps/" + APP_ID + "/entities/User")
                        .header("Authorization", "Bearer " + staffJwt))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/apps/" + APP_ID + "/entities/Lead/lead-1")
                        .header("Authorization", "Bearer " + staffJwt))
                .andExpect(status().isForbidden());

        // Admin can list users and delete leads
        mockMvc.perform(get("/api/apps/" + APP_ID + "/entities/User")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("admin@vaiscrm.com"));

        mockMvc.perform(delete("/api/apps/" + APP_ID + "/entities/Lead/lead-1")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted").value(true));

        // Admin cannot delete a Hot lead (only Cold leads are deletable)
        mockMvc.perform(delete("/api/apps/" + APP_ID + "/entities/Lead/lead-hot")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ONLY_COLD_LEAD_DELETABLE"));
    }

    @Test
    void badLoginReturns400AndValidLoginReturnsJwt() throws Exception {
        UserDocument admin = UserDocument.builder()
                .id("u-admin").email("admin@vaiscrm.com").fullName("Vais Admin")
                .role("admin").emailVerified(true)
                .passwordHash(passwordEncoder.encode("Admin@123")).build();
        when(userRepository.findByEmailIgnoreCase("admin@vaiscrm.com")).thenReturn(Optional.of(admin));

        mockMvc.perform(post("/api/apps/" + APP_ID + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@vaiscrm.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));

        mockMvc.perform(post("/api/apps/" + APP_ID + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@vaiscrm.com\",\"password\":\"Admin@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.access_token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("admin"));
    }
}
