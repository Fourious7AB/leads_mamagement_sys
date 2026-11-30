# Vais CRM — Logic & Database Connection Blueprint

> **Related Documentation**
> - [Frontend Architecture & Audit Analysis](./FRONTEND_ANALYSIS.md)
> - [API Endpoints, Request Bodies & Used Responses](./API_ENDPOINTS.md)
> - [Project Workflows & Sequence Diagrams](./PROJECT_WORKFLOW.md)

---

## 1. Frontend-to-Database Connection Architecture Blueprint

This blueprint maps every layer between the React UI and the Base44 backend databases, realtime broker, auth services, and file/AI storage — showing exact protocols, headers, storage keys, and dev/prod routing paths.

```mermaid
flowchart TD
    subgraph ClientBrowser["Browser Runtime (React 18 SPA)"]
        UI["Pages & CRM Components (Home, LeadInspector, MeetingsBoard, ImportLeadsDialog, SettingsView)"]
        State["Client State & Hooks: AuthContext, TanStack QueryClient, useMeetings, useReps, useCurrentUser"]
        Storage["Browser Storage: localStorage (base44_access_token, token) & sessionStorage (app-mfa-pkce:appId)"]
        Env["Vite Env Config (app-params.js): VITE_BASE44_APP_ID, VITE_BASE44_APP_BASE_URL, VITE_BASE44_FUNCTIONS_VERSION"]
        SDK["Singleton base44Client.js (@base44/sdk createClient)"]
        RawFetch["Direct fetch() Client (authMfaFlow.js / authMfa.js)"]
    end

    subgraph Transport["Network & Proxy Layer"]
        Axios["SDK Axios Client: baseURL='/api' | Headers: X-App-Id, X-Origin-URL, Authorization Bearer / X-Base44-Anonymous-Id"]
        Socket["SDK RoomsSocket (socket.io-client): WSS /ws-user-apps/socket.io/ | Query: app_id, token"]
        FetchHTTP["Browser Fetch: credentials='include' | Bearer MFA Token | X-App-Mfa-Action"]
        ViteProxy["@base44/vite-plugin Dev Proxy (base44 dev -> Local Deno or --remote) / Prod Same-Origin Gateway"]
    end

    subgraph Base44Backend["Base44 Platform Services & Databases"]
        AuthSvc["Auth & MFA Service (/api/apps/:id/auth/*, /runtime/users/invite-user)"]
        EntityAPI["Entity REST Engine (/api/apps/:id/entities/:EntityName)"]
        RealtimeBroker["WebSocket Room Broker (Room: entities::appId:Meeting)"]
        CoreSvc["Core Integrations (/integration-endpoints/Core/UploadFile & ExtractDataFromUploadedFile)"]
        DB[("Base44 Document Database (Mongo-compatible Collections + RLS/FLS)")]
        FileStore[("Public Object Storage & Media CDN")]
    end

    UI <--> State
    State --> SDK
    UI --> RawFetch
    Env --> SDK
    Env --> RawFetch
    Storage <--> SDK
    Storage <--> RawFetch

    SDK --> Axios
    SDK --> Socket
    RawFetch --> FetchHTTP

    Axios --> ViteProxy
    Socket --> ViteProxy
    FetchHTTP --> ViteProxy

    ViteProxy --> AuthSvc
    ViteProxy --> EntityAPI
    ViteProxy --> RealtimeBroker
    ViteProxy --> CoreSvc

    AuthSvc <--> DB
    EntityAPI <--> DB
    DB -->|"Change Streams (create/update/delete)"| RealtimeBroker
    RealtimeBroker -->|"update_model event"| Socket
    CoreSvc <--> FileStore
```

### Key Connection Mechanics
1. **No Direct DB Driver in Frontend**: The frontend never holds database credentials or SQL/Mongo connection strings. Every persistence call goes over HTTPS REST (`/api/apps/:appId/entities/:Entity`) or WebSocket (`/ws-user-apps/socket.io/`) through `@base44/sdk`, where Base44 enforces **Row-Level Security (RLS)** and **Field-Level Security (FLS)** based on the user's JWT (`Authorization: Bearer <token>`).
2. **Local vs Remote Execution (`base44 dev`)**:
   - `base44 dev`: runs local Deno entity store (in-memory, reset on restart), while forwarding Core integrations (`UploadFile`, `ExtractDataFromUploadedFile`) and OAuth to the deployed Base44 app.
   - `base44 dev --remote` / Production: all reads and writes target the hosted Base44 production database directly.
3. **Token Persistence & Expiry Loop Protection**:
   - On page load, `getAccessToken()` checks `?access_token=` in the URL, saves it to both `localStorage["base44_access_token"]` and `localStorage["token"]`, and strips it from the URL via `history.replaceState`.
   - On `?clear_access_token=true`, `app-params.js` wipes both keys before initializing the SDK.
   - On `401` from `auth.me()`, the SDK removes stored tokens so `/login` cannot enter an infinite 401 redirect loop.
4. **Realtime Connection Sharing**:
   - `useMeetings.js` calls `base44.entities.Meeting.subscribe(cb)`, which lazily opens a single Socket.IO WebSocket (`transports: ["websocket"]`), joins room `entities:<appId>:Meeting`, and uses a 250ms grace timer (`ROOM_LEAVE_GRACE_MS`) before emitting `leave` on unmount so view switches do not flap subscriptions.

---

## 2. Database Entity-Relationship (ER) Blueprint

All six Base44 entity collections accessed by the Vais CRM frontend, showing both hard ID foreign keys (`lead_id`, `rescheduled_from_id`) and soft name/email references (`assigned_to`, `booked_by`, `logged_by`, `actor`, `target`).

```mermaid
erDiagram
    User {
        string id PK "Base44 User ID"
        string email UK "Login email (immutable in app)"
        string full_name "Display name & staff mobile-edit match key"
        string role "admin | user (staff)"
    }

    SalesRep {
        string id PK "SalesRep ID"
        string name "Assignable rep display name"
        string role "Job title (default: Sales Rep)"
        string email "Contact email"
        string phone "Contact phone"
        boolean active "Default true on create"
    }

    Lead {
        string id PK "Lead ID"
        string name "Contact full name (required)"
        string company "Company / organization"
        string email "Email (import dedup key 1)"
        string phone "Primary mobile (unique 10-digit tail, import dedup key 2)"
        string alt_phone "Alternate mobile number"
        string stage "new | contacted | follow_up | quotation_sent | negotiation | won | completed | lost"
        number value "Deal value in INR"
        string assigned_to "Soft ref -> SalesRep.name or Unassigned"
        string source "Direct | Website | Referral | Cold Outreach | Event | LinkedIn"
        string priority "low | medium | high"
        string next_follow_up "YYYY-MM-DDTHH:mm (Mon-Sat only, empty on won/completed)"
        date last_contact_date "YYYY-MM-DD"
        string remarks "Latest interaction remark"
        string notes "General notes"
        array requirements "Embedded objects: [{ item, note }]"
        boolean quotation_sent "Quotation sent flag"
        date quotation_date "YYYY-MM-DD"
        number quotation_amount "Quotation amount in INR"
        string quotation_status "draft | sent | viewed | accepted | rejected | expired"
        string quotation_details "Line items, terms, validity"
        datetime updated_date "Auto-maintained sort key"
    }

    ContactLog {
        string id PK "ContactLog ID"
        string lead_id FK "References Lead.id"
        string type "call | email | meeting | sms | whatsapp | follow_up | note"
        string summary "Activity text / field diff / message body"
        date occurred_at "YYYY-MM-DD (sort key)"
        string logged_by "Soft ref -> assigned rep name"
    }

    Meeting {
        string id PK "Meeting ID"
        string lead_id FK "References Lead.id"
        string lead_name "Denormalized Lead.name"
        string company "Denormalized Lead.company"
        date date "YYYY-MM-DD (Mon-Sat office day)"
        string slot_key "HH:mm-HH:mm (12 fixed 45-min slots)"
        string start_time "HH:mm (09:00..17:15)"
        string end_time "HH:mm (09:45..18:00)"
        string agenda "Optional meeting topic"
        string status "booked | completed | cancelled | rescheduled | missed"
        string remarks "Resolution outcome notes"
        string booked_by "Soft ref -> User.full_name"
        datetime completed_at "ISO timestamp set when marked completed"
        string rescheduled_from_id FK "Self-ref -> prior Meeting.id"
        date previous_date "Snapshot of old date when rescheduled"
        string previous_slot_key "Snapshot of old slot_key when rescheduled"
        datetime created_date "Auto timestamp"
        datetime updated_date "Auto timestamp"
    }

    AccountActivity {
        string id PK "Audit ID"
        string action "Password changed | Login invitation sent | Password reset sent"
        string actor "Soft ref -> User.email (performer)"
        string actor_role "admin | user"
        string target "Soft ref -> User.email (affected account)"
        string detail "Human-readable audit description"
        datetime created_date "Auto timestamp (sort key)"
    }

    Lead ||--o{ ContactLog : "has timeline activities (lead_id)"
    Lead ||--o{ Meeting : "has scheduled meetings (lead_id)"
    Meeting |o--o| Meeting : "reschedules from (rescheduled_from_id)"
    SalesRep ||--o{ Lead : "assigned via name (assigned_to)"
    User ||--o{ Meeting : "books via full_name (booked_by)"
    User ||--o{ AccountActivity : "performs / targets via email"
```

---

## 3. Core Business Logic Blueprints

### 3.1 Working-Day, Follow-Up Locking & Urgency Bucketing Logic

Defined in `src/lib/crmConstants.js`, `src/lib/leadSync.js`, and `src/lib/meetingSlots.js`.

```mermaid
flowchart TD
    Input["Lead Saved / Loaded / Edited"] --> StageCheck{"lead.stage?"}

    StageCheck -->|"won or completed"| HideClear["hidesFollowUpDate = true, isFollowUpLocked = true"]
    HideClear --> ClearDate["Force next_follow_up = '' (Cleared & Hidden; No Reminders)"]

    StageCheck -->|"lost"| LockOnly["hidesFollowUpDate = false, isFollowUpLocked = true"]
    LockOnly --> ReadOnly["Follow-Up Field Read-Only; Excluded from Follow-Up Lists & Badges"]

    StageCheck -->|"Active Stage (new..negotiation)"| ActiveLead["isFollowUpLocked = false"]
    ActiveLead --> DayCheck{"Does next_follow_up fall on Sunday (day === 0)?"}
    DayCheck -->|Yes| RollMon["toWorkingDayInput(): Advance +1 day to Monday, keep HH:mm (Persisted via moveSundayFollowUps on load)"]
    DayCheck -->|No| KeepDate["Keep Selected Mon-Sat Date & Time"]

    RollMon --> Bucket["followUpBucket(next_follow_up)"]
    KeepDate --> Bucket

    Bucket -->|"Empty or Invalid"| BNone["none (Not Scheduled)"]
    Bucket -->|"< startOfToday"| BOverdue["overdue (Red Badge + Counts in Follow-Ups Due)"]
    Bucket -->|">= startOfToday AND < startOfTomorrow"| BToday["today (Amber Badge + Counts in Follow-Ups Due)"]
    Bucket -->|">= startOfTomorrow AND < today + 7 days"| BUpcoming["upcoming (Blue Badge: Next 7 Days)"]
    Bucket -->|">= today + 7 days"| BLater["later (Slate Badge: Scheduled)"]
```

---

### 3.2 Meeting Slot Geometry, Conflict Guard & Effective Status Derivation

Defined in `src/lib/meetingSlots.js`, `src/hooks/useMeetings.js`, `MeetingScheduler.jsx`, `ScheduleMeetingDialog.jsx`, and `UpdateMeetingDialog.jsx`.

```mermaid
flowchart TD
    subgraph SlotGeometry["Fixed Slot Rules (meetingSlots.js)"]
        Hours["Office Open: Mon-Sat (WORKING_DAYS = 1..6), 09:00-18:00 (540-1080 mins)"]
        Gen["Generate 12 Fixed 45-Min Slots: 09:00-09:45, 09:45-10:30, ..., 17:15-18:00"]
        Key["Composite Occupancy Key: date|slot_key (Only status === 'booked' occupies a slot)"]
        Hours --> Gen --> Key
    end

    subgraph DerivedStatus["meetingStatus(meeting, now)"]
        Raw["Stored meeting.status (default 'booked')"] --> IsBooked{"status === 'booked'?"}
        IsBooked -->|"No (completed / cancelled / rescheduled / missed)"| ReturnStored["Return Stored Status (Slot Released)"]
        IsBooked -->|"Yes (Slot Occupied)"| EndCheck{"meetingEnd(meeting) < now?"}
        EndCheck -->|Yes| Due["Effective Status = 'due' (Grouped with 'missed' in Due/Missed Section)"]
        EndCheck -->|No| TodayCheck{"meeting.date === todayKey?"}
        TodayCheck -->|Yes| Today["Effective Status = 'today'"]
        TodayCheck -->|No| Upcoming["Effective Status = 'upcoming'"]
    end

    subgraph BookingGuard["Two-Layer Double-Booking Guard"]
        G1["Layer 1 (Client Realtime): bookedSlots Set from useMeetings disables taken slots in UI"]
        G2["Layer 2 (Server Re-Check): Meeting.filter({ date, slot_key, status: 'booked' }) right before Meeting.create()"]
        G3["Reschedule Atomicity: Create new 'booked' meeting FIRST -> only if it succeeds, update old meeting to 'rescheduled'"]
        G1 --> G2 --> G3
    end
```

---

### 3.3 Customer Search Scoring, Duplicate Mobile Guard & Import Deduplication Logic

Defined in `src/lib/customerSearch.js`, `NewLeadDialog.jsx`, and `ImportLeadsDialog.jsx`.

```mermaid
flowchart TD
    subgraph SearchScoring["matchCustomer(lead, query) — Lower Score Ranks Higher"]
        Q["Trim & Lowercase Query + Extract phoneQuery (last 10 digits, active if >= 3 digits)"]
        Q --> S0{"Exact 10-digit phoneTail match OR name.startsWith(q)?"}
        S0 -->|Yes| R0["Score 0 (Top Match)"]
        S0 -->|No| S1{"phoneTail includes phoneQuery OR name includes q?"}
        S1 -->|Yes| R1["Score 1"]
        S1 -->|No| S2{"company includes q OR email includes q?"}
        S2 -->|Yes| R2["Score 2"]
        S2 -->|No| S3{"Any requirement (item + note) includes q OR full phone digits include phoneQuery?"}
        S3 -->|Yes| R3["Score 3"]
        S3 -->|No| RNull["Return null (No Match)"]
    end

    subgraph DuplicateGuard["New Lead Unique Phone Guard (NewLeadDialog.jsx)"]
        ND1["User Types Phone -> phoneTail(form.phone) (last 10 digits)"]
        ND1 --> ND2{"length >= 7 AND matches any lead's phoneTail?"}
        ND2 -->|Yes| NDBlock["Disable Create Button + Show Amber Warning + 'Open existing customer' Button"]
        ND2 -->|No| NDAllow["Allow Lead.create() (name required)"]
    end

    subgraph ImportDedup["Excel / CSV Deduplication Key (ImportLeadsDialog.jsx)"]
        ID1["Normalized Row"] --> ID2{"Has non-empty email?"}
        ID2 -->|Yes| KE["matchKey = 'e:' + email.toLowerCase()"]
        ID2 -->|No| ID3{"Has phone digits?"}
        ID3 -->|Yes| KP["matchKey = 'p:' + digitsOnly"]
        ID3 -->|No| KNone["matchKey = '' (Always Creates New)"]
        KE --> IDLookup{"Exists in loaded leads Map?"}
        KP --> IDLookup
        IDLookup -->|Yes| Upd["Queue for Lead.bulkUpdate (with existing id)"]
        IDLookup -->|No| Crt["Queue for Lead.bulkCreate"]
    end
```

---

### 3.4 Automatic Lead Change Diffing & Audit Logging Logic

Defined in `src/lib/communication.js` (`logLeadChanges`, `logActivity`) and `src/pages/Home.jsx`.

```mermaid
flowchart LR
    Edit["User Saves Lead in LeadInspector"] --> StageDiff{"lead.stage !== draft.stage?"}
    StageDiff -->|Yes| LogStage["LeadInspector logs: 'Stage changed from X to Y' (ContactLog type: note)"]
    StageDiff -->|No| SaveLead["Home.handleUpdate(): PUT /entities/Lead/:id"]
    LogStage --> SaveLead

    SaveLead --> Diff["logLeadChanges(previous, saved)"]
    Diff --> C1["Compare remarks (changed / cleared)"]
    Diff --> C2["Compare requirements summary (item + note)"]
    Diff --> C3["Compare notes (updated)"]
    Diff --> C4["Compare name, company, phone, email"]
    C1 --> Join{"Any changes collected?"}
    C2 --> Join
    C3 --> Join
    C4 --> Join
    Join -->|Yes| PostLog["POST /entities/ContactLog (type: 'note', summary joined with ' · ')"]
    Join -->|No| Done["No Extra Log Written"]
```

---

### 3.5 Analytics, Metrics & Security Utility Rules

| Logic Module | Rule / Formula | Implementation Location |
|---|---|---|
| **Pipeline Value** | `sum(Number(lead.value) \|\| 0)` across currently filtered leads | `MetricStrip.jsx`, `ReportsView.jsx` |
| **Active Leads** | Leads where `stage` is NOT in `["won", "completed", "lost"]` | `MetricStrip.jsx` |
| **Win / Conversion Rate** | `won + lost ? Math.round((won / (won + lost)) * 100) : 0` | `MetricStrip.jsx`, `ReportsView.jsx` |
| **Funnel Conversion Chart** | For each non-`lost` stage at index `i`, counts leads whose `FUNNEL` index `>= i` divided by `leads.length` | `PipelineAnalytics.jsx` |
| **INR Currency Formatting** | Exact: `₹` + `toLocaleString("en-IN", { maximumFractionDigits: 2 })`. Compact: `Cr` (`>= 1e7`), `L` (`>= 1e5`), `K` (`>= 1e3`). PDF uses `Rs.` for Helvetica font compatibility. | `crmConstants.js`, `leadExport.js` |
| **Safe Redirect Validation** | `safeReturnTo()` parses `?returnTo=` against `window.location.origin`, strips bootstrap params (`access_token`, `clear_access_token`, `app_id`, `app_base_url`, `functions_version`, `from_url`), and rejects non-`/` prefixes, protocol-relative `//`, or backslashes `\` to prevent open redirects. | `authReturnTo.js` |
| **PKCE OAuth / MFA Exchange** | Generates 32 random bytes -> Base64URL `verifier` stored in `sessionStorage`, SHA-256 `challenge` sent to OAuth/SSO URL; single-use `?mfa_code=` exchanged once via cached promise (`resumed \|\|= ...`) for React StrictMode safety and stripped from URL. | `authMfaFlow.js` |
| **Mobile Edit Permission** | `canEditMobile = isAdmin \|\| (!!user?.full_name && lead.assigned_to === user.full_name)` | `LeadInspector.jsx` |
