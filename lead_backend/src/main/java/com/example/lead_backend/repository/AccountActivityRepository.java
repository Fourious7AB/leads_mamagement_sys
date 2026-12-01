package com.example.lead_backend.repository;

import com.example.lead_backend.model.AccountActivityDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface AccountActivityRepository extends MongoRepository<AccountActivityDocument, String> {
}
