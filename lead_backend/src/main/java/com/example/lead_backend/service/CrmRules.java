package com.example.lead_backend.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

public final class CrmRules {

    private static final DateTimeFormatter FOLLOW_UP_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm");

    public static final Set<String> VALID_STAGES = Set.of(
            "new", "contacted", "follow_up", "quotation_sent", "negotiation", "won", "completed", "lost"
    );

    public static final Set<String> HIDE_FOLLOW_UP_STAGES = Set.of("won", "completed");

    public static final Set<String> VALID_PRIORITIES = Set.of("low", "medium", "high");

    public static final Set<String> VALID_GRADES = Set.of("hot", "warm", "cold");

    public static final Set<String> VALID_PURCHASE_TIMELINES = Set.of(
            "none", "reconnect_1_2_days", "immediate"
    );

    public static final Set<String> VALID_CLIENT_MOODS = Set.of(
            "calm_good", "interested_unsatisfied"
    );

    public static final Set<String> VALID_CONTACT_TYPES = Set.of(
            "call", "email", "meeting", "sms", "whatsapp", "follow_up", "note"
    );

    public static final Set<String> OUTREACH_CONTACT_TYPES = Set.of(
            "call", "email", "meeting", "sms", "whatsapp", "follow_up"
    );

    public static final Set<String> VALID_MEETING_STATUSES = Set.of(
            "booked", "completed", "cancelled", "rescheduled", "missed"
    );

    public record SlotInfo(String key, String start, String end) {}

    public static final Map<String, SlotInfo> SLOTS = new LinkedHashMap<>();

    static {
        for (int startMin = 9 * 60; startMin + 45 <= 18 * 60; startMin += 45) {
            int endMin = startMin + 45;
            String start = String.format("%02d:%02d", startMin / 60, startMin % 60);
            String end = String.format("%02d:%02d", endMin / 60, endMin % 60);
            String key = start + "-" + end;
            SLOTS.put(key, new SlotInfo(key, start, end));
        }
    }

    private CrmRules() {}

    public static boolean hidesFollowUpDate(String stage) {
        return stage != null && HIDE_FOLLOW_UP_STAGES.contains(stage);
    }

    public static String rollOffSundayFollowUp(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }
        String trimmed = value.trim();
        try {
            LocalDateTime dt;
            if (trimmed.length() == 10) {
                dt = LocalDate.parse(trimmed).atTime(10, 0);
            } else {
                String normalized = trimmed.length() > 16 ? trimmed.substring(0, 16) : trimmed;
                dt = LocalDateTime.parse(normalized, FOLLOW_UP_FORMAT);
            }
            if (dt.getDayOfWeek() == DayOfWeek.SUNDAY) {
                dt = dt.plusDays(1);
            }
            return dt.format(FOLLOW_UP_FORMAT);
        } catch (DateTimeParseException ex) {
            return trimmed;
        }
    }

    public static boolean isWorkingDay(String dateKey) {
        if (dateKey == null || dateKey.isBlank()) {
            return false;
        }
        try {
            LocalDate date = LocalDate.parse(dateKey.trim());
            return date.getDayOfWeek() != DayOfWeek.SUNDAY;
        } catch (DateTimeParseException ex) {
            return false;
        }
    }

    public static String normalizePhoneDigits(String phone) {
        if (phone == null) return "";
        return phone.replaceAll("\\D", "");
    }

    public static String phoneTail(String phone) {
        String digits = normalizePhoneDigits(phone);
        if (digits.length() <= 10) return digits;
        return digits.substring(digits.length() - 10);
    }

    public static String normalizeStage(String raw) {
        if (raw == null || raw.isBlank()) return "new";
        String s = raw.trim().toLowerCase();
        return VALID_STAGES.contains(s) ? s : "new";
    }

    public static String normalizePriority(String raw) {
        if (raw == null || raw.isBlank()) return "medium";
        String p = raw.trim().toLowerCase();
        return VALID_PRIORITIES.contains(p) ? p : "medium";
    }

    public static String normalizePurchaseTimeline(String raw) {
        if (raw == null || raw.isBlank()) return "none";
        String v = raw.trim().toLowerCase();
        return VALID_PURCHASE_TIMELINES.contains(v) ? v : "none";
    }

    public static String normalizeClientMood(String raw) {
        if (raw == null || raw.isBlank()) return "interested_unsatisfied";
        String v = raw.trim().toLowerCase();
        return VALID_CLIENT_MOODS.contains(v) ? v : "interested_unsatisfied";
    }

    public static String gradeForScore(int score) {
        if (score >= 70) return "hot";
        if (score >= 40) return "warm";
        return "cold";
    }

    public static String gradeToLegacyPriority(String grade) {
        if ("hot".equalsIgnoreCase(grade)) return "high";
        if ("warm".equalsIgnoreCase(grade)) return "medium";
        return "low";
    }
}
