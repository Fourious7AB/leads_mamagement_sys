package com.example.lead_backend.repository;

import com.example.lead_backend.model.MeetingDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface MeetingRepository extends MongoRepository<MeetingDocument, String> {
    List<MeetingDocument> findAllByLeadId(String leadId);
    List<MeetingDocument> findAllByDateAndSlotKeyAndStatus(String date, String slotKey, String status);
    Optional<MeetingDocument> findFirstByDateAndSlotKeyAndStatus(String date, String slotKey, String status);
    void deleteAllByLeadId(String leadId);
}
