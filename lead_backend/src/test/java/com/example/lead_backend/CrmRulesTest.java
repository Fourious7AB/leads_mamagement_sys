package com.example.lead_backend;

import com.example.lead_backend.service.CrmRules;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class CrmRulesTest {

    @Test
    void sundayFollowUpRollsForwardToMondayPreservingTime() {
        // 2026-11-29 is a Sunday
        assertEquals("2026-11-30T14:30", CrmRules.rollOffSundayFollowUp("2026-11-29T14:30"));
        // 2026-11-28 is a Saturday (unchanged)
        assertEquals("2026-11-28T09:15", CrmRules.rollOffSundayFollowUp("2026-11-28T09:15"));
    }

    @Test
    void closedStagesHideFollowUpDate() {
        assertTrue(CrmRules.hidesFollowUpDate("won"));
        assertTrue(CrmRules.hidesFollowUpDate("completed"));
        assertFalse(CrmRules.hidesFollowUpDate("lost"));
        assertFalse(CrmRules.hidesFollowUpDate("follow_up"));
    }

    @Test
    void workingDayRejectsSundays() {
        assertFalse(CrmRules.isWorkingDay("2026-11-29")); // Sunday
        assertTrue(CrmRules.isWorkingDay("2026-11-30"));  // Monday
        assertTrue(CrmRules.isWorkingDay("2026-11-28"));  // Saturday
    }

    @Test
    void generatesAllTwelve45MinuteSlots() {
        assertEquals(12, CrmRules.SLOTS.size());
        assertTrue(CrmRules.SLOTS.containsKey("09:00-09:45"));
        assertTrue(CrmRules.SLOTS.containsKey("17:15-18:00"));
        assertFalse(CrmRules.SLOTS.containsKey("18:00-18:45"));
    }

    @Test
    void normalizesPhoneTailToLastTenDigits() {
        assertEquals("9876543210", CrmRules.phoneTail("+91 98765-43210"));
        assertEquals("9876543210", CrmRules.phoneTail("09876543210"));
    }
}
