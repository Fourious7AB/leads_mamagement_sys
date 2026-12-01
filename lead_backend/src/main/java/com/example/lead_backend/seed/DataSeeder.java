package com.example.lead_backend.seed;

import com.example.lead_backend.model.*;
import com.example.lead_backend.repository.*;
import com.example.lead_backend.service.CrmRules;
import com.example.lead_backend.service.LeadScoringService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataSeeder implements ApplicationRunner {

    private static final DateTimeFormatter FOLLOW_UP_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm");

    private final UserRepository userRepository;
    private final SalesRepRepository salesRepRepository;
    private final LeadRepository leadRepository;
    private final ContactLogRepository contactLogRepository;
    private final MeetingRepository meetingRepository;
    private final AccountActivityRepository accountActivityRepository;
    private final PasswordEncoder passwordEncoder;
    private final LeadScoringService leadScoringService;

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0 || leadRepository.count() > 0) {
            log.info("Database already populated — skipping sample seed data");
            return;
        }

        Instant now = Instant.now();
        log.info("Seeding Vais CRM sample users, sales reps, leads, contact logs, meetings, and audit activities...");

        // 1. Users
        UserDocument admin = userRepository.save(UserDocument.builder()
                .email("admin@vaiscrm.com")
                .passwordHash(passwordEncoder.encode("Admin@123"))
                .fullName("Vais Admin")
                .role("admin")
                .emailVerified(true)
                .createdDate(now)
                .updatedDate(now)
                .build());

        UserDocument priyaUser = userRepository.save(UserDocument.builder()
                .email("priya@vaiscrm.com")
                .passwordHash(passwordEncoder.encode("Staff@123"))
                .fullName("Priya Nair")
                .role("user")
                .emailVerified(true)
                .createdDate(now)
                .updatedDate(now)
                .build());

        UserDocument avaUser = userRepository.save(UserDocument.builder()
                .email("ava@vaiscrm.com")
                .passwordHash(passwordEncoder.encode("Staff@123"))
                .fullName("Ava Mitchell")
                .role("user")
                .emailVerified(true)
                .createdDate(now)
                .updatedDate(now)
                .build());

        UserDocument jordanUser = userRepository.save(UserDocument.builder()
                .email("jordan@vaiscrm.com")
                .passwordHash(passwordEncoder.encode("Staff@123"))
                .fullName("Jordan Reyes")
                .role("user")
                .emailVerified(true)
                .createdDate(now)
                .updatedDate(now)
                .build());

        // 2. Sales Reps (linked to Users where present)
        SalesRepDocument avaRep = salesRepRepository.save(SalesRepDocument.builder()
                .name("Ava Mitchell").role("Senior Sales Executive").email("ava@vaiscrm.com")
                .phone("+91 98200 11001").active(true).userId(avaUser.getId())
                .createdDate(now).updatedDate(now).build());
        SalesRepDocument jordanRep = salesRepRepository.save(SalesRepDocument.builder()
                .name("Jordan Reyes").role("Account Manager").email("jordan@vaiscrm.com")
                .phone("+91 98200 11002").active(true).userId(jordanUser.getId())
                .createdDate(now).updatedDate(now).build());
        SalesRepDocument priyaRep = salesRepRepository.save(SalesRepDocument.builder()
                .name("Priya Nair").role("Enterprise Sales Lead").email("priya@vaiscrm.com")
                .phone("+91 98200 11003").active(true).userId(priyaUser.getId())
                .createdDate(now).updatedDate(now).build());
        SalesRepDocument marcusRep = salesRepRepository.save(SalesRepDocument.builder()
                .name("Marcus Cole").role("Inside Sales Rep").email("marcus@vaiscrm.com")
                .phone("+91 98200 11004").active(true)
                .createdDate(now).updatedDate(now).build());
        SalesRepDocument sofiaRep = salesRepRepository.save(SalesRepDocument.builder()
                .name("Sofia Almeida").role("Solutions Consultant").email("sofia@vaiscrm.com")
                .phone("+91 98200 11005").active(true)
                .createdDate(now).updatedDate(now).build());

        avaUser.setSalesRepId(avaRep.getId());
        jordanUser.setSalesRepId(jordanRep.getId());
        priyaUser.setSalesRepId(priyaRep.getId());
        userRepository.saveAll(List.of(avaUser, jordanUser, priyaUser));

        LocalDate today = LocalDate.now();
        String todayStr = today.toString();
        String yesterdayStr = today.minusDays(1).toString();
        String workingToday = nextWorkingDate(today).toString();
        String workingNext = nextWorkingDate(today.plusDays(2)).toString();
        String pastWorkingDay = previousWorkingDate(today.minusDays(2)).toString();

        String overdueFollowUp = CrmRules.rollOffSundayFollowUp(LocalDateTime.now().minusDays(2).withHour(11).withMinute(0).format(FOLLOW_UP_FMT));
        String todayFollowUp = CrmRules.rollOffSundayFollowUp(LocalDateTime.now().withHour(16).withMinute(30).format(FOLLOW_UP_FMT));
        String upcomingFollowUp = CrmRules.rollOffSundayFollowUp(LocalDateTime.now().plusDays(2).withHour(10).withMinute(30).format(FOLLOW_UP_FMT));
        String laterFollowUp = CrmRules.rollOffSundayFollowUp(LocalDateTime.now().plusDays(10).withHour(14).withMinute(0).format(FOLLOW_UP_FMT));

        // 3. Leads across all 8 pipeline stages (with qualification scoring)
        LeadDocument lead1 = saveLead(admin.getId(), now, today, "Aarav Sharma", "Apex InfraTech Pvt Ltd",
                "aarav@apexinfratech.in", "+91 98201 44551", "follow_up", 450000.0,
                priyaRep, "Website", overdueFollowUp, yesterdayStr,
                "Requested revised SLA & deployment timeline",
                "Interested in 50-seat enterprise plan.",
                List.of(new LeadRequirement("CRM Enterprise License", "50 users"), new LeadRequirement("WhatsApp Integration", "Automated alerts")),
                false, "", 0.0, "draft", "",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(true)
                        .pricingSettled(true).purchaseTimeline("reconnect_1_2_days").clientMood("calm_good").build());

        LeadDocument lead2 = saveLead(admin.getId(), now, today, "Meera Krishnan", "Kaveri Textiles",
                "meera@kaveritextiles.com", "+91 98450 22334", "quotation_sent", 320000.0,
                avaRep, "Referral", todayFollowUp, todayStr,
                "Quotation v2 sent; awaiting CFO sign-off",
                "Multi-branch inventory + sales tracking.",
                List.of(new LeadRequirement("Multi-Branch Dashboard", "4 factories")),
                true, yesterdayStr, 320000.0, "sent", "Annual plan + onboarding workshop",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(true)
                        .pricingSettled(true).purchaseTimeline("immediate").clientMood("calm_good").build());

        LeadDocument lead3 = saveLead(admin.getId(), now, today, "Rohan Deshmukh", "Sahyadri Logistics",
                "rohan@sahyadrilogistics.in", "+91 97654 88990", "negotiation", 875000.0,
                jordanRep, "LinkedIn", upcomingFollowUp, yesterdayStr,
                "Negotiating 12% volume discount on 3-year contract",
                "Decision maker meeting scheduled.",
                List.of(new LeadRequirement("Fleet Lead Sync", "API webhook"), new LeadRequirement("Custom Reports", "Weekly PDF export")),
                true, today.minusDays(4).toString(), 875000.0, "viewed", "3-year enterprise agreement",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(true)
                        .pricingSettled(false).purchaseTimeline("immediate").clientMood("calm_good").build());

        LeadDocument lead4 = saveLead(admin.getId(), now, today, "Ananya Chatterjee", "Bengal Foods Co.",
                "ananya@bengalfoods.co.in", "+91 98300 55667", "new", 145000.0,
                priyaRep, "Direct", todayFollowUp, todayStr,
                "Inbound inquiry from website demo form",
                "Needs distributor lead follow-up reminders.",
                List.of(new LeadRequirement("Distributor Portal", "East India region")),
                false, "", 0.0, "draft", "",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(true)
                        .pricingSettled(false).purchaseTimeline("none").clientMood("interested_unsatisfied").build());

        LeadDocument lead5 = saveLead(admin.getId(), now, today, "Vikramaditya Rao", "Deccan Solar Energy",
                "vikram@deccansolar.com", "+91 99123 77881", "contacted", 620000.0,
                marcusRep, "Event", upcomingFollowUp, yesterdayStr,
                "Initial discovery call completed; sharing product deck",
                "Met at Hyderabad Renewables Expo.",
                List.of(new LeadRequirement("Solar Site Survey Tracking", "Mobile friendly")),
                false, "", 0.0, "draft", "",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(false)
                        .pricingSettled(false).purchaseTimeline("reconnect_1_2_days").clientMood("calm_good").build());

        LeadDocument lead6 = saveLead(admin.getId(), now, today, "Neha Kapoor", "Vanguard Interiors",
                "neha@vanguardinteriors.in", "+91 98111 33445", "won", 540000.0,
                avaRep, "Referral", "", today.minusDays(3).toString(),
                "Signed contract & advance payment received",
                "Handover to implementation team.",
                List.of(new LeadRequirement("Showroom Lead Pipeline", "Mumbai & Pune")),
                true, today.minusDays(7).toString(), 540000.0, "accepted", "25 seats + migration",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(true)
                        .pricingSettled(true).purchaseTimeline("immediate").clientMood("calm_good").build());

        LeadDocument lead7 = saveLead(admin.getId(), now, today, "Siddharth Menon", "Malabar Marine Exports",
                "siddharth@malabarmarine.com", "+91 94470 66778", "completed", 410000.0,
                sofiaRep, "Cold Outreach", "", today.minusDays(10).toString(),
                "Project delivered and training completed",
                "Live in production.",
                List.of(new LeadRequirement("Export Inquiry CRM", "15 seats")),
                true, today.minusDays(20).toString(), 410000.0, "accepted", "Delivered on schedule",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(true)
                        .pricingSettled(true).purchaseTimeline("immediate").clientMood("calm_good").build());

        LeadDocument lead8 = saveLead(admin.getId(), now, today, "Karan Malhotra", "NorthStar Retail",
                "karan@northstarretail.in", "+91 98712 90123", "lost", 190000.0,
                jordanRep, "Cold Outreach", "", today.minusDays(12).toString(),
                "Deferred until Q3 budget cycle",
                "Competitor had lower upfront setup fee.",
                List.of(new LeadRequirement("POS Lead Capture", "Retail stores")),
                true, today.minusDays(15).toString(), 190000.0, "rejected", "Standard 10-seat quote",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(false)
                        .pricingSettled(false).purchaseTimeline("none").clientMood("interested_unsatisfied")
                        .budgetTooLow(true).selectedCompetitor(true).build());

        LeadDocument lead9 = saveLead(admin.getId(), now, today, "Divya Subramanian", "Cauvery Precision Tools",
                "divya@cauverytools.com", "+91 98401 77442", "follow_up", 285000.0,
                priyaRep, "Website", laterFollowUp, today.minusDays(10).toString(),
                "Requested demo recording for plant head; awaiting callback",
                "Looking to replace legacy spreadsheets.",
                List.of(new LeadRequirement("Excel Bulk Import", "2,000 legacy contacts")),
                false, "", 0.0, "draft", "",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(true)
                        .pricingSettled(false).purchaseTimeline("reconnect_1_2_days").clientMood("calm_good").build());

        LeadDocument lead10 = saveLead(admin.getId(), now, today, "Kabir Patel", "Gujarat ChemWorks",
                "kabir@gujaratchem.in", "+91 98250 33119", "quotation_sent", 710000.0,
                marcusRep, "LinkedIn", upcomingFollowUp, todayStr,
                "Sent commercial proposal for 40 users",
                "Technical security review cleared.",
                List.of(new LeadRequirement("Role-Based Access Control", "Admin & Rep scopes"), new LeadRequirement("Audit Trail", "Credential logs")),
                true, todayStr, 710000.0, "viewed", "Enterprise security tier",
                LeadScoring.builder().respondedToContact(true).interestedInWebsite(true).askedForDemo(true)
                        .pricingSettled(true).purchaseTimeline("reconnect_1_2_days").clientMood("calm_good").build());

        // 4. Contact Logs (with contacted_customer Yes/No history)
        contactLogRepository.saveAll(List.of(
                ContactLogDocument.builder().leadId(lead1.getId()).type("call")
                        .summary("Spoke with Aarav regarding SLA uptime commitments and WhatsApp templates.")
                        .occurredAt(yesterdayStr).contactedCustomer(true).loggedBy("Priya Nair").loggedByUserId(priyaUser.getId())
                        .createdDate(now).updatedDate(now).build(),
                ContactLogDocument.builder().leadId(lead1.getId()).type("whatsapp")
                        .summary("Shared Enterprise feature comparison sheet on WhatsApp.")
                        .occurredAt(yesterdayStr).contactedCustomer(true).loggedBy("Priya Nair").loggedByUserId(priyaUser.getId())
                        .createdDate(now).updatedDate(now).build(),
                ContactLogDocument.builder().leadId(lead2.getId()).type("email")
                        .summary("Sent revised Quotation v2 (Rs. 3,20,000) to Meera & Finance team.")
                        .occurredAt(todayStr).contactedCustomer(true).loggedBy("Ava Mitchell").loggedByUserId(avaUser.getId())
                        .createdDate(now).updatedDate(now).build(),
                ContactLogDocument.builder().leadId(lead3.getId()).type("follow_up")
                        .summary("Reviewed 3-year pricing terms; scheduled final negotiation slot.")
                        .occurredAt(yesterdayStr).contactedCustomer(true).loggedBy("Jordan Reyes").loggedByUserId(jordanUser.getId())
                        .createdDate(now).updatedDate(now).build(),
                ContactLogDocument.builder().leadId(lead9.getId()).type("call")
                        .summary("Called Divya to check demo feedback — no answer, left voicemail.")
                        .occurredAt(today.minusDays(10).toString()).contactedCustomer(false).loggedBy("Priya Nair").loggedByUserId(priyaUser.getId())
                        .createdDate(now).updatedDate(now).build(),
                ContactLogDocument.builder().leadId(lead6.getId()).type("note")
                        .summary("Stage changed from Negotiation to Won · Advance payment verified.")
                        .occurredAt(today.minusDays(3).toString()).contactedCustomer(null).loggedBy("Ava Mitchell").loggedByUserId(avaUser.getId())
                        .createdDate(now).updatedDate(now).build()
        ));

        // Sync lead9 from its unanswered call log so the automatic 7+ day (-10) deduction is live
        leadScoringService.syncContactDatesFromLogs(lead9, contactLogRepository.findAllByLeadIdOrderByOccurredAtDesc(lead9.getId()), today);
        leadRepository.save(lead9);

        // 5. Meetings (Mon-Sat valid 45-min slots)
        meetingRepository.saveAll(List.of(
                MeetingDocument.builder()
                        .leadId(lead2.getId()).leadName(lead2.getName()).company(lead2.getCompany())
                        .date(workingToday).slotKey("10:30-11:15").startTime("10:30").endTime("11:15")
                        .agenda("Quotation v2 walkthrough with CFO")
                        .status("booked").bookedBy(avaUser.getFullName()).bookedByUserId(avaUser.getId())
                        .createdDate(now).updatedDate(now).build(),
                MeetingDocument.builder()
                        .leadId(lead3.getId()).leadName(lead3.getName()).company(lead3.getCompany())
                        .date(workingNext).slotKey("14:15-15:00").startTime("14:15").endTime("15:00")
                        .agenda("Contract & 3-year SLA sign-off")
                        .status("booked").bookedBy(jordanUser.getFullName()).bookedByUserId(jordanUser.getId())
                        .createdDate(now).updatedDate(now).build(),
                MeetingDocument.builder()
                        .leadId(lead10.getId()).leadName(lead10.getName()).company(lead10.getCompany())
                        .date(workingNext).slotKey("16:30-17:15").startTime("16:30").endTime("17:15")
                        .agenda("Security & RBAC architecture review")
                        .status("booked").bookedBy(admin.getFullName()).bookedByUserId(admin.getId())
                        .createdDate(now).updatedDate(now).build(),
                MeetingDocument.builder()
                        .leadId(lead6.getId()).leadName(lead6.getName()).company(lead6.getCompany())
                        .date(pastWorkingDay).slotKey("11:15-12:00").startTime("11:15").endTime("12:00")
                        .agenda("Final commercial closure")
                        .status("completed").remarks("Deal closed Won — onboarding kicked off")
                        .completedAt(now.minusSeconds(86400).toString())
                        .bookedBy(avaUser.getFullName()).bookedByUserId(avaUser.getId())
                        .createdDate(now).updatedDate(now).build(),
                MeetingDocument.builder()
                        .leadId(lead8.getId()).leadName(lead8.getName()).company(lead8.getCompany())
                        .date(pastWorkingDay).slotKey("15:45-16:30").startTime("15:45").endTime("16:30")
                        .agenda("Budget check-in")
                        .status("cancelled").remarks("Customer postponed until Q3")
                        .bookedBy(jordanUser.getFullName()).bookedByUserId(jordanUser.getId())
                        .createdDate(now).updatedDate(now).build()
        ));

        // 6. Account Activities
        accountActivityRepository.saveAll(List.of(
                AccountActivityDocument.builder()
                        .action("Login invitation sent")
                        .actor(admin.getEmail()).actorRole("admin")
                        .target(priyaUser.getEmail())
                        .actorUserId(admin.getId()).targetUserId(priyaUser.getId())
                        .detail("Invited as Staff.")
                        .createdDate(now.minusSeconds(7200)).build(),
                AccountActivityDocument.builder()
                        .action("Login invitation sent")
                        .actor(admin.getEmail()).actorRole("admin")
                        .target(avaUser.getEmail())
                        .actorUserId(admin.getId()).targetUserId(avaUser.getId())
                        .detail("Invited as Staff.")
                        .createdDate(now.minusSeconds(3600)).build()
        ));

        log.info("Seeded 4 users (admin@vaiscrm.com/Admin@123, priya@vaiscrm.com/Staff@123), 5 sales reps, 10 leads, 5 contact logs, 5 meetings.");
    }

    private LeadDocument saveLead(
            String createdByUserId, Instant now, LocalDate today, String name, String company,
            String email, String phone, String stage, Double value,
            SalesRepDocument rep, String source,
            String nextFollowUp, String lastContactDate, String remarks, String notes,
            List<LeadRequirement> requirements,
            boolean quotationSent, String quotationDate, Double quotationAmount,
            String quotationStatus, String quotationDetails,
            LeadScoring leadScoring
    ) {
        LeadDocument doc = LeadDocument.builder()
                .name(name)
                .company(company)
                .email(email)
                .phone(phone)
                .phoneTail(CrmRules.phoneTail(phone))
                .stage(stage)
                .value(value)
                .assignedTo(rep != null ? rep.getName() : "Unassigned")
                .assignedRepId(rep != null ? rep.getId() : null)
                .source(source)
                .leadScoring(leadScoring != null ? leadScoring : LeadScoring.defaultScoring())
                .nextFollowUp(nextFollowUp)
                .lastContactDate(lastContactDate)
                .lastConnectedAt(lastContactDate != null && !lastContactDate.isBlank() ? lastContactDate : today.toString())
                .remarks(remarks)
                .notes(notes)
                .requirements(requirements)
                .quotationSent(quotationSent)
                .quotationDate(quotationDate)
                .quotationAmount(quotationAmount)
                .quotationStatus(quotationStatus)
                .quotationDetails(quotationDetails)
                .createdByUserId(createdByUserId)
                .createdDate(now)
                .updatedDate(now)
                .build();
        leadScoringService.recompute(doc, today);
        return leadRepository.save(doc);
    }

    private static LocalDate nextWorkingDate(LocalDate d) {
        return d.getDayOfWeek() == DayOfWeek.SUNDAY ? d.plusDays(1) : d;
    }

    private static LocalDate previousWorkingDate(LocalDate d) {
        return d.getDayOfWeek() == DayOfWeek.SUNDAY ? d.minusDays(1) : d;
    }
}
