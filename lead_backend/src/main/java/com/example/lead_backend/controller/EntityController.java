package com.example.lead_backend.controller;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.AccountActivityDocument;
import com.example.lead_backend.model.ContactLogDocument;
import com.example.lead_backend.model.LeadDocument;
import com.example.lead_backend.model.MeetingDocument;
import com.example.lead_backend.model.SalesRepDocument;
import com.example.lead_backend.security.UserPrincipal;
import com.example.lead_backend.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/apps/{appId}/entities/{entity}")
@RequiredArgsConstructor
public class EntityController {

    private final LeadService leadService;
    private final MeetingService meetingService;
    private final ContactLogService contactLogService;
    private final SalesRepService salesRepService;
    private final AccountActivityService accountActivityService;
    private final EntityQueryService entityQueryService;

    @GetMapping
    public List<?> list(
            @PathVariable String entity,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer skip,
            @RequestParam(required = false) String fields
    ) {
        return switch (entity) {
            case "Lead" -> leadService.list(q, sort, limit, skip, fields);
            case "Meeting" -> meetingService.list(q, sort, limit, skip, fields);
            case "ContactLog" -> contactLogService.list(q, sort, limit, skip, fields);
            case "SalesRep" -> salesRepService.list(q, sort, limit, skip, fields);
            case "AccountActivity" -> accountActivityService.list(q, sort, limit, skip, fields);
            default -> throw unknownEntity(entity);
        };
    }

    @GetMapping("/v2/list")
    public Map<String, Object> listV2(
            @PathVariable String entity,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) String cursor,
            @RequestParam(required = false) String fields
    ) {
        int skip = 0;
        if (cursor != null && !cursor.isBlank()) {
            try {
                skip = Integer.parseInt(cursor);
            } catch (NumberFormatException ignored) {
            }
        }
        int pageSize = limit != null && limit > 0 ? Math.min(limit, 1000) : 100;
        List<?> items = list(entity, q, sort, pageSize, skip, fields);
        boolean hasMore = items.size() >= pageSize;
        return Map.of(
                "items", items,
                "has_more", hasMore,
                "next_cursor", hasMore ? String.valueOf(skip + items.size()) : ""
        );
    }

    @GetMapping("/count")
    public Map<String, Long> count(
            @PathVariable String entity,
            @RequestParam(required = false) String q
    ) {
        long count = switch (entity) {
            case "Lead" -> leadService.count(q);
            case "Meeting" -> meetingService.count(q);
            case "ContactLog" -> contactLogService.count(q);
            case "SalesRep" -> salesRepService.count(q);
            case "AccountActivity" -> accountActivityService.count(q);
            default -> throw unknownEntity(entity);
        };
        return Map.of("count", count);
    }

    @GetMapping("/{id}")
    public Object getById(@PathVariable String entity, @PathVariable String id) {
        return switch (entity) {
            case "Lead" -> leadService.getById(id);
            case "Meeting" -> meetingService.getById(id);
            case "ContactLog" -> contactLogService.getById(id);
            case "SalesRep" -> salesRepService.getById(id);
            case "AccountActivity" -> accountActivityService.getById(id);
            default -> throw unknownEntity(entity);
        };
    }

    @PostMapping
    public Object create(
            @PathVariable String entity,
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return switch (entity) {
            case "Lead" -> leadService.create(body, principal);
            case "Meeting" -> meetingService.create(body, principal);
            case "ContactLog" -> contactLogService.create(body, principal);
            case "SalesRep" -> {
                requireAdmin(principal);
                yield salesRepService.create(body);
            }
            case "AccountActivity" -> accountActivityService.create(body, principal);
            default -> throw unknownEntity(entity);
        };
    }

    @PutMapping("/{id}")
    public Object update(
            @PathVariable String entity,
            @PathVariable String id,
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return switch (entity) {
            case "Lead" -> leadService.update(id, body, principal);
            case "Meeting" -> meetingService.update(id, body);
            case "ContactLog" -> contactLogService.update(id, body);
            case "SalesRep" -> {
                requireAdmin(principal);
                yield salesRepService.update(id, body);
            }
            default -> throw unknownEntity(entity);
        };
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(
            @PathVariable String entity,
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return switch (entity) {
            case "Lead" -> {
                requireAdmin(principal);
                yield leadService.delete(id);
            }
            case "Meeting" -> meetingService.delete(id);
            case "ContactLog" -> contactLogService.delete(id);
            case "SalesRep" -> {
                requireAdmin(principal);
                yield salesRepService.delete(id);
            }
            case "AccountActivity" -> {
                requireAdmin(principal);
                yield accountActivityService.delete(id);
            }
            default -> throw unknownEntity(entity);
        };
    }

    @PostMapping("/bulk")
    public List<?> bulkCreate(
            @PathVariable String entity,
            @RequestBody List<Map<String, Object>> batch,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        if ("Lead".equals(entity)) {
            return leadService.bulkCreate(batch, principal);
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_BULK", "Bulk create not supported for " + entity);
    }

    @PutMapping("/bulk")
    public List<?> bulkUpdate(
            @PathVariable String entity,
            @RequestBody List<Map<String, Object>> batch,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        if ("Lead".equals(entity)) {
            return leadService.bulkUpdate(batch, principal);
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_BULK", "Bulk update not supported for " + entity);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping
    public Map<String, Object> deleteMany(
            @PathVariable String entity,
            @RequestBody Map<String, Object> filter
    ) {
        Class<?> clazz = switch (entity) {
            case "Lead" -> LeadDocument.class;
            case "Meeting" -> MeetingDocument.class;
            case "ContactLog" -> ContactLogDocument.class;
            case "SalesRep" -> SalesRepDocument.class;
            case "AccountActivity" -> AccountActivityDocument.class;
            default -> throw unknownEntity(entity);
        };
        Map<String, Object> effectiveFilter = filter != null ? new LinkedHashMap<>(filter) : new LinkedHashMap<>();
        if ("Lead".equals(entity)) {
            effectiveFilter.put("lead_grade", "cold");
        }
        long count = entityQueryService.deleteMany(clazz, effectiveFilter);
        return Map.of("deleted", count);
    }

    private static void requireAdmin(UserPrincipal principal) {
        if (principal == null || !principal.isAdmin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Admin access required");
        }
    }

    private static ApiException unknownEntity(String entity) {
        return new ApiException(HttpStatus.NOT_FOUND, "UNKNOWN_ENTITY", "Unknown entity: " + entity);
    }
}
