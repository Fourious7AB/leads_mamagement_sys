package com.example.lead_backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.mongodb.core.mapping.Field;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeadScoring {

    @JsonProperty("responded_to_contact")
    @Field("responded_to_contact")
    @Builder.Default
    private Boolean respondedToContact = true;

    @JsonProperty("interested_in_website")
    @Field("interested_in_website")
    @Builder.Default
    private Boolean interestedInWebsite = false;

    @JsonProperty("asked_for_demo")
    @Field("asked_for_demo")
    @Builder.Default
    private Boolean askedForDemo = false;

    @JsonProperty("pricing_settled")
    @Field("pricing_settled")
    @Builder.Default
    private Boolean pricingSettled = false;

    @JsonProperty("purchase_timeline")
    @Field("purchase_timeline")
    @Builder.Default
    private String purchaseTimeline = "none";

    @JsonProperty("client_mood")
    @Field("client_mood")
    @Builder.Default
    private String clientMood = "interested_unsatisfied";

    @JsonProperty("budget_too_low")
    @Field("budget_too_low")
    @Builder.Default
    private Boolean budgetTooLow = false;

    @JsonProperty("not_interested")
    @Field("not_interested")
    @Builder.Default
    private Boolean notInterested = false;

    @JsonProperty("selected_competitor")
    @Field("selected_competitor")
    @Builder.Default
    private Boolean selectedCompetitor = false;

    public static LeadScoring defaultScoring() {
        return LeadScoring.builder().build();
    }
}
