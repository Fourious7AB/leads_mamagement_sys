package com.example.lead_backend.repository;

import com.example.lead_backend.model.SalesRepDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface SalesRepRepository extends MongoRepository<SalesRepDocument, String> {
    Optional<SalesRepDocument> findByNameIgnoreCase(String name);
    Optional<SalesRepDocument> findByEmailIgnoreCase(String email);
    boolean existsByNameIgnoreCase(String name);
}
