package com.example.lead_backend;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.MeetingDocument;
import com.example.lead_backend.repository.ContactLogRepository;
import com.example.lead_backend.repository.LeadRepository;
import com.example.lead_backend.repository.MeetingRepository;
import com.example.lead_backend.repository.SalesRepRepository;
import com.example.lead_backend.security.UserPrincipal;
import com.example.lead_backend.service.EntityQueryService;
import com.example.lead_backend.service.LeadService;
import com.example.lead_backend.service.MeetingService;
import com.example.lead_backend.websocket.MeetingRealtimeHandler;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LeadAndMeetingServiceTest {

    @Mock LeadRepository leadRepository;
    @Mock SalesRepRepository salesRepRepository;
    @Mock ContactLogRepository contactLogRepository;
    @Mock MeetingRepository meetingRepository;
    @Mock EntityQueryService entityQueryService;
    @Mock MeetingRealtimeHandler realtimeHandler;

    @Test
    void partialUpdatePreservesExistingLeadFieldsAndClearsFollowUpOnWon() {
        LeadService leadService = new LeadService(leadRepository, salesRepRepository, contactLogRepository, meetingRepository, entityQueryService, realtimeHandler);
        LeadDocument existing = LeadDocument.builder()
                .id("lead-1")
                .name("Aarav Sharma")
                .company("Apex")
                .phone("+91 98201 44551")
                .phoneTail("9820144551")
                .stage("negotiation")
                .nextFollowUp("2026-12-02T10:00")
                .build();

        when(leadRepository.findById("lead-1")).thenReturn(Optional.of(existing));
        when(leadRepository.findFirstByPhoneTail("9820144551")).thenReturn(Optional.of(existing));
        when(leadRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        LeadDocument updated = leadService.update("lead-1", Map.of("stage", "won"), new UserPrincipal("u1", "a@b.com", "Admin", "admin"));

        assertEquals("Aarav Sharma", updated.getName());
        assertEquals("+91 98201 44551", updated.getPhone());
        assertEquals("won", updated.getStage());
        assertEquals("", updated.getNextFollowUp());
    }

    @Test
    void deleteLeadCascadesContactLogsAndMeetings() {
        LeadService leadService = new LeadService(leadRepository, salesRepRepository, contactLogRepository, meetingRepository, entityQueryService, realtimeHandler);
        LeadDocument existing = LeadDocument.builder().id("lead-1").name("Aarav").build();
        MeetingDocument m1 = MeetingDocument.builder().id("m-1").leadId("lead-1").build();

        when(leadRepository.findById("lead-1")).thenReturn(Optional.of(existing));
        when(meetingRepository.findAllByLeadId("lead-1")).thenReturn(List.of(m1));

        leadService.delete("lead-1");

        verify(contactLogRepository).deleteAllByLeadId("lead-1");
        verify(meetingRepository).deleteAllByLeadId("lead-1");
        verify(realtimeHandler).broadcastMeetingEvent("delete", "m-1", null);
        verify(leadRepository).deleteById("lead-1");
    }

    @Test
    void bookingAlreadyTakenMeetingSlotThrowsConflict() {
        MeetingService meetingService = new MeetingService(meetingRepository, leadRepository, entityQueryService, realtimeHandler);
        LeadDocument lead = LeadDocument.builder().id("lead-1").name("Aarav").company("Apex").build();

        when(leadRepository.findById("lead-1")).thenReturn(Optional.of(lead));
        when(meetingRepository.findAllByDateAndSlotKeyAndStatus("2026-11-30", "10:30-11:15", "booked"))
                .thenReturn(List.of(MeetingDocument.builder().id("existing").build()));

        ApiException ex = assertThrows(ApiException.class, () ->
                meetingService.create(Map.of(
                        "lead_id", "lead-1",
                        "date", "2026-11-30",
                        "slot_key", "10:30-11:15"
                ), new UserPrincipal("u1", "a@b.com", "Admin", "admin"))
        );
        assertEquals(409, ex.getStatus().value());
    }
}
