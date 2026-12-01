package com.example.lead_backend.service;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.ContactLogDocument;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.LeadRequirement;
import com.example.lead_backend.model.MeetingDocument;
import com.example.lead_backend.model.SalesRepDocument;
import com.example.lead_backend.repository.ContactLogRepository;
import com.example.lead_backend.repository.LeadRepository;
import com.example.lead_backend.repository.MeetingRepository;
import com.example.lead_backend.repository.SalesRepRepository;
import com.example.lead_backend.security.UserPrincipal;
import com.example.lead_backend.websocket.MeetingRealtimeHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class LeadService {

    private final LeadRepository leadRepository;
    private final SalesRepRepository salesRepRepository;
    private final ContactLogRepository contactLogRepository;
    private final MeetingRepository meetingRepository;
    private final EntityQueryService entityQueryService;
    private final MeetingRealtimeHandler meetingRealtimeHandler;
    private final LeadScoringService leadScoringService;

    public List<LeadDocument> list(String q, String sort, Integer limit, Integer skip, String fields) {
        List<LeadDocument> leads = entityQueryService.find(LeadDocument.class, q, sort, limit, skip, fields);
        if (fields == null || fields.isBlank()) {
            LocalDate today = LocalDate.now();
            leads.forEach(lead -> leadScoringService.recompute(lead, today));
        }
        return leads;
    }

    public long count(String q) {
        return entityQueryService.count(LeadDocument.class, q);
    }

    public LeadDocument getById(String id) {
        LeadDocument doc = leadRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Lead not found"));
        leadScoringService.recompute(doc, LocalDate.now());
        return doc;
    }

    public LeadDocument recalculateFromContactLogs(String leadId) {
        if (leadId == null || leadId.isBlank()) return null;
        return leadRepository.findById(leadId).map(lead -> {
            List<ContactLogDocument> logs = contactLogRepository.findAllByLeadIdOrderByOccurredAtDesc(leadId);
            leadScoringService.syncContactDatesFromLogs(lead, logs, LocalDate.now());
            lead.setUpdatedDate(Instant.now());
            LeadDocument saved = leadRepository.save(lead);
            meetingRealtimeHandler.broadcastEntityEvent("Lead", "update", saved.getId(), saved);
            return saved;
        }).orElse(null);
    }

    public LeadDocument create(Map<String, Object> body, UserPrincipal actor) {
        LeadDocument doc = new LeadDocument();
        Instant now = Instant.now();
        doc.setCreatedDate(now);
        doc.setUpdatedDate(now);
        if (actor != null) {
            doc.setCreatedByUserId(actor.getId());
        }

        applyPatch(doc, body, true);
        if (doc.getName() == null || doc.getName().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Lead contact name is required");
        }
        checkDuplicatePhone(doc.getPhoneTail(), null);
        LeadDocument saved = leadRepository.save(doc);
        meetingRealtimeHandler.broadcastEntityEvent("Lead", "create", saved.getId(), saved);
        return saved;
    }

    public LeadDocument update(String id, Map<String, Object> patch, UserPrincipal actor) {
        LeadDocument existing = getById(id);
        String prevName = existing.getName();
        String prevCompany = existing.getCompany();

        applyPatch(existing, patch, false);
        existing.setUpdatedDate(Instant.now());
        if (existing.getPhoneTail() != null && existing.getPhoneTail().length() >= 7) {
            checkDuplicatePhone(existing.getPhoneTail(), existing.getId());
        }

        LeadDocument saved = leadRepository.save(existing);

        // Keep denormalized Meeting lead_name / company in sync with Lead updates
        if (!Objects.equals(prevName, saved.getName()) || !Objects.equals(prevCompany, saved.getCompany())) {
            List<MeetingDocument> meetings = meetingRepository.findAllByLeadId(saved.getId());
            if (!meetings.isEmpty()) {
                for (MeetingDocument m : meetings) {
                    m.setLeadName(saved.getName());
                    m.setCompany(saved.getCompany() != null ? saved.getCompany() : "");
                    m.setUpdatedDate(Instant.now());
                }
                List<MeetingDocument> savedMeetings = meetingRepository.saveAll(meetings);
                savedMeetings.forEach(m -> meetingRealtimeHandler.broadcastMeetingEvent("update", m.getId(), m));
            }
        }
        meetingRealtimeHandler.broadcastEntityEvent("Lead", "update", saved.getId(), saved);
        return saved;
    }

    public Map<String, Object> delete(String id) {
        LeadDocument existing = getById(id);
        leadScoringService.recompute(existing, LocalDate.now());
        if (!"cold".equalsIgnoreCase(existing.getLeadGrade())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "ONLY_COLD_LEAD_DELETABLE",
                    "Only Cold leads (score 0–39) can be deleted"
            );
        }
        // Cascade delete ContactLogs & Meetings referencing this Lead
        contactLogRepository.deleteAllByLeadId(existing.getId());
        List<MeetingDocument> meetings = meetingRepository.findAllByLeadId(existing.getId());
        if (!meetings.isEmpty()) {
            meetingRepository.deleteAllByLeadId(existing.getId());
            meetings.forEach(m -> meetingRealtimeHandler.broadcastMeetingEvent("delete", m.getId(), null));
        }
        leadRepository.deleteById(existing.getId());
        meetingRealtimeHandler.broadcastEntityEvent("Lead", "delete", existing.getId(), null);
        return Map.of("deleted", true, "id", existing.getId());
    }

    public List<LeadDocument> bulkCreate(List<Map<String, Object>> batch, UserPrincipal actor) {
        if (batch == null || batch.isEmpty()) {
            return List.of();
        }
        Instant now = Instant.now();
        List<LeadDocument> docs = new ArrayList<>();
        for (Map<String, Object> row : batch) {
            LeadDocument doc = new LeadDocument();
            doc.setCreatedDate(now);
            doc.setUpdatedDate(now);
            if (actor != null) {
                doc.setCreatedByUserId(actor.getId());
            }
            applyPatch(doc, row, true);
            if (doc.getName() != null && !doc.getName().isBlank()) {
                docs.add(doc);
            }
        }
        List<LeadDocument> saved = leadRepository.saveAll(docs);
        saved.forEach(d -> meetingRealtimeHandler.broadcastEntityEvent("Lead", "create", d.getId(), d));
        return saved;
    }

    public List<LeadDocument> bulkUpdate(List<Map<String, Object>> batch, UserPrincipal actor) {
        if (batch == null || batch.isEmpty()) {
            return List.of();
        }
        List<LeadDocument> updated = new ArrayList<>();
        for (Map<String, Object> row : batch) {
            Object idObj = row.get("id");
            if (idObj == null) continue;
            String id = String.valueOf(idObj);
            leadRepository.findById(id).ifPresent(existing -> {
                applyPatch(existing, row, false);
                existing.setUpdatedDate(Instant.now());
                LeadDocument saved = leadRepository.save(existing);
                updated.add(saved);
                meetingRealtimeHandler.broadcastEntityEvent("Lead", "update", saved.getId(), saved);
            });
        }
        return updated;
    }

    private void applyPatch(LeadDocument doc, Map<String, Object> patch, boolean isCreate) {
        if (patch == null) return;

        if (patch.containsKey("name")) doc.setName(str(patch.get("name")));
        if (patch.containsKey("company")) doc.setCompany(str(patch.get("company")));
        if (patch.containsKey("email")) doc.setEmail(str(patch.get("email")));
        if (patch.containsKey("phone")) {
            String phone = str(patch.get("phone"));
            doc.setPhone(phone);
            doc.setPhoneTail(CrmRules.phoneTail(phone));
        }
        if (patch.containsKey("alt_phone")) doc.setAltPhone(str(patch.get("alt_phone")));
        if (patch.containsKey("stage")) doc.setStage(CrmRules.normalizeStage(str(patch.get("stage"))));
        if (patch.containsKey("value")) doc.setValue(num(patch.get("value")));
        if (patch.containsKey("assigned_to")) {
            String assigned = str(patch.get("assigned_to"));
            doc.setAssignedTo(assigned.isEmpty() ? "Unassigned" : assigned);
            resolveAssignedRep(doc);
        } else if (isCreate && (doc.getAssignedTo() == null || doc.getAssignedTo().isBlank())) {
            doc.setAssignedTo("Unassigned");
        }
        if (patch.containsKey("source")) {
            String src = str(patch.get("source"));
            doc.setSource(src.isEmpty() ? "Direct" : src);
        }
        if (patch.containsKey("lead_scoring")) {
            leadScoringService.applyScoringPatch(doc, patch.get("lead_scoring"), isCreate);
        } else if (isCreate) {
            leadScoringService.applyScoringPatch(doc, null, true);
        }
        if (patch.containsKey("next_follow_up")) {
            doc.setNextFollowUp(str(patch.get("next_follow_up")));
        }
        if (patch.containsKey("last_contact_date")) doc.setLastContactDate(str(patch.get("last_contact_date")));
        if (patch.containsKey("remarks")) doc.setRemarks(str(patch.get("remarks")));
        if (patch.containsKey("notes")) doc.setNotes(str(patch.get("notes")));
        if (patch.containsKey("requirements") && patch.get("requirements") instanceof List<?> reqList) {
            List<LeadRequirement> parsed = new ArrayList<>();
            for (Object item : reqList) {
                if (item instanceof Map<?, ?> m) {
                    String reqItem = m.get("item") != null ? String.valueOf(m.get("item")).trim() : "";
                    String reqNote = m.get("note") != null ? String.valueOf(m.get("note")).trim() : "";
                    if (!reqItem.isEmpty() || !reqNote.isEmpty()) {
                        parsed.add(new LeadRequirement(reqItem, reqNote));
                    }
                }
            }
            doc.setRequirements(parsed);
        }
        if (patch.containsKey("quotation_sent")) doc.setQuotationSent(bool(patch.get("quotation_sent")));
        if (patch.containsKey("quotation_date")) doc.setQuotationDate(str(patch.get("quotation_date")));
        if (patch.containsKey("quotation_amount")) doc.setQuotationAmount(num(patch.get("quotation_amount")));
        if (patch.containsKey("quotation_status")) doc.setQuotationStatus(str(patch.get("quotation_status")));
        if (patch.containsKey("quotation_details")) doc.setQuotationDetails(str(patch.get("quotation_details")));

        // Enforce CRM business rules on stage & follow-up date
        if (CrmRules.hidesFollowUpDate(doc.getStage())) {
            doc.setNextFollowUp("");
        } else {
            doc.setNextFollowUp(CrmRules.rollOffSundayFollowUp(doc.getNextFollowUp()));
        }

        // Initialize baseline response date on creation if lead responded to Call / WhatsApp
        LocalDate today = LocalDate.now();
        if (isCreate && doc.getLeadScoring() != null && Boolean.TRUE.equals(doc.getLeadScoring().getRespondedToContact())) {
            if (doc.getLastConnectedAt() == null || doc.getLastConnectedAt().isBlank()) {
                doc.setLastConnectedAt(today.toString());
            }
            if (doc.getLastContactDate() == null || doc.getLastContactDate().isBlank()) {
                doc.setLastContactDate(today.toString());
            }
        }

        // Recompute authoritative score, Hot/Warm/Cold grade, inactivity penalty, and derived priority
        leadScoringService.recompute(doc, today);
    }

    private void resolveAssignedRep(LeadDocument doc) {
        if (doc.getAssignedTo() == null || "Unassigned".equalsIgnoreCase(doc.getAssignedTo())) {
            doc.setAssignedRepId(null);
            return;
        }
        Optional<SalesRepDocument> rep = salesRepRepository.findByNameIgnoreCase(doc.getAssignedTo());
        doc.setAssignedRepId(rep.map(SalesRepDocument::getId).orElse(null));
    }

    private void checkDuplicatePhone(String phoneTail, String excludeId) {
        if (phoneTail == null || phoneTail.length() < 7) return;
        leadRepository.findFirstByPhoneTail(phoneTail).ifPresent(existing -> {
            if (excludeId == null || !excludeId.equals(existing.getId())) {
                throw new ApiException(
                        HttpStatus.CONFLICT,
                        "DUPLICATE_PHONE",
                        "This mobile number already belongs to " + existing.getName()
                );
            }
        });
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private static Double num(Object o) {
        if (o == null) return 0.0;
        if (o instanceof Number n) return n.doubleValue();
        try {
            return Double.parseDouble(String.valueOf(o).trim());
        } catch (NumberFormatException e) {
            return 0.0;
        }
    }

    private static Boolean bool(Object o) {
        if (o == null) return false;
        if (o instanceof Boolean b) return b;
        return Boolean.parseBoolean(String.valueOf(o));
    }
}
