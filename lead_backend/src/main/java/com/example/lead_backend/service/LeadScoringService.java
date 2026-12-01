package com.example.lead_backend.service;

import com.example.lead_backend.model.ContactLogDocument;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.LeadScoring;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Service
public class LeadScoringService {

    public static final int PTS_RESPONDED_TO_CONTACT = 10;
    public static final int PTS_INTERESTED_IN_WEBSITE = 20;
    public static final int PTS_ASKED_FOR_DEMO = 25;
    public static final int PTS_PRICING_SETTLED = 15;
    public static final int PTS_PURCHASE_IMMEDIATE = 25;
    public static final int PTS_PURCHASE_RECONNECT_1_2_DAYS = 10;
    public static final int PTS_MOOD_CALM_GOOD = 5;

    public static final int PENALTY_BUDGET_TOO_LOW = -25;
    public static final int PENALTY_NOT_INTERESTED = -30;
    public static final int PENALTY_SELECTED_COMPETITOR = -25;

    public static final int PENALTY_NO_RESPONSE_7_DAYS = -10;
    public static final int PENALTY_NO_RESPONSE_30_DAYS = -20;

    public void applyScoringPatch(LeadDocument doc, Object rawScoring, boolean isCreate) {
        LeadScoring scoring = doc.getLeadScoring();
        if (scoring == null) {
            scoring = LeadScoring.defaultScoring();
            doc.setLeadScoring(scoring);
        }
        if (!(rawScoring instanceof Map<?, ?> map)) {
            if (isCreate) {
                scoring.setRespondedToContact(true);
            }
            return;
        }
        if (map.containsKey("responded_to_contact")) {
            scoring.setRespondedToContact(toBool(map.get("responded_to_contact")));
        } else if (isCreate && scoring.getRespondedToContact() == null) {
            scoring.setRespondedToContact(true);
        }
        if (map.containsKey("interested_in_website")) {
            scoring.setInterestedInWebsite(toBool(map.get("interested_in_website")));
        }
        if (map.containsKey("asked_for_demo")) {
            scoring.setAskedForDemo(toBool(map.get("asked_for_demo")));
        }
        if (map.containsKey("pricing_settled")) {
            scoring.setPricingSettled(toBool(map.get("pricing_settled")));
        }
        if (map.containsKey("purchase_timeline")) {
            scoring.setPurchaseTimeline(CrmRules.normalizePurchaseTimeline(toStr(map.get("purchase_timeline"))));
        }
        if (map.containsKey("client_mood")) {
            scoring.setClientMood(CrmRules.normalizeClientMood(toStr(map.get("client_mood"))));
        }
        if (map.containsKey("budget_too_low")) {
            scoring.setBudgetTooLow(toBool(map.get("budget_too_low")));
        }
        if (map.containsKey("not_interested")) {
            scoring.setNotInterested(toBool(map.get("not_interested")));
        }
        if (map.containsKey("selected_competitor")) {
            scoring.setSelectedCompetitor(toBool(map.get("selected_competitor")));
        }
    }

    /**
     * Re-derives last_connected_at and earliest_unanswered_at from the lead's ContactLog history,
     * then recalculates score, grade, inactivity penalty, and synced legacy priority.
     */
    public void syncContactDatesFromLogs(LeadDocument lead, List<ContactLogDocument> logs, LocalDate today) {
        LocalDate latestYes = null;
        LocalDate earliestNo = null;

        if (logs != null) {
            for (ContactLogDocument log : logs) {
                if (log == null || log.getContactedCustomer() == null) {
                    continue;
                }
                LocalDate logDate = parseDate(log.getOccurredAt());
                if (logDate == null && log.getCreatedDate() != null) {
                    logDate = toLocalDate(log.getCreatedDate());
                }
                if (logDate == null) {
                    continue;
                }
                if (Boolean.TRUE.equals(log.getContactedCustomer())) {
                    if (latestYes == null || logDate.isAfter(latestYes)) {
                        latestYes = logDate;
                    }
                } else {
                    if (earliestNo == null || logDate.isBefore(earliestNo)) {
                        earliestNo = logDate;
                    }
                }
            }
        }

        if (latestYes != null) {
            String iso = latestYes.toString();
            lead.setLastConnectedAt(iso);
            lead.setLastContactDate(iso);
            lead.setEarliestUnansweredAt("");
        } else if (earliestNo != null) {
            // Explicit "No" call attempts exist with no "Yes" yet — track inactivity from earliest unanswered attempt
            lead.setLastConnectedAt("");
            lead.setEarliestUnansweredAt(earliestNo.toString());
        } else {
            // No Yes/No logs remain — fall back to creation date if lead was created as responded
            lead.setEarliestUnansweredAt("");
            LeadScoring scoring = lead.getLeadScoring();
            if (scoring != null && Boolean.TRUE.equals(scoring.getRespondedToContact())) {
                LocalDate created = lead.getCreatedDate() != null ? toLocalDate(lead.getCreatedDate()) : today;
                lead.setLastConnectedAt(created.toString());
            } else {
                lead.setLastConnectedAt("");
            }
        }

        recompute(lead, today);
    }

    /**
     * Authoritative 0–100 score & Hot/Warm/Cold grade calculation for a lead as of {@code today}.
     */
    public void recompute(LeadDocument lead, LocalDate today) {
        if (lead == null) return;
        LocalDate effectiveToday = today != null ? today : LocalDate.now();

        LeadScoring s = lead.getLeadScoring();
        if (s == null) {
            s = LeadScoring.defaultScoring();
            lead.setLeadScoring(s);
        }

        int positive = 0;
        if (Boolean.TRUE.equals(s.getRespondedToContact())) positive += PTS_RESPONDED_TO_CONTACT;
        if (Boolean.TRUE.equals(s.getInterestedInWebsite())) positive += PTS_INTERESTED_IN_WEBSITE;
        if (Boolean.TRUE.equals(s.getAskedForDemo())) positive += PTS_ASKED_FOR_DEMO;
        if (Boolean.TRUE.equals(s.getPricingSettled())) positive += PTS_PRICING_SETTLED;

        String timeline = CrmRules.normalizePurchaseTimeline(s.getPurchaseTimeline());
        s.setPurchaseTimeline(timeline);
        if ("immediate".equals(timeline)) {
            positive += PTS_PURCHASE_IMMEDIATE;
        } else if ("reconnect_1_2_days".equals(timeline)) {
            positive += PTS_PURCHASE_RECONNECT_1_2_DAYS;
        }

        String mood = CrmRules.normalizeClientMood(s.getClientMood());
        s.setClientMood(mood);
        if ("calm_good".equals(mood)) {
            positive += PTS_MOOD_CALM_GOOD;
        }

        int manualNegative = 0;
        if (Boolean.TRUE.equals(s.getBudgetTooLow())) manualNegative += PENALTY_BUDGET_TOO_LOW;
        if (Boolean.TRUE.equals(s.getNotInterested())) manualNegative += PENALTY_NOT_INTERESTED;
        if (Boolean.TRUE.equals(s.getSelectedCompetitor())) manualNegative += PENALTY_SELECTED_COMPETITOR;

        int daysSinceResponse = computeDaysSinceResponse(lead, effectiveToday);
        int inactivityPenalty = computeInactivityPenalty(lead.getStage(), daysSinceResponse);

        int rawScore = positive + manualNegative + inactivityPenalty;
        int clampedScore = Math.max(0, Math.min(100, rawScore));
        String grade = CrmRules.gradeForScore(clampedScore);

        lead.setDaysSinceResponse(daysSinceResponse);
        lead.setInactivityPenalty(inactivityPenalty);
        lead.setLeadScore(clampedScore);
        lead.setLeadGrade(grade);
        lead.setPriority(CrmRules.gradeToLegacyPriority(grade));
    }

    public int computeDaysSinceResponse(LeadDocument lead, LocalDate today) {
        LocalDate ref = resolveReferenceDate(lead, today);
        if (ref == null) return 0;
        long diff = ChronoUnit.DAYS.between(ref, today);
        return (int) Math.max(0L, diff);
    }

    public int computeInactivityPenalty(String stage, int daysSinceResponse) {
        // Freeze automatic no-response deductions once a deal is Won or Delivered
        if (CrmRules.hidesFollowUpDate(stage)) {
            return 0;
        }
        if (daysSinceResponse >= 30) {
            return PENALTY_NO_RESPONSE_30_DAYS;
        }
        if (daysSinceResponse >= 7) {
            return PENALTY_NO_RESPONSE_7_DAYS;
        }
        return 0;
    }

    private LocalDate resolveReferenceDate(LeadDocument lead, LocalDate today) {
        LocalDate lastConnected = parseDate(lead.getLastConnectedAt());
        if (lastConnected != null) {
            return lastConnected;
        }

        LocalDate earliestUnanswered = parseDate(lead.getEarliestUnansweredAt());
        LocalDate created = lead.getCreatedDate() != null ? toLocalDate(lead.getCreatedDate()) : null;
        if (earliestUnanswered != null) {
            if (created != null && created.isBefore(earliestUnanswered)) {
                return created;
            }
            return earliestUnanswered;
        }

        LocalDate legacyLastContact = parseDate(lead.getLastContactDate());
        if (legacyLastContact != null) {
            return legacyLastContact;
        }

        return created != null ? created : today;
    }

    public static LocalDate parseDate(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String trimmed = raw.trim();
        String datePart = trimmed.length() >= 10 ? trimmed.substring(0, 10) : trimmed;
        try {
            return LocalDate.parse(datePart);
        } catch (DateTimeParseException ex) {
            return null;
        }
    }

    private static LocalDate toLocalDate(Instant instant) {
        return instant.atZone(ZoneId.systemDefault()).toLocalDate();
    }

    private static boolean toBool(Object o) {
        if (o == null) return false;
        if (o instanceof Boolean b) return b;
        return Boolean.parseBoolean(String.valueOf(o).trim());
    }

    private static String toStr(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
