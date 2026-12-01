package com.example.lead_backend.service;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.ContactLogDocument;
import com.example.lead_backend.repository.ContactLogRepository;
import com.example.lead_backend.repository.LeadRepository;
import com.example.lead_backend.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ContactLogService {

    private final ContactLogRepository contactLogRepository;
    private final LeadRepository leadRepository;
    private final EntityQueryService entityQueryService;
    private final LeadService leadService;

    public List<ContactLogDocument> list(String q, String sort, Integer limit, Integer skip, String fields) {
        return entityQueryService.find(ContactLogDocument.class, q, sort, limit, skip, fields);
    }

    public long count(String q) {
        return entityQueryService.count(ContactLogDocument.class, q);
    }

    public ContactLogDocument getById(String id) {
        return contactLogRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Contact log not found"));
    }

    public ContactLogDocument create(Map<String, Object> body, UserPrincipal actor) {
        String leadId = str(body.get("lead_id"));
        if (leadId.isEmpty() || !leadRepository.existsById(leadId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_LEAD", "Referenced lead does not exist");
        }
        String type = str(body.get("type")).toLowerCase();
        if (type.isEmpty() || !CrmRules.VALID_CONTACT_TYPES.contains(type)) {
            type = "note";
        }
        String summary = str(body.get("summary"));
        if (summary.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Activity summary is required");
        }
        String occurredAt = str(body.get("occurred_at"));
        if (occurredAt.isEmpty()) {
            occurredAt = LocalDate.now().toString();
        }
        String loggedBy = str(body.get("logged_by"));
        if (loggedBy.isEmpty() && actor != null && actor.getFullName() != null && !actor.getFullName().isBlank()) {
            loggedBy = actor.getFullName();
        }

        Boolean contactedCustomer = nullableBool(body.get("contacted_customer"));

        Instant now = Instant.now();
        ContactLogDocument doc = ContactLogDocument.builder()
                .leadId(leadId)
                .type(type)
                .summary(summary)
                .occurredAt(occurredAt)
                .contactedCustomer(contactedCustomer)
                .loggedBy(loggedBy)
                .loggedByUserId(actor != null ? actor.getId() : null)
                .createdDate(now)
                .updatedDate(now)
                .build();
        ContactLogDocument saved = contactLogRepository.save(doc);
        leadService.recalculateFromContactLogs(leadId);
        return saved;
    }

    public ContactLogDocument update(String id, Map<String, Object> patch) {
        ContactLogDocument doc = getById(id);
        if (patch.containsKey("type")) {
            String type = str(patch.get("type")).toLowerCase();
            if (CrmRules.VALID_CONTACT_TYPES.contains(type)) doc.setType(type);
        }
        if (patch.containsKey("summary")) doc.setSummary(str(patch.get("summary")));
        if (patch.containsKey("occurred_at")) doc.setOccurredAt(str(patch.get("occurred_at")));
        if (patch.containsKey("contacted_customer")) {
            doc.setContactedCustomer(nullableBool(patch.get("contacted_customer")));
        }
        if (patch.containsKey("logged_by")) doc.setLoggedBy(str(patch.get("logged_by")));
        doc.setUpdatedDate(Instant.now());
        ContactLogDocument saved = contactLogRepository.save(doc);
        leadService.recalculateFromContactLogs(saved.getLeadId());
        return saved;
    }

    public Map<String, Object> delete(String id) {
        ContactLogDocument doc = getById(id);
        contactLogRepository.deleteById(doc.getId());
        leadService.recalculateFromContactLogs(doc.getLeadId());
        return Map.of("deleted", true, "id", doc.getId());
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private static Boolean nullableBool(Object o) {
        if (o == null) return null;
        if (o instanceof Boolean b) return b;
        String s = String.valueOf(o).trim().toLowerCase();
        if (s.isEmpty() || "null".equals(s)) return null;
        if ("true".equals(s) || "yes".equals(s) || "1".equals(s)) return true;
        if ("false".equals(s) || "no".equals(s) || "0".equals(s)) return false;
        return null;
    }
}
