package com.example.lead_backend.config;

import com.example.lead_backend.websocket.MeetingRealtimeHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketConfigurer {

    private final MeetingRealtimeHandler meetingRealtimeHandler;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(meetingRealtimeHandler, "/ws-user-apps/socket.io/", "/ws-user-apps/socket.io")
                .setAllowedOriginPatterns("*");
    }
}
