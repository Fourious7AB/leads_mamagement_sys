package com.example.lead_backend.service;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.SalesRepDocument;
import com.example.lead_backend.model.UserDocument;
import com.example.lead_backend.repository.LeadRepository;
import com.example.lead_backend.repository.SalesRepRepository;
import com.example.lead_backend.repository.UserRepository;
import com.example.lead_backend.websocket.MeetingRealtimeHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SalesRepService {

    private final SalesRepRepository salesRepRepository;
    private final LeadRepository leadRepository;
    private final UserRepository userRepository;
    private final EntityQueryService entityQueryService;
    private final MeetingRealtimeHandler realtimeHandler;

    public List<SalesRepDocument> list(String q, String sort, Integer limit, Integer skip, String fields) {
        return entityQueryService.find(SalesRepDocument.class, q, sort, limit, skip, fields);
    }

    public long count(String q) {
        return entityQueryService.count(SalesRepDocument.class, q);
    }

    public SalesRepDocument getById(String id) {
        return salesRepRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Sales rep not found"));
    }

    public SalesRepDocument create(Map<String, Object> body) {
        String name = str(body.get("name"));
        if (name.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Salesperson name is required");
        }
        if (salesRepRepository.existsByNameIgnoreCase(name)) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_REP", "Salesperson '" + name + "' already exists");
        }
        String email = str(body.get("email")).toLowerCase();
        String userId = null;
        if (!email.isEmpty()) {
            userId = userRepository.findByEmailIgnoreCase(email).map(UserDocument::getId).orElse(null);
        }

        Instant now = Instant.now();
        SalesRepDocument doc = SalesRepDocument.builder()
                .name(name)
                .role(!str(body.get("role")).isEmpty() ? str(body.get("role")) : "Sales Rep")
                .email(email)
                .phone(str(body.get("phone")))
                .active(body.containsKey("active") ? bool(body.get("active")) : true)
                .userId(userId)
                .createdDate(now)
                .updatedDate(now)
                .build();

        SalesRepDocument saved = salesRepRepository.save(doc);

        // Link any existing leads assigned to this rep's name
        List<LeadDocument> matchingLeads = leadRepository.findAllByAssignedToIgnoreCase(saved.getName());
        if (!matchingLeads.isEmpty()) {
            matchingLeads.forEach(l -> {
                l.setAssignedTo(saved.getName());
                l.setAssignedRepId(saved.getId());
            });
            List<LeadDocument> savedLeads = leadRepository.saveAll(matchingLeads);
            savedLeads.forEach(l -> realtimeHandler.broadcastEntityEvent("Lead", "update", l.getId(), l));
        }
        realtimeHandler.broadcastEntityEvent("SalesRep", "create", saved.getId(), saved);
        return saved;
    }

    public SalesRepDocument update(String id, Map<String, Object> patch) {
        SalesRepDocument doc = getById(id);
        String oldName = doc.getName();

        if (patch.containsKey("name")) {
            String newName = str(patch.get("name"));
            if (newName.isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Salesperson name is required");
            }
            Optional<SalesRepDocument> clash = salesRepRepository.findByNameIgnoreCase(newName);
            if (clash.isPresent() && !clash.get().getId().equals(id)) {
                throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_REP", "Salesperson '" + newName + "' already exists");
            }
            doc.setName(newName);
        }
        if (patch.containsKey("role")) doc.setRole(str(patch.get("role")));
        if (patch.containsKey("email")) {
            String email = str(patch.get("email")).toLowerCase();
            doc.setEmail(email);
            doc.setUserId(!email.isEmpty()
                    ? userRepository.findByEmailIgnoreCase(email).map(UserDocument::getId).orElse(null)
                    : null);
        }
        if (patch.containsKey("phone")) doc.setPhone(str(patch.get("phone")));
        if (patch.containsKey("active")) doc.setActive(bool(patch.get("active")));

        doc.setUpdatedDate(Instant.now());
        SalesRepDocument saved = salesRepRepository.save(doc);

        // Cascade rename to assigned Leads
        if (!oldName.equals(saved.getName())) {
            List<LeadDocument> leadsById = leadRepository.findAllByAssignedRepId(saved.getId());
            List<LeadDocument> leadsByName = leadRepository.findAllByAssignedToIgnoreCase(oldName);
            java.util.LinkedHashMap<String, LeadDocument> toUpdate = new java.util.LinkedHashMap<>();
            leadsById.forEach(l -> toUpdate.put(l.getId(), l));
            leadsByName.forEach(l -> toUpdate.put(l.getId(), l));
            if (!toUpdate.isEmpty()) {
                toUpdate.values().forEach(l -> {
                    l.setAssignedTo(saved.getName());
                    l.setAssignedRepId(saved.getId());
                });
                List<LeadDocument> savedLeads = leadRepository.saveAll(toUpdate.values());
                savedLeads.forEach(l -> realtimeHandler.broadcastEntityEvent("Lead", "update", l.getId(), l));
            }
        }
        realtimeHandler.broadcastEntityEvent("SalesRep", "update", saved.getId(), saved);
        return saved;
    }

    public Map<String, Object> delete(String id) {
        SalesRepDocument doc = getById(id);
        List<LeadDocument> assignedLeads = leadRepository.findAllByAssignedRepId(doc.getId());
        if (!assignedLeads.isEmpty()) {
            assignedLeads.forEach(l -> {
                l.setAssignedRepId(null);
                l.setAssignedTo("Unassigned");
            });
            List<LeadDocument> savedLeads = leadRepository.saveAll(assignedLeads);
            savedLeads.forEach(l -> realtimeHandler.broadcastEntityEvent("Lead", "update", l.getId(), l));
        }
        salesRepRepository.deleteById(doc.getId());
        realtimeHandler.broadcastEntityEvent("SalesRep", "delete", doc.getId(), null);
        return Map.of("deleted", true, "id", doc.getId());
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private static boolean bool(Object o) {
        if (o instanceof Boolean b) return b;
        return Boolean.parseBoolean(String.valueOf(o));
    }
}
