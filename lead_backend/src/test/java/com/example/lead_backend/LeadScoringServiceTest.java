package com.example.lead_backend;

import com.example.lead_backend.model.ContactLogDocument;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.LeadScoring;
import com.example.lead_backend.service.LeadScoringService;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class LeadScoringServiceTest {

    private final LeadScoringService service = new LeadScoringService();
    private final LocalDate today = LocalDate.of(2026, 12, 1);

    @Test
    void defaultNewLeadScoresTenAndIsCold() {
        LeadDocument lead = LeadDocument.builder()
                .name("Fresh Lead")
                .stage("new")
                .lastConnectedAt(today.toString())
                .build();

        service.recompute(lead, today);

        assertEquals(10, lead.getLeadScore());
        assertEquals("cold", lead.getLeadGrade());
        assertEquals("low", lead.getPriority());
        assertEquals(0, lead.getInactivityPenalty());
    }

    @Test
    void allMaxPositiveAnswersSumToExactlyHundredHot() {
        LeadDocument lead = LeadDocument.builder()
                .name("Max Score Lead")
                .stage("negotiation")
                .lastConnectedAt(today.toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)      // +10
                        .interestedInWebsite(true)     // +20
                        .askedForDemo(true)            // +25
                        .pricingSettled(true)          // +15
                        .purchaseTimeline("immediate") // +25
                        .clientMood("calm_good")       // +5
                        .build())
                .build();

        service.recompute(lead, today);

        assertEquals(100, lead.getLeadScore());
        assertEquals("hot", lead.getLeadGrade());
        assertEquals("high", lead.getPriority());
    }

    @Test
    void gradeThresholdsMatchExactBoundaries() {
        // 35 (10 + 20 + 5) -> Cold (0..39)
        LeadDocument cold = LeadDocument.builder()
                .stage("new").lastConnectedAt(today.toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)
                        .interestedInWebsite(true)
                        .clientMood("calm_good")
                        .build())
                .build();
        service.recompute(cold, today);
        assertEquals(35, cold.getLeadScore());
        assertEquals("cold", cold.getLeadGrade());

        // 40 (10 + 20 + 10 reconnect_1_2_days) -> Warm (40..69)
        LeadDocument warmLow = LeadDocument.builder()
                .stage("contacted").lastConnectedAt(today.toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)
                        .interestedInWebsite(true)
                        .purchaseTimeline("reconnect_1_2_days")
                        .build())
                .build();
        service.recompute(warmLow, today);
        assertEquals(40, warmLow.getLeadScore());
        assertEquals("warm", warmLow.getLeadGrade());
        assertEquals("medium", warmLow.getPriority());

        // 70 (10 + 20 + 25 + 15) -> Hot (70..100)
        LeadDocument hotBoundary = LeadDocument.builder()
                .stage("quotation_sent").lastConnectedAt(today.toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)
                        .interestedInWebsite(true)
                        .askedForDemo(true)
                        .pricingSettled(true)
                        .build())
                .build();
        service.recompute(hotBoundary, today);
        assertEquals(70, hotBoundary.getLeadScore());
        assertEquals("hot", hotBoundary.getLeadGrade());
        assertEquals("high", hotBoundary.getPriority());
    }

    @Test
    void manualNegativeMarksDeductAndClampAtZero() {
        LeadDocument lead = LeadDocument.builder()
                .stage("contacted").lastConnectedAt(today.toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)      // +10
                        .interestedInWebsite(true)     // +20
                        .budgetTooLow(true)            // -25
                        .notInterested(true)           // -30
                        .selectedCompetitor(true)      // -25
                        .build())
                .build();

        service.recompute(lead, today);

        // Raw = 30 - 80 = -50 -> clamped to 0
        assertEquals(0, lead.getLeadScore());
        assertEquals("cold", lead.getLeadGrade());
    }

    @Test
    void automaticNoResponsePenaltiesApplyAt7And30DaysAndResetOnYes() {
        LeadDocument lead = LeadDocument.builder()
                .stage("follow_up")
                .createdDate(Instant.now())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)      // +10
                        .interestedInWebsite(true)     // +20
                        .askedForDemo(true)            // +25
                        .pricingSettled(true)          // +15 -> base 70 (Hot)
                        .build())
                .build();

        // 6 days ago Yes -> 0 penalty (70, Hot)
        service.syncContactDatesFromLogs(lead, List.of(
                ContactLogDocument.builder().type("call").occurredAt(today.minusDays(6).toString()).contactedCustomer(true).build()
        ), today);
        assertEquals(0, lead.getInactivityPenalty());
        assertEquals(70, lead.getLeadScore());
        assertEquals("hot", lead.getLeadGrade());

        // 7 days ago Yes + 2 days ago No -> still 7 days since Yes -> -10 (60, Warm)
        service.syncContactDatesFromLogs(lead, List.of(
                ContactLogDocument.builder().type("call").occurredAt(today.minusDays(2).toString()).contactedCustomer(false).build(),
                ContactLogDocument.builder().type("call").occurredAt(today.minusDays(7).toString()).contactedCustomer(true).build()
        ), today);
        assertEquals(7, lead.getDaysSinceResponse());
        assertEquals(-10, lead.getInactivityPenalty());
        assertEquals(60, lead.getLeadScore());
        assertEquals("warm", lead.getLeadGrade());

        // 30 days ago Yes -> -20 tiered (50, Warm)
        service.syncContactDatesFromLogs(lead, List.of(
                ContactLogDocument.builder().type("call").occurredAt(today.minusDays(30).toString()).contactedCustomer(true).build()
        ), today);
        assertEquals(30, lead.getDaysSinceResponse());
        assertEquals(-20, lead.getInactivityPenalty());
        assertEquals(50, lead.getLeadScore());
        assertEquals("warm", lead.getLeadGrade());

        // New call today with contactedCustomer = true -> penalty resets to 0 (70, Hot)
        service.syncContactDatesFromLogs(lead, List.of(
                ContactLogDocument.builder().type("call").occurredAt(today.toString()).contactedCustomer(true).build(),
                ContactLogDocument.builder().type("call").occurredAt(today.minusDays(30).toString()).contactedCustomer(true).build()
        ), today);
        assertEquals(0, lead.getDaysSinceResponse());
        assertEquals(0, lead.getInactivityPenalty());
        assertEquals(70, lead.getLeadScore());
        assertEquals("hot", lead.getLeadGrade());
    }

    @Test
    void closedWonAndDeliveredDealsFreezeAutomaticInactivityPenalty() {
        LeadDocument wonLead = LeadDocument.builder()
                .stage("won")
                .lastConnectedAt(today.minusDays(45).toString())
                .leadScoring(LeadScoring.builder()
                        .respondedToContact(true)
                        .interestedInWebsite(true)
                        .askedForDemo(true)
                        .pricingSettled(true)
                        .build())
                .build();

        service.recompute(wonLead, today);
        assertEquals(0, wonLead.getInactivityPenalty());
        assertEquals(70, wonLead.getLeadScore());
        assertEquals("hot", wonLead.getLeadGrade());
    }
}
