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
@Document(collection = "sales_reps")
public class SalesRepDocument {

    @Id
    private String id;

    @Indexed(unique = true)
    private String name;

    @Builder.Default
    private String role = "Sales Rep";

    private String email;

    private String phone;

    @Builder.Default
    private Boolean active = true;

    @JsonIgnore
    @Field("user_id")
    private String userId;

    @JsonProperty("created_date")
    @Field("created_date")
    private Instant createdDate;

    @JsonProperty("updated_date")
    @Field("updated_date")
    private Instant updatedDate;
}
