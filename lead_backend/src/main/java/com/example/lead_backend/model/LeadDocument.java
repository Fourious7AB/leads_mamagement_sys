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
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "leads")
public class LeadDocument {

    @Id
    private String id;

    private String name;

    private String company;

    @Indexed
    private String email;

    private String phone;

    @JsonIgnore
    @Indexed
    @Field("phone_tail")
    private String phoneTail;

    @JsonProperty("alt_phone")
    @Field("alt_phone")
    private String altPhone;

    @Builder.Default
    private String stage = "new";

    @Builder.Default
    private Double value = 0.0;

    @JsonProperty("assigned_to")
    @Field("assigned_to")
    @Builder.Default
    private String assignedTo = "Unassigned";

    @JsonIgnore
    @Indexed
    @Field("assigned_rep_id")
    private String assignedRepId;

    @Builder.Default
    private String source = "Direct";

    @Builder.Default
    private String priority = "low";

    @JsonProperty("lead_scoring")
    @Field("lead_scoring")
    @Builder.Default
    private LeadScoring leadScoring = LeadScoring.defaultScoring();

    @JsonProperty("lead_score")
    @Field("lead_score")
    @Builder.Default
    private Integer leadScore = 10;

    @JsonProperty("lead_grade")
    @Field("lead_grade")
    @Indexed
    @Builder.Default
    private String leadGrade = "cold";

    @JsonProperty("inactivity_penalty")
    @Field("inactivity_penalty")
    @Builder.Default
    private Integer inactivityPenalty = 0;

    @JsonProperty("days_since_response")
    @Field("days_since_response")
    @Builder.Default
    private Integer daysSinceResponse = 0;

    @JsonProperty("last_connected_at")
    @Field("last_connected_at")
    @Builder.Default
    private String lastConnectedAt = "";

    @JsonProperty("earliest_unanswered_at")
    @Field("earliest_unanswered_at")
    @Builder.Default
    private String earliestUnansweredAt = "";

    @JsonProperty("next_follow_up")
    @Field("next_follow_up")
    @Builder.Default
    private String nextFollowUp = "";

    @JsonProperty("last_contact_date")
    @Field("last_contact_date")
    @Builder.Default
    private String lastContactDate = "";

    @Builder.Default
    private String remarks = "";

    @Builder.Default
    private String notes = "";

    @Builder.Default
    private List<LeadRequirement> requirements = new ArrayList<>();

    @JsonProperty("quotation_sent")
    @Field("quotation_sent")
    @Builder.Default
    private Boolean quotationSent = false;

    @JsonProperty("quotation_date")
    @Field("quotation_date")
    @Builder.Default
    private String quotationDate = "";

    @JsonProperty("quotation_amount")
    @Field("quotation_amount")
    @Builder.Default
    private Double quotationAmount = 0.0;

    @JsonProperty("quotation_status")
    @Field("quotation_status")
    @Builder.Default
    private String quotationStatus = "draft";

    @JsonProperty("quotation_details")
    @Field("quotation_details")
    @Builder.Default
    private String quotationDetails = "";

    @JsonIgnore
    @Field("created_by_user_id")
    private String createdByUserId;

    @JsonProperty("created_date")
    @Field("created_date")
    private Instant createdDate;

    @JsonProperty("updated_date")
    @Field("updated_date")
    @Indexed
    private Instant updatedDate;
}
