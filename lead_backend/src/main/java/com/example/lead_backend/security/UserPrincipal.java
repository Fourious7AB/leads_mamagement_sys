package com.example.lead_backend.security;

import com.example.lead_backend.model.UserDocument;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

@Getter
public class UserPrincipal implements UserDetails {

    private final String id;
    private final String email;
    private final String fullName;
    private final String role;
    private final Collection<? extends GrantedAuthority> authorities;

    public UserPrincipal(String id, String email, String fullName, String role) {
        this.id = id;
        this.email = email;
        this.fullName = fullName;
        this.role = role != null ? role : "user";
        String springRole = "admin".equalsIgnoreCase(this.role) ? "ROLE_ADMIN" : "ROLE_USER";
        this.authorities = List.of(new SimpleGrantedAuthority(springRole));
    }

    public static UserPrincipal from(UserDocument user) {
        return new UserPrincipal(user.getId(), user.getEmail(), user.getFullName(), user.getRole());
    }

    public boolean isAdmin() {
        return "admin".equalsIgnoreCase(role);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return "";
    }

    @Override
    public String getUsername() {
        return email;
    }
}
