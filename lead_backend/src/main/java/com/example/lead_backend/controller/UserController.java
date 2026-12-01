package com.example.lead_backend.controller;

import com.example.lead_backend.security.UserPrincipal;
import com.example.lead_backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/apps/{appId}")
@RequiredArgsConstructor
public class UserController {

    private final AuthService authService;

    @GetMapping("/entities/User/me")
    public Map<String, Object> me(@AuthenticationPrincipal UserPrincipal principal) {
        return authService.getCurrentUser(principal);
    }

    @PutMapping("/entities/User/me")
    public Map<String, Object> updateMe(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body
    ) {
        return authService.updateCurrentUser(principal, body);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/entities/User")
    public List<Map<String, Object>> listUsers() {
        return authService.listUsers();
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/runtime/users/invite-user")
    public Map<String, Object> inviteUser(@RequestBody Map<String, String> body) {
        return authService.inviteUser(body.get("user_email"), body.get("role"));
    }
}
