package com.example.lead_backend;

import com.example.lead_backend.config.AppProperties;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.MeetingDocument;
import com.example.lead_backend.model.UserDocument;
import com.example.lead_backend.security.JwtService;
import com.example.lead_backend.websocket.MeetingRealtimeHandler;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class MeetingRealtimeHandlerTest {

    @Test
    void rejectsMissingOrNonAccessTokens() throws Exception {
        AppProperties props = new AppProperties();
        props.setId("6ab9f1da14963fda8e6000f7");
        JwtService jwtService = new JwtService(props);
        MeetingRealtimeHandler handler = new MeetingRealtimeHandler(jwtService, new ObjectMapper(), props);

        WebSocketSession unauth = mock(WebSocketSession.class);
        when(unauth.getUri()).thenReturn(URI.create("ws://localhost:8080/ws-user-apps/socket.io/?app_id=6ab9f1da14963fda8e6000f7"));
        handler.afterConnectionEstablished(unauth);
        verify(unauth).close(CloseStatus.POLICY_VIOLATION);

        UserDocument user = UserDocument.builder().id("u-1").email("a@b.com").fullName("Admin").role("admin").build();
        String mfaToken = jwtService.generateMfaSessionToken(user, "signin");
        WebSocketSession mfaSession = mock(WebSocketSession.class);
        when(mfaSession.getUri()).thenReturn(URI.create("ws://localhost:8080/ws-user-apps/socket.io/?token=" + mfaToken));
        handler.afterConnectionEstablished(mfaSession);
        verify(mfaSession).close(CloseStatus.POLICY_VIOLATION);

        handler.shutdown();
    }

    @Test
    void handlesEngineIoHandshakeJoinAndBroadcast() throws Exception {
        AppProperties props = new AppProperties();
        props.setId("6ab9f1da14963fda8e6000f7");
        JwtService jwtService = new JwtService(props);
        ObjectMapper mapper = new ObjectMapper();
        MeetingRealtimeHandler handler = new MeetingRealtimeHandler(jwtService, mapper, props);

        UserDocument user = UserDocument.builder().id("u-1").email("a@b.com").fullName("Admin").role("admin").build();
        String token = jwtService.generateAccessToken(user);

        List<String> sentMessages = new ArrayList<>();
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getId()).thenReturn("ws-1");
        when(session.isOpen()).thenReturn(true);
        when(session.getUri()).thenReturn(URI.create("ws://localhost:8080/ws-user-apps/socket.io/?app_id=6ab9f1da14963fda8e6000f7&EIO=4&transport=websocket&token=" + token));
        doAnswer(inv -> {
            sentMessages.add(((TextMessage) inv.getArgument(0)).getPayload());
            return null;
        }).when(session).sendMessage(any(TextMessage.class));

        handler.afterConnectionEstablished(session);
        assertTrue(sentMessages.get(0).startsWith("0{"));
        assertTrue(sentMessages.get(0).contains("\"sid\":\"ws-1\""));

        handler.handleMessage(session, new TextMessage("40"));
        assertEquals("40{\"sid\":\"ws-1\"}", sentMessages.get(1));

        handler.handleMessage(session, new TextMessage("2"));
        assertEquals("3", sentMessages.get(2));

        String meetingRoom = "entities:6ab9f1da14963fda8e6000f7:Meeting";
        String leadRoom = "entities:6ab9f1da14963fda8e6000f7:Lead";
        handler.handleMessage(session, new TextMessage("42[\"join\",\"" + meetingRoom + "\"]"));
        handler.handleMessage(session, new TextMessage("42[\"join\",\"" + leadRoom + "\"]"));

        MeetingDocument meeting = MeetingDocument.builder()
                .id("m1").leadId("l1").leadName("Aarav").date("2026-11-30")
                .slotKey("10:30-11:15").status("booked").build();
        handler.broadcastMeetingEvent("create", "m1", meeting);

        LeadDocument lead = LeadDocument.builder().id("l1").name("Aarav").stage("contacted").build();
        handler.broadcastEntityEvent("Lead", "update", "l1", lead);

        assertEquals(5, sentMessages.size());
        assertTrue(sentMessages.get(3).startsWith("42[\"update_model\","));
        assertTrue(sentMessages.get(3).contains(meetingRoom));
        assertTrue(sentMessages.get(3).contains("\\\"type\\\":\\\"create\\\""));

        assertTrue(sentMessages.get(4).contains(leadRoom));
        assertTrue(sentMessages.get(4).contains("\\\"type\\\":\\\"update\\\""));

        handler.shutdown();
    }
}
