package com.example.lead_backend;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.ContactLogDocument;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.LeadScoring;
import com.example.lead_backend.model.MeetingDocument;
import com.example.lead_backend.repository.ContactLogRepository;
import com.example.lead_backend.repository.LeadRepository;
import com.example.lead_backend.repository.MeetingRepository;
import com.example.lead_backend.repository.SalesRepRepository;
import com.example.lead_backend.security.UserPrincipal;
import com.example.lead_backend.service.ContactLogService;
import com.example.lead_backend.service.EntityQueryService;
import com.example.lead_backend.service.LeadScoringService;
import com.example.lead_backend.service.LeadService;
import com.example.lead_backend.service.MeetingService;
import com.example.lead_backend.websocket.MeetingRealtimeHandler;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LeadAndMeetingServiceTest {

    @Mock LeadRepository leadRepository;
    @Mock SalesRepRepository salesRepRepository;
    @Mock ContactLogRepository contactLogRepository;
    @Mock MeetingRepository meetingRepository;
    @Mock EntityQueryService entityQueryService;
    @Mock MeetingRealtimeHandler realtimeHandler;

    private final LeadScoringService scoringService = new LeadScoringService();

    private LeadService newLeadService() {
        return new LeadService(
                leadRepository,
                salesRepRepository,
                contactLogRepository,
                meetingRepository,
                entityQueryService,
                realtimeHandler,
                scoringService
        );
    }

    @Test
    void partialUpdatePreservesExistingLeadFieldsAndClearsFollowUpOnWon() {
        LeadService leadService = newLeadService();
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
    void createLeadAppliesDefaultTenAndComputesHotGrade() {
        LeadService leadService = newLeadService();
        when(leadRepository.save(any())).thenAnswer(inv -> {
            LeadDocument d = inv.getArgument(0);
            d.setId("lead-new");
            return d;
        });

        LeadDocument hotLead = leadService.create(Map.of(
                "name", "Riya Kapoor",
                "lead_scoring", Map.of(
                        "responded_to_contact", true,
                        "interested_in_website", true,
                        "asked_for_demo", true,
                        "pricing_settled", true,
                        "purchase_timeline", "immediate",
                        "client_mood", "calm_good"
                )
        ), new UserPrincipal("u1", "a@b.com", "Admin", "admin"));

        assertEquals(100, hotLead.getLeadScore());
        assertEquals("hot", hotLead.getLeadGrade());
        assertEquals("high", hotLead.getPriority());
        assertEquals(0, hotLead.getInactivityPenalty());
    }

    @Test
    void contactLogYesOrNoRecalculatesInactivityPenaltyAndBroadcastsLead() {
        LeadService leadService = newLeadService();
        ContactLogService contactLogService = new ContactLogService(contactLogRepository, leadRepository, entityQueryService, leadService);

        LeadDocument existing = LeadDocument.builder()
                .id("lead-1")
                .name("Divya")
                .stage("follow_up")
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)
                        .interestedInWebsite(true)
                        .askedForDemo(true)
                        .pricingSettled(true)
                        .build()) // 10 + 20 + 25 + 15 = 70 (Hot)
                .build();

        String tenDaysAgo = LocalDate.now().minusDays(10).toString();
        ContactLogDocument unansweredLog = ContactLogDocument.builder()
                .id("log-1")
                .leadId("lead-1")
                .type("call")
                .summary("No answer")
                .occurredAt(tenDaysAgo)
                .contactedCustomer(false)
                .build();

        when(leadRepository.existsById("lead-1")).thenReturn(true);
        when(contactLogRepository.save(any())).thenReturn(unansweredLog);
        when(leadRepository.findById("lead-1")).thenReturn(Optional.of(existing));
        when(contactLogRepository.findAllByLeadIdOrderByOccurredAtDesc("lead-1")).thenReturn(List.of(unansweredLog));
        when(leadRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        contactLogService.create(Map.of(
                "lead_id", "lead-1",
                "type", "call",
                "summary", "No answer",
                "occurred_at", tenDaysAgo,
                "contacted_customer", false
        ), new UserPrincipal("u1", "a@b.com", "Admin", "admin"));

        assertEquals(-10, existing.getInactivityPenalty());
        assertEquals(60, existing.getLeadScore());
        assertEquals("warm", existing.getLeadGrade());
        verify(realtimeHandler).broadcastEntityEvent(eq("Lead"), eq("update"), eq("lead-1"), any());
    }

    @Test
    void deleteLeadCascadesContactLogsAndMeetings() {
        LeadService leadService = newLeadService();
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
    void deleteRejectsHotAndWarmLeads() {
        LeadService leadService = newLeadService();

        LeadDocument hotLead = LeadDocument.builder()
                .id("lead-hot")
                .name("Hot Prospect")
                .stage("negotiation")
                .lastConnectedAt(LocalDate.now().toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)
                        .interestedInWebsite(true)
                        .askedForDemo(true)
                        .pricingSettled(true)
                        .build()) // 70 -> Hot
                .build();

        LeadDocument warmLead = LeadDocument.builder()
                .id("lead-warm")
                .name("Warm Prospect")
                .stage("contacted")
                .lastConnectedAt(LocalDate.now().toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)
                        .interestedInWebsite(true)
                        .purchaseTimeline("reconnect_1_2_days")
                        .build()) // 40 -> Warm
                .build();

        when(leadRepository.findById("lead-hot")).thenReturn(Optional.of(hotLead));
        when(leadRepository.findById("lead-warm")).thenReturn(Optional.of(warmLead));

        ApiException hotEx = assertThrows(ApiException.class, () -> leadService.delete("lead-hot"));
        assertEquals(400, hotEx.getStatus().value());
        assertEquals("ONLY_COLD_LEAD_DELETABLE", hotEx.getCode());

        ApiException warmEx = assertThrows(ApiException.class, () -> leadService.delete("lead-warm"));
        assertEquals(400, warmEx.getStatus().value());
        assertEquals("ONLY_COLD_LEAD_DELETABLE", warmEx.getCode());

        verify(leadRepository, never()).deleteById(any());
        verify(contactLogRepository, never()).deleteAllByLeadId(any());
        verify(meetingRepository, never()).deleteAllByLeadId(any());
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
