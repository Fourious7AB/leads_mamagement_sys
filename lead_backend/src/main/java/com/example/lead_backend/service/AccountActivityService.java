package com.example.lead_backend.service;

import com.example.lead_backend.exception.ApiException;
import com.example.lead_backend.model.AccountActivityDocument;
import com.example.lead_backend.model.UserDocument;
import com.example.lead_backend.repository.AccountActivityRepository;
import com.example.lead_backend.repository.UserRepository;
import com.example.lead_backend.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AccountActivityService {

    private final AccountActivityRepository repository;
    private final UserRepository userRepository;
    private final EntityQueryService entityQueryService;

    public List<AccountActivityDocument> list(String q, String sort, Integer limit, Integer skip, String fields) {
        return entityQueryService.find(AccountActivityDocument.class, q, sort, limit, skip, fields);
    }

    public long count(String q) {
        return entityQueryService.count(AccountActivityDocument.class, q);
    }

    public AccountActivityDocument getById(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Account activity not found"));
    }

    public AccountActivityDocument create(Map<String, Object> body, UserPrincipal principal) {
        String actor = str(body.get("actor"));
        if (actor.isEmpty() && principal != null) {
            actor = principal.getEmail();
        }
        String actorRole = str(body.get("actor_role"));
        if (actorRole.isEmpty() && principal != null) {
            actorRole = principal.getRole();
        }
        String target = str(body.get("target"));

        String actorUserId = !actor.isEmpty()
                ? userRepository.findByEmailIgnoreCase(actor).map(UserDocument::getId).orElse(null)
                : (principal != null ? principal.getId() : null);
        String targetUserId = !target.isEmpty()
                ? userRepository.findByEmailIgnoreCase(target).map(UserDocument::getId).orElse(null)
                : null;

        AccountActivityDocument doc = AccountActivityDocument.builder()
                .action(str(body.get("action")))
                .actor(actor)
                .actorRole(actorRole)
                .target(target)
                .detail(str(body.get("detail")))
                .actorUserId(actorUserId)
                .targetUserId(targetUserId)
                .createdDate(Instant.now())
                .build();
        return repository.save(doc);
    }

    public Map<String, Object> delete(String id) {
        AccountActivityDocument doc = getById(id);
        repository.deleteById(doc.getId());
        return Map.of("deleted", true, "id", doc.getId());
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
