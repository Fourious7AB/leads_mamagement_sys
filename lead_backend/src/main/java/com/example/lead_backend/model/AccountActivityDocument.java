package com.example.lead_backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "account_activities")
public class AccountActivityDocument {

    @Id
    private String id;

    private String action;

    private String actor;

    @JsonProperty("actor_role")
    @Field("actor_role")
    private String actorRole;

    private String target;

    private String detail;

    @JsonIgnore
    @Field("actor_user_id")
    private String actorUserId;

    @JsonIgnore
    @Field("target_user_id")
    private String targetUserId;

    @JsonProperty("created_date")
    @Field("created_date")
    @Indexed
    private Instant createdDate;
}
