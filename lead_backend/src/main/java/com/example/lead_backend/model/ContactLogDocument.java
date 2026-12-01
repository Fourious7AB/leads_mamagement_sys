package com.example.lead_backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "contact_logs")
@CompoundIndex(name = "idx_contact_lead_occurred", def = "{'lead_id': 1, 'occurred_at': -1}")
public class ContactLogDocument {

    @Id
    private String id;

    @JsonProperty("lead_id")
    @Field("lead_id")
    @Indexed
    private String leadId;

    private String type;

    private String summary;

    @JsonProperty("occurred_at")
    @Field("occurred_at")
    @Indexed
    private String occurredAt;

    @JsonProperty("contacted_customer")
    @Field("contacted_customer")
    private Boolean contactedCustomer;

    @JsonProperty("logged_by")
    @Field("logged_by")
    @Builder.Default
    private String loggedBy = "";

    @JsonIgnore
    @Field("logged_by_user_id")
    private String loggedByUserId;

    @JsonProperty("created_date")
    @Field("created_date")
    private Instant createdDate;

    @JsonProperty("updated_date")
    @Field("updated_date")
    private Instant updatedDate;
}
