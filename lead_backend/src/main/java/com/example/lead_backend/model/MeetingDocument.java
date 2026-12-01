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
@Document(collection = "meetings")
public class MeetingDocument {

    @Id
    private String id;

    @JsonProperty("lead_id")
    @Field("lead_id")
    @Indexed
    private String leadId;

    @JsonProperty("lead_name")
    @Field("lead_name")
    private String leadName;

    private String company;

    @Indexed
    private String date;

    @JsonProperty("slot_key")
    @Field("slot_key")
    private String slotKey;

    @JsonProperty("start_time")
    @Field("start_time")
    private String startTime;

    @JsonProperty("end_time")
    @Field("end_time")
    private String endTime;

    @Builder.Default
    private String agenda = "";

    @Builder.Default
    private String status = "booked";

    @Builder.Default
    private String remarks = "";

    @JsonProperty("booked_by")
    @Field("booked_by")
    @Builder.Default
    private String bookedBy = "";

    @JsonIgnore
    @Field("booked_by_user_id")
    private String bookedByUserId;

    @JsonProperty("completed_at")
    @Field("completed_at")
    private String completedAt;

    @JsonProperty("rescheduled_from_id")
    @Field("rescheduled_from_id")
    private String rescheduledFromId;

    @JsonProperty("previous_date")
    @Field("previous_date")
    private String previousDate;

    @JsonProperty("previous_slot_key")
    @Field("previous_slot_key")
    private String previousSlotKey;

    @JsonProperty("created_date")
    @Field("created_date")
    private Instant createdDate;

    @JsonProperty("updated_date")
    @Field("updated_date")
    private Instant updatedDate;
}
