package com.example.lead_backend.service;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.MeetingDocument;
import com.example.lead_backend.repository.LeadRepository;
import com.example.lead_backend.repository.MeetingRepository;
import com.example.lead_backend.security.UserPrincipal;
import com.example.lead_backend.websocket.MeetingRealtimeHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class MeetingService {

    private final MeetingRepository meetingRepository;
    private final LeadRepository leadRepository;
    private final EntityQueryService entityQueryService;
    private final MeetingRealtimeHandler realtimeHandler;

    public List<MeetingDocument> list(String q, String sort, Integer limit, Integer skip, String fields) {
        return entityQueryService.find(MeetingDocument.class, q, sort, limit, skip, fields);
    }

    public long count(String q) {
        return entityQueryService.count(MeetingDocument.class, q);
    }

    public MeetingDocument getById(String id) {
        return meetingRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Meeting not found"));
    }

    public MeetingDocument create(Map<String, Object> body, UserPrincipal actor) {
        String leadId = str(body.get("lead_id"));
        if (leadId.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "lead_id is required");
        }
        LeadDocument lead = leadRepository.findById(leadId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_LEAD", "Referenced lead does not exist"));

        String date = str(body.get("date"));
        if (!CrmRules.isWorkingDay(date)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NON_WORKING_DAY", "Meetings can only be scheduled Monday through Saturday");
        }

        String slotKey = str(body.get("slot_key"));
        CrmRules.SlotInfo slot = CrmRules.SLOTS.get(slotKey);
        if (slot == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SLOT", "Invalid 45-minute meeting slot: " + slotKey);
        }

        String status = body.containsKey("status") ? str(body.get("status")) : "booked";
        if (!CrmRules.VALID_MEETING_STATUSES.contains(status)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_STATUS", "Invalid meeting status: " + status);
        }

        String rescheduledFromId = body.containsKey("rescheduled_from_id") ? str(body.get("rescheduled_from_id")) : null;
        if (rescheduledFromId != null && !rescheduledFromId.isEmpty() && !meetingRepository.existsById(rescheduledFromId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_RESCHEDULE_SOURCE", "Original meeting for reschedule not found");
        }

        if ("booked".equals(status)) {
            ensureSlotAvailable(date, slot.key(), null);
        }

        Instant now = Instant.now();
        MeetingDocument doc = MeetingDocument.builder()
                .leadId(lead.getId())
                .leadName(!str(body.get("lead_name")).isEmpty() ? str(body.get("lead_name")) : lead.getName())
                .company(body.containsKey("company") ? str(body.get("company")) : (lead.getCompany() != null ? lead.getCompany() : ""))
                .date(date)
                .slotKey(slot.key())
                .startTime(slot.start())
                .endTime(slot.end())
                .agenda(str(body.get("agenda")))
                .status(status)
                .remarks(str(body.get("remarks")))
                .bookedBy(!str(body.get("booked_by")).isEmpty()
                        ? str(body.get("booked_by"))
                        : (actor != null && actor.getFullName() != null ? actor.getFullName() : ""))
                .bookedByUserId(actor != null ? actor.getId() : null)
                .rescheduledFromId(rescheduledFromId != null && !rescheduledFromId.isEmpty() ? rescheduledFromId : null)
                .createdDate(now)
                .updatedDate(now)
                .build();

        MeetingDocument saved = meetingRepository.save(doc);
        realtimeHandler.broadcastMeetingEvent("create", saved.getId(), saved);
        return saved;
    }

    public MeetingDocument update(String id, Map<String, Object> patch) {
        MeetingDocument doc = getById(id);

        if (patch.containsKey("date")) doc.setDate(str(patch.get("date")));
        if (patch.containsKey("slot_key")) {
            String slotKey = str(patch.get("slot_key"));
            CrmRules.SlotInfo slot = CrmRules.SLOTS.get(slotKey);
            if (slot == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SLOT", "Invalid 45-minute meeting slot: " + slotKey);
            }
            doc.setSlotKey(slot.key());
            doc.setStartTime(slot.start());
            doc.setEndTime(slot.end());
        }
        if (patch.containsKey("start_time")) doc.setStartTime(str(patch.get("start_time")));
        if (patch.containsKey("end_time")) doc.setEndTime(str(patch.get("end_time")));
        if (patch.containsKey("agenda")) doc.setAgenda(str(patch.get("agenda")));
        if (patch.containsKey("status")) {
            String status = str(patch.get("status"));
            if (!CrmRules.VALID_MEETING_STATUSES.contains(status)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_STATUS", "Invalid meeting status: " + status);
            }
            doc.setStatus(status);
        }
        if (patch.containsKey("remarks")) doc.setRemarks(str(patch.get("remarks")));
        if (patch.containsKey("completed_at")) doc.setCompletedAt(str(patch.get("completed_at")));
        if (patch.containsKey("previous_date")) doc.setPreviousDate(str(patch.get("previous_date")));
        if (patch.containsKey("previous_slot_key")) doc.setPreviousSlotKey(str(patch.get("previous_slot_key")));

        if ("booked".equals(doc.getStatus())) {
            if (!CrmRules.isWorkingDay(doc.getDate())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "NON_WORKING_DAY", "Meetings can only be booked Monday through Saturday");
            }
            ensureSlotAvailable(doc.getDate(), doc.getSlotKey(), doc.getId());
        }

        doc.setUpdatedDate(Instant.now());
        MeetingDocument saved = meetingRepository.save(doc);
        realtimeHandler.broadcastMeetingEvent("update", saved.getId(), saved);
        return saved;
    }

    public Map<String, Object> delete(String id) {
        MeetingDocument doc = getById(id);
        meetingRepository.deleteById(doc.getId());
        realtimeHandler.broadcastMeetingEvent("delete", doc.getId(), null);
        return Map.of("deleted", true, "id", doc.getId());
    }

    private void ensureSlotAvailable(String date, String slotKey, String excludeMeetingId) {
        meetingRepository.findAllByDateAndSlotKeyAndStatus(date, slotKey, "booked").stream()
                .filter(m -> excludeMeetingId == null || !excludeMeetingId.equals(m.getId()))
                .findFirst()
                .ifPresent(clash -> {
                    throw new ApiException(HttpStatus.CONFLICT, "SLOT_ALREADY_BOOKED", "Slot already booked");
                });
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
