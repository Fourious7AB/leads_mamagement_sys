package com.example.lead_backend.websocket;

import com.example.lead_backend.config.AppProperties;
import com.example.lead_backend.model.MeetingDocument;
import com.example.lead_backend.security.JwtService;
import io.jsonwebtoken.Claims;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

/**
 * Minimal Engine.IO v4 / Socket.IO v5 text-frame WebSocket handler compatible with
 * @base44/sdk's socket.io-client (^4.8.x) room subscriptions on /ws-user-apps/socket.io/.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MeetingRealtimeHandler extends TextWebSocketHandler {

    private final JwtService jwtService;
    private final ObjectMapper objectMapper;
    private final AppProperties appProperties;

    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();
    private final Map<String, Set<WebSocketSession>> roomSessions = new ConcurrentHashMap<>();
    private final Map<String, ScheduledFuture<?>> heartbeats = new ConcurrentHashMap<>();
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        Map<String, String> query = parseQuery(session.getUri());
        String token = query.get("token");
        if (token == null || token.isBlank()) {
            log.debug("Closing WebSocket without access token");
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        try {
            Claims claims = jwtService.parseClaims(token);
            String tokenType = claims.get(JwtService.CLAIM_TOKEN_TYPE, String.class);
            if (!JwtService.TYPE_ACCESS.equals(tokenType)) {
                log.debug("Closing WebSocket with non-access token type: {}", tokenType);
                session.close(CloseStatus.POLICY_VIOLATION);
                return;
            }
        } catch (Exception ex) {
            log.debug("Closing WebSocket with invalid token: {}", ex.getMessage());
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        sessions.put(session.getId(), session);

        // Engine.IO v4 handshake open packet (type '0')
        String openPayload = objectMapper.writeValueAsString(Map.of(
                "sid", session.getId(),
                "upgrades", List.of(),
                "pingInterval", 25000,
                "pingTimeout", 20000,
                "maxPayload", 1000000
        ));
        sendRaw(session, "0" + openPayload);

        ScheduledFuture<?> task = scheduler.scheduleAtFixedRate(
                () -> sendPing(session),
                25,
                25,
                TimeUnit.SECONDS
        );
        heartbeats.put(session.getId(), task);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String payload = message.getPayload();
        if (payload == null || payload.isEmpty()) {
            return;
        }

        // Engine.IO ping -> pong
        if ("2".equals(payload)) {
            sendRaw(session, "3");
            return;
        }
        if ("3".equals(payload)) {
            return;
        }

        // Socket.IO CONNECT packet ("40" or "40{...}")
        if (payload.startsWith("40")) {
            String ack = objectMapper.writeValueAsString(Map.of("sid", session.getId()));
            sendRaw(session, "40" + ack);
            return;
        }

        // Socket.IO DISCONNECT packet ("41")
        if (payload.startsWith("41")) {
            cleanup(session);
            if (session.isOpen()) {
                session.close(CloseStatus.NORMAL);
            }
            return;
        }

        // Socket.IO EVENT packet ("42[...]" or "42/nsp,[...]")
        if (payload.startsWith("42")) {
            int bracketIdx = payload.indexOf('[');
            if (bracketIdx < 0) {
                return;
            }
            String jsonArray = payload.substring(bracketIdx);
            List<Object> event = objectMapper.readValue(jsonArray, new TypeReference<>() {});
            if (event.size() < 2) {
                return;
            }
            String eventName = String.valueOf(event.get(0));
            String room = String.valueOf(event.get(1));
            if ("join".equals(eventName)) {
                roomSessions.computeIfAbsent(room, k -> ConcurrentHashMap.newKeySet()).add(session);
            } else if ("leave".equals(eventName)) {
                Set<WebSocketSession> set = roomSessions.get(room);
                if (set != null) {
                    set.remove(session);
                }
            }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        cleanup(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        cleanup(session);
    }

    public void broadcastMeetingEvent(String type, String id, MeetingDocument data) {
        broadcastEntityEvent("Meeting", type, id, data);
    }

    public void broadcastEntityEvent(String entityName, String type, String id, Object data) {
        String room = "entities:" + appProperties.getId() + ":" + entityName;
        Set<WebSocketSession> targets = roomSessions.get(room);
        if (targets == null || targets.isEmpty()) {
            return;
        }
        try {
            Map<String, Object> inner = new LinkedHashMap<>();
            inner.put("type", type);
            inner.put("id", id);
            if (data != null) {
                inner.put("data", data);
            }
            inner.put("timestamp", Instant.now().toString());

            // Base44 SDK's parseRealtimeMessage expects msg.data to be a JSON string.
            String dataStr = objectMapper.writeValueAsString(inner);
            Map<String, Object> msg = Map.of("room", room, "data", dataStr);
            String packet = "42" + objectMapper.writeValueAsString(List.of("update_model", msg));

            for (WebSocketSession s : targets) {
                if (s.isOpen()) {
                    sendRaw(s, packet);
                }
            }
        } catch (Exception ex) {
            log.warn("Failed to broadcast {} realtime event: {}", entityName, ex.getMessage());
        }
    }

    @PreDestroy
    public void shutdown() {
        heartbeats.values().forEach(future -> future.cancel(false));
        heartbeats.clear();
        sessions.values().forEach(s -> {
            try {
                if (s.isOpen()) {
                    s.close(CloseStatus.GOING_AWAY);
                }
            } catch (IOException ignored) {
            }
        });
        sessions.clear();
        roomSessions.clear();
        scheduler.shutdownNow();
    }

    private void sendPing(WebSocketSession session) {
        if (!session.isOpen()) {
            cleanup(session);
            return;
        }
        sendRaw(session, "2");
    }

    private void sendRaw(WebSocketSession session, String text) {
        if (!session.isOpen()) {
            return;
        }
        synchronized (session) {
            try {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(text));
                }
            } catch (IOException ex) {
                cleanup(session);
            }
        }
    }

    private void cleanup(WebSocketSession session) {
        sessions.remove(session.getId());
        ScheduledFuture<?> future = heartbeats.remove(session.getId());
        if (future != null) {
            future.cancel(false);
        }
        roomSessions.values().forEach(set -> set.remove(session));
    }

    private static Map<String, String> parseQuery(URI uri) {
        Map<String, String> result = new HashMap<>();
        if (uri == null || uri.getRawQuery() == null) {
            return result;
        }
        for (String pair : uri.getRawQuery().split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0) {
                String k = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
                String v = URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
                result.put(k, v);
            }
        }
        return result;
    }
}
