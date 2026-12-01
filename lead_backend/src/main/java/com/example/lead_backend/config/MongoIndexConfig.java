package com.example.lead_backend.config;

import com.example.lead_backend.model.MeetingDocument;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.PartialIndexFilter;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class MongoIndexConfig {

    private final MongoTemplate mongoTemplate;

    /**
     * Ensures the partial unique index on (date, slot_key) where status = 'booked'
     * prevents concurrent double-booking while letting completed/cancelled/rescheduled
     * meetings release their slots.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void ensureIndexes() {
        try {
            Index activeSlotUnique = new Index()
                    .on("date", Sort.Direction.ASC)
                    .on("slot_key", Sort.Direction.ASC)
                    .named("uniq_booked_meeting_slot")
                    .unique()
                    .partial(PartialIndexFilter.of(Criteria.where("status").is("booked")));
            mongoTemplate.indexOps(MeetingDocument.class).createIndex(activeSlotUnique);
            log.info("MongoDB partial unique index verified on meetings(date, slot_key) for status=booked");
        } catch (Exception ex) {
            log.warn("Could not ensure MongoDB indexes on startup: {}", ex.getMessage());
        }
    }
}
