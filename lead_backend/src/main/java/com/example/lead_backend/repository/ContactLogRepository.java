package com.example.lead_backend.repository;

import com.example.lead_backend.model.ContactLogDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ContactLogRepository extends MongoRepository<ContactLogDocument, String> {
    List<ContactLogDocument> findAllByLeadIdOrderByOccurredAtDesc(String leadId);
    void deleteAllByLeadId(String leadId);
}
