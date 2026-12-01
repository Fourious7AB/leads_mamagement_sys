package com.example.lead_backend.repository;

import com.example.lead_backend.model.LeadDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface LeadRepository extends MongoRepository<LeadDocument, String> {
    Optional<LeadDocument> findFirstByPhoneTail(String phoneTail);
    List<LeadDocument> findAllByAssignedRepId(String assignedRepId);
    List<LeadDocument> findAllByAssignedToIgnoreCase(String assignedTo);
}
