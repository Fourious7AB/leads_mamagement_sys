# Vais CRM — Project Workflows & Diagrams

> **Related Documentation**
> - [Frontend Architecture & Audit Analysis](./FRONTEND_ANALYSIS.md)
> - [API Endpoints, Request Bodies & Used Responses](./API_ENDPOINTS.md)
> - [Logic & Database Connection Blueprint](./LOGIC_AND_DATABASE_BLUEPRINT.md)

---

## 1. End-to-End Application Navigation & Workspace Workflow

This diagram shows how a user enters the application, passes through authentication guards, and navigates the six CRM workspaces and shared modals inside `Home.jsx`.

```mermaid
flowchart TD
    Entry["Browser Visits App URL"] --> Boot["AuthProvider Boots (checkAppState)"]
    Boot --> PubSettings["GET public-settings/by-id/:appId"]
    PubSettings -->|403 user_not_registered| NotReg["UserNotRegisteredError Screen"]
    PubSettings -->|OK + Has Token| MeCheck["GET /entities/User/me"]
    PubSettings -->|OK + No Token| Unauth["Unauthenticated State"]
    MeCheck -->|401/403| Unauth
    MeCheck -->|200 User| Authed["Authenticated (user + role)"]

    Unauth -->|"Visit /"| RedirectLogin["Redirect to /login"]
    RedirectLogin --> AuthRoutes["Public Auth Pages"]
    AuthRoutes --> LoginPage["/login (Email/Password or Google)"]
    AuthRoutes --> RegPage["/register (Sign Up + 6-Digit Email OTP)"]
    AuthRoutes --> ForgotPage["/forgot-password -> /reset-password?token="]
    AuthRoutes --> MfaPage["/mfa (PKCE Resume or 2FA Manage)"]

    LoginPage -->|Success| Home["/ -> Home.jsx (CRM Shell)"]
    RegPage -->|OTP Verified| Home
    MfaPage -->|MFA Verified| Home
    Authed -->|"Visit /"| Home

    Home --> InitData["Initial Data Load: Lead.list + moveSundayFollowUps, SalesRep.list, User role"]
    Home --> Nav["Sidebar (Desktop) / MobileNav (Mobile)"]

    Nav --> V1["pipeline: MetricStrip + MeetingsWidget + LeadKanban / MobileStageView"]
    Nav --> V2["followups: MetricStrip + FollowUpsView (Overdue/Today/7d/Later)"]
    Nav --> V3["meetings: MeetingsBoard + MeetingScheduler (Live WebSocket Sync)"]
    Nav --> V4["leads: MetricStrip + LeadsTable (Table / Card List)"]
    Nav --> V5["reports: ReportsView + PipelineAnalytics (Recharts)"]
    Nav --> V6["settings: Profile + ChangePassword + Admin Team/Accounts/Audit + Logout"]

    V1 --> Inspector["LeadInspector (Right Pane lg+ / Bottom Drawer < lg)"]
    V2 --> Inspector
    V3 --> Inspector
    V4 --> Inspector

    Home --> GlobalTools["Global Toolbar: LeadSearchBox, Rep Filter, Export CSV/XLS/PDF, Import Excel, New Lead, Admin Team Modal"]
```

---

## 2. Authentication, Registration, Password Reset & MFA Workflow

```mermaid
sequenceDiagram
    actor User
    participant Browser as React Auth Pages
    participant AuthCtx as AuthContext & ProtectedRoute
    participant SDK as Base44 SDK / Fetch
    participant API as Base44 Auth API

    Note over Browser,API: 1. App Boot & Session Validation
    AuthCtx->>API: GET /api/apps/public/prod/public-settings/by-id/:appId
    alt Token in URL (?access_token) or localStorage
        AuthCtx->>API: GET /api/apps/:appId/entities/User/me (Bearer token)
        API-->>AuthCtx: 200 { id, full_name, email, role }
        AuthCtx-->>Browser: Render ProtectedRoute -> Home
    else No Token or 401/403
        AuthCtx-->>Browser: Redirect to /login
    end

    Note over Browser,API: 2. Email/Password Login (/login)
    User->>Browser: Submit email + password
    Browser->>SDK: base44.auth.loginViaEmailPassword(email, password)
    SDK->>API: POST /api/apps/:appId/auth/login
    API-->>SDK: 200 { access_token, user }
    SDK->>Browser: Save token to localStorage + set Axios Bearer header
    Browser->>Browser: window.location.href = safeReturnTo()

    Note over Browser,API: 3. Registration + Email OTP (/register)
    User->>Browser: Submit email + matching password
    Browser->>API: POST /api/apps/:appId/auth/register
    API-->>Browser: 200 (OTP emailed)
    User->>Browser: Enter 6-digit OTP
    Browser->>API: POST /api/apps/:appId/auth/verify-otp { email, otp_code }
    API-->>Browser: 200 { access_token? }
    Browser->>SDK: base44.auth.setToken(access_token) -> redirect safeReturnTo()

    Note over Browser,API: 4. MFA Challenge & Factor Management (/mfa)
    User->>Browser: Open /mfa or return with ?mfa_code=...
    alt Has ?mfa_code=
        Browser->>API: POST /api/apps/:appId/auth/mfa/exchange { code, code_verifier }
        API-->>Browser: { access_token } OR { mfa_session_token, next_step, mfa_methods }
    else Direct 2FA Settings Visit
        User->>Browser: Confirm identity (Password w/ X-App-Mfa-Action: manage OR OAuth/SSO PKCE)
        Browser->>API: POST /api/apps/:appId/auth/login (X-App-Mfa-Action: manage)
        API-->>Browser: { mfa_session_token, next_step, mfa_methods }
    end
    alt next_step === "enroll"
        Browser->>API: POST /mfa/totp/setup + /totp/verify OR /sms/send-code + /sms/verify
    else next_step === "verify"
        Browser->>API: POST /mfa/verify { code, method, remember_device }
    end
    API-->>Browser: { access_token } (Sign-in done) OR { mfa_management_token } (Open MfaManage)
```

---

## 3. Lead Lifecycle & Pipeline Stage State Machine

Leads move across 8 stages via Kanban drag-and-drop (`LeadKanban`), mobile stage view, or `LeadInspector` edits. Every stage transition triggers an automatic `ContactLog` audit entry, and entering a closed stage enforces follow-up locking rules.

```mermaid
stateDiagram-v2
    [*] --> new: NewLeadDialog or Excel Import
    new: New Lead (#3B82F6)
    contacted: Contacted (#8B5CF6)
    follow_up: Follow-Up (#F59E0B)
    quotation_sent: Quotation Sent (#0EA5E9)
    negotiation: Negotiation (#EC4899)
    won: Won (#10B981) [Follow-Up Cleared & Locked]
    completed: Delivered (#0D9488) [Follow-Up Cleared & Locked]
    lost: Lost (#EF4444) [Follow-Up Locked]

    new --> contacted: Drag / Edit Stage
    contacted --> follow_up: Drag / Edit Stage
    follow_up --> quotation_sent: Drag / Edit Stage
    quotation_sent --> negotiation: Drag / Edit Stage
    negotiation --> won: Deal Closed Won (next_follow_up = "")
    won --> completed: Project Delivered (next_follow_up = "")

    new --> lost: Marked Lost
    contacted --> lost: Marked Lost
    follow_up --> lost: Marked Lost
    quotation_sent --> lost: Marked Lost
    negotiation --> lost: Marked Lost

    lost --> follow_up: Re-opened (Unlocks Follow-Up)
    won --> negotiation: Re-opened (Unlocks Follow-Up)
```

---

## 4. Follow-Up Scheduling, Sunday Roll-Forward & Activity Logging Workflow

```mermaid
sequenceDiagram
    actor Rep as Sales Rep / Admin
    participant Home as Home.jsx
    participant Sync as leadSync.js
    participant Dialog as CompleteFollowUpDialog / ComposeDialog
    participant API as Base44 Entities API

    Note over Home,API: Automatic Sunday Guard on Load
    Home->>API: GET /entities/Lead?sort=-updated_date&limit=200
    API-->>Home: Lead[]
    Home->>Sync: moveSundayFollowUps(leads)
    loop Every lead whose next_follow_up falls on Sunday
        Sync->>API: PUT /entities/Lead/:id { next_follow_up: rolledToMonday }
        API-->>Sync: Updated Lead
    end
    Sync-->>Home: Normalized Lead[]

    Note over Rep,API: Completing a Due Follow-Up
    Rep->>Dialog: Click "Complete Follow-Up" on unlocked lead
    Dialog->>Dialog: Pre-fill nextFollowUp = +3 days at 10:00 AM (rolled off Sunday)
    Rep->>Dialog: Select interaction type + enter required remarks + submit
    Dialog->>API: PUT /entities/Lead/:id { remarks, next_follow_up, last_contact_date }
    API-->>Dialog: Saved Lead
    Dialog->>API: POST /entities/ContactLog { lead_id, type, summary, occurred_at, logged_by }
    API-->>Dialog: Created ContactLog
    Dialog-->>Home: onFollowUpComplete(updated) + refreshLeads()

    Note over Rep,API: Direct Call / WhatsApp / Email Outreach
    Rep->>Dialog: Click Call / WhatsApp / Email in LeadActions
    Dialog->>Dialog: Fill placeholders ({name}, {company}, {rep}, {amount})
    Dialog->>Rep: Open tel: / https://wa.me/ / mailto: synchronously
    Dialog->>API: POST /entities/ContactLog { lead_id, type, summary, occurred_at, logged_by }
    API-->>Dialog: Created ContactLog -> increment activityKey to refresh timeline
```

---

## 5. Meeting Scheduling, Realtime Sync & Reschedule Conflict Prevention

Meetings use fixed **45-minute slots** from **9:00 AM to 6:00 PM**, **Monday–Saturday** (closed Sundays), and stay synchronized across all open views and tabs via Socket.IO WebSockets.

```mermaid
sequenceDiagram
    actor RepA as Sales Rep A
    actor RepB as Sales Rep B (Another Tab/User)
    participant UI as MeetingScheduler / ScheduleMeetingDialog / UpdateMeetingDialog
    participant Hook as useMeetings Hook
    participant REST as Base44 REST API
    participant WS as Base44 Realtime Socket (/ws-user-apps/socket.io/)

    Hook->>REST: GET /entities/Meeting?sort=-date&limit=500
    REST-->>Hook: Meeting[]
    Hook->>WS: Connect (app_id, token) + emit "join" room "entities:<appId>:Meeting"

    Note over RepA,WS: Booking a New 45-Minute Slot
    RepA->>UI: Pick working day (Mon-Sat) + available 45-min slot + Lead + Agenda
    UI->>REST: GET /entities/Meeting?q={"date":"...","slot_key":"...","status":"booked"}
    alt Slot Already Claimed (clash.length > 0)
        REST-->>UI: [existingMeeting]
        UI-->>RepA: Toast "Slot already booked" (abort create)
    else Slot Available (clash.length === 0)
        REST-->>UI: []
        UI->>REST: GET /entities/User/me (for booked_by)
        UI->>REST: POST /entities/Meeting { lead_id, date, slot_key, start_time, end_time, status: "booked", ... }
        REST-->>UI: Created Meeting
        UI->>Hook: upsert(created) (instant local update)
        WS-->>RepB: Event "update_model" { type: "create", id, data } -> slot immediately locks for Rep B
    end

    Note over RepA,WS: Rescheduling Safely (Create-First Pattern)
    RepA->>UI: Open UpdateMeetingDialog -> choose "Rescheduled" + new date/slot + remarks
    UI->>REST: GET /entities/Meeting?q={"date":newDate,"slot_key":newSlot,"status":"booked"}
    REST-->>UI: [] (available)
    UI->>REST: POST /entities/Meeting (new booked slot with rescheduled_from_id = old.id)
    REST-->>UI: Created Replacement Meeting
    UI->>REST: PUT /entities/Meeting/:oldId { status: "rescheduled", previous_date, previous_slot_key, remarks }
    REST-->>UI: Updated Old Meeting (old slot released!)
    UI->>Hook: upsert([created, old])
    WS-->>RepB: Broadcasts both create & update events
```

---

## 6. Bulk Excel/CSV Import & Multi-Format Export Pipeline

```mermaid
flowchart LR
    subgraph ImportFlow["Excel / CSV Import (ImportLeadsDialog.jsx)"]
        F1["User Picks .xlsx / .xls / .csv"] --> F2["POST Core/UploadFile (multipart/form-data)"]
        F2 -->|"Returns { file_url }"| F3["POST Core/ExtractDataFromUploadedFile (file_url + SHEET_SCHEMA)"]
        F3 -->|"status === 'success'"| F4["normalizeRow(): Stage Aliases, Priority, Numeric Value, Date"]
        F4 --> F5["Filter Out Rows Without Name"]
        F5 --> F6["Deduplicate vs Existing Leads (Match Key: email -> phone digits)"]
        F6 -->|No Match| F7["Chunk 200 -> POST /entities/Lead/bulk (bulkCreate)"]
        F6 -->|Matched Existing| F8["Attach Existing id -> Chunk 200 -> PUT /entities/Lead/bulk (bulkUpdate)"]
        F7 --> F9["Reload Leads (loadLeads + moveSundayFollowUps)"]
        F8 --> F9
    end

    subgraph ExportFlow["Filtered Lead Export (ExportLeadsMenu.jsx + leadExport.js)"]
        E1["Current Filtered Leads (Search + Rep Filter Applied)"] --> E2{"Selected Format"}
        E2 -->|CSV| E3["UTF-8 BOM + Quoted 13-Col CSV -> Download .csv"]
        E2 -->|Excel| E4["SpreadsheetML 2003 XML Workbook -> Download .xls"]
        E2 -->|PDF| E5["jsPDF A4 Landscape Table (Auto-Fit & Paginated) -> Download .pdf"]
    end
```

---

## 7. Role-Based Access Control (Admin vs Staff) & Account Management Workflow

```mermaid
flowchart TD
    Me["useCurrentUser(): GET /entities/User/me"] --> RoleCheck{"user.role === 'admin'?"}

    RoleCheck -->|Yes: Admin| AdminSet["Full Workspace Controls"]
    AdminSet --> A1["Delete Any Lead (LeadInspector)"]
    AdminSet --> A2["Quick-Edit Mobile on Any Lead"]
    AdminSet --> A3["Manage Sales Team (RepsManager CRUD + Inline RepSelect Add)"]
    AdminSet --> A4["Staff Account Management (TeamAccounts)"]
    AdminSet --> A5["View Audit Log (AccountActivityList: Latest 20)"]

    A4 --> Inv["POST /runtime/users/invite-user { user_email, role }"]
    A4 --> UsrList["GET /entities/User (List Registered Accounts)"]
    A4 --> Rst["POST /auth/reset-password-request { email }"]
    Inv --> Audit["Best-Effort POST /entities/AccountActivity"]
    Rst --> Audit

    RoleCheck -->|No: Staff| StaffSet["Scoped Staff Controls"]
    StaffSet --> S1["View/Create/Edit Leads, Follow-Ups, Meetings, Reports"]
    StaffSet --> S2["Quick-Edit Mobile ONLY When lead.assigned_to === user.full_name"]
    StaffSet --> S3["Cannot Delete Leads, Manage Team, Invite Users, or View Audit Log"]

    AdminSet --> Shared["Shared Settings: Change Own Password + Logout"]
    StaffSet --> Shared
    Shared --> Pwd["POST /auth/change-password -> Best-Effort AccountActivity"]
    Shared --> Logout["useAuth().logout(false) -> Clear State & Token -> GET /api/apps/auth/logout"]
```
