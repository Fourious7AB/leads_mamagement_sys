# Vais CRM — Complete Frontend Analysis

> **Related Documentation**
> - [API Endpoints, Request Bodies & Used Responses](./API_ENDPOINTS.md)
> - [Project Workflows & Sequence Diagrams](./PROJECT_WORKFLOW.md)
> - [Logic & Database Connection Blueprint](./LOGIC_AND_DATABASE_BLUEPRINT.md)

---

## 1. Project Overview & Tech Stack

**Vais CRM — Lead Management** is a React single-page CRM application built on the **Base44** full-stack platform (`@base44/sdk` + `@base44/vite-plugin`). It provides sales pipeline management (Kanban & table views), lead inspection & activity timelines, follow-up reminders, 45-minute office meeting scheduling with live WebSocket sync, bulk Excel/CSV import & CSV/XLS/PDF export, pipeline analytics, and role-based team & account management.

| Layer | Technology / Library | Version | Purpose |
|---|---|---|---|
| **Framework** | React + React DOM | `^18.2.0` | Component UI & hooks |
| **Build Tool** | Vite + `@vitejs/plugin-react` + `@base44/vite-plugin` | `^8.2.0` / `^1.0.55` | Bundling, HMR, Base44 dev proxy & analytics |
| **Routing** | `react-router-dom` | `^6.26.0` | Client-side routing (`/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/mfa`) |
| **Backend SDK** | `@base44/sdk` (Axios + `socket.io-client`) | `^0.8.64` | Entity CRUD, realtime subscriptions, Auth, Core file upload/extraction, user invites |
| **Server State** | `@tanstack/react-query` + custom React hooks | `^5.84.1` | Query client (`PageNotFound`) + `useMeetings`, `useReps`, `useCurrentUser` |
| **Styling & UI** | Tailwind CSS `^3.4.17`, Radix UI / shadcn-ui (`new-york`), `lucide-react`, `framer-motion` | — | Responsive desktop + mobile UI, drawers, dialogs, toasts, animations |
| **Drag & Drop** | `@hello-pangea/dnd` | `^17.0.0` | Kanban column & mobile stage lead dragging |
| **Charts** | `recharts` | `^2.15.4` | Deal value bar chart & funnel conversion line chart |
| **Exports** | `jspdf` + native Blob CSV & SpreadsheetML XML | `^4.2.1` | PDF, Excel (`.xls`), and UTF-8 BOM CSV exports |
| **OTP Input** | `input-otp` | `^1.4.2` | 6-digit registration & MFA verification inputs |

---

## 2. Repository & Frontend Folder Structure

```text
a2/
├── index.html                        # Entry HTML (Plus Jakarta Sans + Inter fonts, title "Vais CRM — Lead Management")
├── package.json                      # ESM project ("type": "module"), scripts: dev, build, lint, lint:fix, typecheck, preview
├── vite.config.js                    # Vite + base44() plugin (hmrNotifier, navigationNotifier, analyticsTracker, visualEditAgent)
├── tailwind.config.js                # ESM Tailwind config with semantic HSL variables + tailwindcss-animate
├── postcss.config.js                 # Tailwind + Autoprefixer PostCSS pipeline
├── eslint.config.js                  # Flat ESLint config for src/components & src/pages
├── jsconfig.json                     # Path alias @/* -> ./src/*, checkJs + noEmit
├── docs/                             # Generated technical documentation & blueprints
└── src/
    ├── main.jsx                      # Mounts <App /> into #root
    ├── App.jsx                       # AuthProvider -> QueryClientProvider -> BrowserRouter -> Routes + <Toaster />
    ├── index.css                     # Tailwind layers, CSS custom properties (theme tokens), thin scrollbar helper
    ├── api/
    │   └── base44Client.js           # Singleton createClient({ appId, token, functionsVersion, serverUrl: '', appBaseUrl })
    ├── pages/
    │   ├── Home.jsx                  # Main authenticated CRM workspace (6 views + global search/filter/toolbar + drawers/dialogs)
    │   ├── Login.jsx                 # Email/password + Google OAuth sign-in
    │   ├── Register.jsx              # Email/password registration + 6-digit email OTP verification + Google OAuth
    │   ├── ForgotPassword.jsx        # Password reset request email form
    │   ├── ResetPassword.jsx         # Password reset completion via ?token=
    │   └── Mfa.jsx                   # /mfa callback (PKCE code exchange) & self-service 2FA factor management
    ├── components/
    │   ├── AuthLayout.jsx            # Centered auth card layout (Login, Register, ForgotPassword, ResetPassword)
    │   ├── ProtectedRoute.jsx        # Route guard consuming AuthContext (fallback spinner, UserNotRegisteredError, redirect to /login)
    │   ├── UserNotRegisteredError.jsx# Access restricted screen for 403 user_not_registered
    │   ├── ScrollToTop.jsx           # Resets scroll on PUSH/REPLACE navigation or smooth-scrolls to #hash
    │   ├── GoogleIcon.jsx            # Google SVG brand icon
    │   ├── MfaFlow.jsx               # Second-step MFA enrollment selector & TOTP/SMS verification challenge
    │   ├── MfaManage.jsx             # 2FA settings card: enable, replace, or disable TOTP/SMS
    │   ├── MfaMethodSetup.jsx        # TOTP QR/secret setup & SMS phone entry + 6-digit confirmation
    │   ├── MfaParts.jsx              # Shared MFA UI primitives (MfaScreen, CodeField, PhoneField, DialCodePicker, Cooldown, MfaNotice)
    │   ├── crm/                      # 44 domain CRM components (detailed below)
    │   └── ui/                       # 52 shadcn/Radix UI primitives + responsive Wix/Base44 <Image />
    ├── hooks/
    │   ├── useCurrentUser.js         # Fetches base44.auth.me() and derives isAdmin (user?.role === "admin")
    │   ├── useMeetings.js            # Loads Meeting list (500) + subscribes to realtime WebSocket events; exposes bookedSlots, isSlotTaken, forLead, upsert, remove
    │   ├── useReps.js                # Loads SalesRep list (200) + CRUD (addRep, updateRep, deleteRep, reload)
    │   ├── use-mobile.jsx            # Media-query hook (< 768px)
    │   └── use-size.jsx              # ResizeObserver layout hook for responsive images
    ├── lib/
    │   ├── app-params.js             # Reads VITE_BASE44_* env vars, getAccessToken(), and handles ?clear_access_token=true
    │   ├── AuthContext.jsx           # App-wide auth state: public settings, current user, authError, logout, navigateToLogin
    │   ├── authMfaFlow.js            # In-app MFA session client, PKCE OAuth/SSO launcher, resumeMfa(), finishSignIn()
    │   ├── authMfa.js                # Alternate/legacy platform-hosted MFA handoff helpers (currently unreferenced by pages)
    │   ├── authReturnTo.js           # Open-redirect-safe same-origin ?returnTo= validator + bootstrap param stripper
    │   ├── brand.js                  # VAIS_LOGO CDN URL
    │   ├── communication.js          # Phone normalization, tel:/wa.me/mailto: builders, WhatsApp/Email templates, logActivity(), logLeadChanges()
    │   ├── crmConstants.js           # STAGES, QUOTATION_STATUSES, SOURCES, PRIORITIES, INR formatters, Sunday roll-forward & follow-up bucketing/locking
    │   ├── customerSearch.js         # Multi-field weighted customer search scorer (phone tail, name, company, email, requirements)
    │   ├── leadExport.js             # CSV (UTF-8 BOM), Excel (SpreadsheetML .xls), and jsPDF landscape A4 exporters
    │   ├── leadSync.js               # moveSundayFollowUps() auto-rolls Sunday follow-up dates to Monday in DB on load
    │   ├── meetingSlots.js           # Single source of truth for Mon–Sat 9:00–18:00 45-min slots, status derivation & grouping
    │   ├── PageNotFound.jsx          # 404 screen (shows Admin Note if authenticated user.role === "admin")
    │   ├── query-client.js           # TanStack QueryClient (refetchOnWindowFocus: false, retry: 1)
    │   └── utils.js                  # cn() Tailwind class merger + isIframe flag
    └── utils/
        └── index.ts                  # createPageUrl() helper (currently unreferenced)
```

---

## 3. Application Routing & Navigation

### Top-Level Routes (`src/App.jsx`)

| Path | Component | Access | Purpose |
|---|---|---|---|
| `/login` | `Login` | Public | Email/password sign-in or Google OAuth |
| `/register` | `Register` | Public | Create account + 6-digit email OTP verification or Google OAuth |
| `/forgot-password` | `ForgotPassword` | Public | Request password reset email |
| `/reset-password` | `ResetPassword` | Public (`?token=`) | Set new password using emailed token |
| `/mfa` | `Mfa` | Public / PKCE callback | Complete MFA challenge (`?mfa_code=`) or manage 2FA methods |
| `/` | `Home` (via `ProtectedRoute`) | Authenticated | Full CRM workspace (redirects unauthenticated users to `/login`) |
| `*` | `PageNotFound` | Public | 404 page with role-aware admin hint |

### Internal CRM Views inside `Home.jsx` (`view` state)

Navigation is handled via React state (`view`) switched by `Sidebar` (desktop `md+`) and `MobileNav` (mobile `< md`):

| View Key | Title | Primary Components Rendered | Desktop Inspector (`lg+`) |
|---|---|---|---|
| `pipeline` | Sales Pipeline | `MetricStrip`, `MeetingsWidget` (desktop), `LeadKanban` (desktop) / `MobileStageView` (mobile) | Yes (when `selected` is set) |
| `followups` | Follow-Ups | `MetricStrip`, `FollowUpsView` (grouped Overdue / Today / Next 7 Days / Later) | Yes |
| `meetings` | Meetings | `MeetingsBoard` (6 status sections) + `MeetingScheduler` (month grid + 45-min slot list) | Yes *(fixed)* |
| `leads` | Leads | `MetricStrip`, `LeadsTable` (mobile card list / desktop sticky table) | Yes |
| `reports` | Reports | `ReportsView` (KPI summary, `PipelineAnalytics` charts, follow-up/stage/quotation/rep breakdowns) | No |
| `settings` | Settings | `SettingsView` (Profile, `ChangePasswordCard`, admin-only Sales Team, `TeamAccounts`, `AccountActivityList`, Session Logout) | No |

---

## 4. CRM Component Inventory (`src/components/crm/`)

### Layout, Navigation & Global Controls
- **`Sidebar.jsx`** — Fixed dark-slate desktop icon rail (`VAIS_LOGO`, 6 view tabs with due follow-up count badge, Help button).
- **`MobileNav.jsx`** — Fixed mobile bottom tab bar with safe-area padding and due follow-up badge.
- **`LeadSearchBox.jsx`** — Instant customer lookup dropdown scoring up to 8 matches across mobile tail, name, company, email, and requirement keywords.
- **`MetricStrip.jsx`** — 5 live KPI tiles computed from filtered leads (`Pipeline Value`, `Total Leads`, `Active Leads`, `Follow-Ups Due`, `Win Rate`).
- **`ExportLeadsMenu.jsx`** — Dropdown triggering client-side PDF, Excel (`.xls`), or CSV export of the currently filtered leads.
- **`HelpDialog.jsx`** — Quick usage tips modal.

### Pipeline, Leads & Inspector
- **`LeadKanban.jsx`** — 8-stage `@hello-pangea/dnd` horizontal board with per-stage count and INR value totals.
- **`MobileStageView.jsx`** — Single-stage vertical card list with swipeable stage pill bar on `< md`.
- **`LeadCard.jsx`** — Draggable lead summary card (avatar initials, deal value, stage pill, overdue/today badge, requirements/remarks preview, rep name, compact Call/WhatsApp/Email actions).
- **`LeadsTable.jsx`** — Full lead directory rendering cards on mobile and a scrollable sticky-header table on desktop.
- **`LeadInspector.jsx`** — Right-hand desktop drawer / mobile Vaul `Drawer` for viewing & editing a lead (`Details` & `Activity` tabs, instant rep assignment, schedule/quotation/meetings subcards, contact fields, requirements, admin-only Delete).
- **`LeadScheduleCard.jsx`** — Displays/edits `next_follow_up` (rolling Sundays forward) and `remarks`, locks closed stages (`won`, `completed`, `lost`), and launches `CompleteFollowUpDialog`.
- **`LeadQuotationCard.jsx`** — Displays/edits `quotation_sent`, `quotation_date`, `quotation_amount`, `quotation_status`, and `quotation_details`.
- **`LeadRequirements.jsx`** — Repeatable `{ item, note }` list editor and read-only view.
- **`QuickMobileEdit.jsx`** — Inline modal to add/edit `phone` without entering full edit mode (gated to Admin or assigned rep), logging the change to `ContactLog`.
- **`NewLeadDialog.jsx`** — Lead creation dialog with live 10-digit duplicate phone detection (blocks creation & offers "Open existing customer") and closed-stage follow-up locking.
- **`ImportLeadsDialog.jsx`** — Uploads `.xlsx/.xls/.csv` via `Core.UploadFile`, extracts structured rows via `Core.ExtractDataFromUploadedFile`, previews create vs update counts (deduped by email then phone), and writes via chunked `Lead.bulkCreate` / `Lead.bulkUpdate` (batches of 200).
- **`InspectorField.jsx`** — Consistent uppercase label wrapper for inspector fields.

### Communications, Follow-Ups & Timeline
- **`LeadActions.jsx`** — Quick action buttons (`compact` for cards/table, `full` for inspector): `Call` (logs call + dials `tel:`), `WhatsApp` & `Email` (opens `ComposeDialog`), `Follow-Up` & `Quotation` (scrolls inspector into edit mode).
- **`ComposeDialog.jsx`** — Pre-filled WhatsApp/Email template composer (`{name}`, `{full_name}`, `{company}`, `{rep}`, `{amount}`), opens `wa.me` or `mailto:` synchronously, and logs to `ContactLog`.
- **`ContactTimeline.jsx`** — Chronological per-lead activity feed (`ContactLog.filter`) with manual log creation (`call`, `email`, `meeting`, `sms`, `whatsapp`, `follow_up`, `note`) and deletion.
- **`FollowUpsView.jsx`** — Groups unlocked leads into Overdue, Due Today, Next 7 Days, and Later buckets sorted chronologically.
- **`CompleteFollowUpDialog.jsx`** — Records conversation remarks + interaction type (`ContactLog.create`), updates `remarks`, `last_contact_date`, and pre-fills `next_follow_up` (+3 days rolled off Sunday) on `Lead`.

### Meetings Subsystem
- **`MeetingsWidget.jsx`** — Pipeline header widget showing counters (`Today`, `Due`, `Upcoming`, `Completed`) and top 5 priority meetings with quick `Update` and `View all`.
- **`MeetingsBoard.jsx`** — Full 6-section status board (`Today`, `Upcoming`, `Due / Missed`, `Completed`, `Rescheduled`, `Cancelled`) with `onViewLead` and `UpdateMeetingDialog`.
- **`MeetingScheduler.jsx`** — Calendar + slot-booking view (`MeetingMonthGrid` + `MeetingSlotList` + `BookMeetingDialog`) with database clash check and slot cancellation.
- **`MeetingMonthGrid.jsx`** — Monday-first 6-week calendar blocking Sundays and showing red active-booking count badges per date.
- **`MeetingSlotList.jsx`** — Lists all twelve 45-minute slots (`09:00`–`18:00`) showing Available / Booked / Non-working status with Book/Cancel controls.
- **`MeetingScheduleFields.jsx`** — Reusable Popover `Calendar` (blocks past dates & Sundays) + 45-minute slot picker disabling already-booked and past-today slots.
- **`LeadMeetingsSection.jsx`** — Per-lead active meetings + historical meetings card inside `LeadInspector`, logging schedule/update outcomes to `ContactLog`.
- **`BookMeetingDialog.jsx`**, **`ScheduleMeetingDialog.jsx`**, **`UpdateMeetingDialog.jsx`** — Modals for booking from slot calendar, booking from a lead, and resolving meetings (`completed`, `cancelled`, `rescheduled` with atomic create-then-update, `missed`).
- **`MeetingRow.jsx`**, **`MeetingStatusBadge.jsx`**, **`MeetingCountChips.jsx`** — Shared meeting row and status badge UI.

### Reports, Team & Settings
- **`ReportsView.jsx`** & **`PipelineAnalytics.jsx`** — Pipeline KPIs, Recharts bar chart (deal value by stage), Recharts line chart (cumulative funnel conversion across non-lost stages), follow-up counts, quotation breakdown, and per-rep performance bars.
- **`RepSelect.jsx`** & **`RepsManager.jsx`** — Salesperson picker with inline quick-add (admin only) and full CRUD modal for `SalesRep`.
- **`SettingsView.jsx`** — Account profile, `ChangePasswordCard`, admin sections (`Manage Sales Team`, `TeamAccounts`, `AccountActivityList`), and session logout.
- **`ChangePasswordCard.jsx`** — Self-service password update (`min 8 chars`, must differ from current) + best-effort `AccountActivity` audit log.
- **`TeamAccounts.jsx`** — Admin-only staff account inviter (`base44.users.inviteUser`), registered user list (`User.list`), and one-click password reset trigger (`resetPasswordRequest`) with audit logging.
- **`AccountActivityList.jsx`** — Admin-only audit log showing latest 20 `AccountActivity` records.

---

## 5. Role-Based Access Control (RBAC)

Role resolution happens via `useCurrentUser.js`: `isAdmin = user?.role === "admin"`. All other authenticated accounts are treated as **Staff**.

| Capability | Admin (`role === "admin"`) | Staff (`role !== "admin"`) | Enforced In |
|---|---|---|---|
| View / create / edit leads, follow-ups, meetings, reports | Allowed | Allowed | `Home.jsx` |
| Delete a lead | Allowed | Hidden | `Home.jsx` -> `LeadInspector` (`canDelete={isAdmin}`) |
| Quick-edit lead mobile number (`QuickMobileEdit`) | Any lead | Only leads where `lead.assigned_to === user.full_name` | `LeadInspector.jsx` (`canEditMobile`) |
| Manage Sales Team (`RepsManager` + inline `+` in `RepSelect`) | Allowed | Hidden | `Home.jsx`, `SettingsView.jsx` |
| Invite staff logins / view registered users / trigger resets (`TeamAccounts`) | Allowed | Hidden | `SettingsView.jsx` |
| View Account Activity Log (`AccountActivityList`) | Allowed | Hidden | `SettingsView.jsx` |
| Change own password (`ChangePasswordCard`) & Log out | Allowed | Allowed | `SettingsView.jsx` |
| Admin hint banner on 404 screen | Visible | Hidden | `PageNotFound.jsx` |

---

## 6. Errors Found & Fixed

All build, syntax, lint, config, and functional runtime errors discovered during this audit were fixed prior to generating this documentation:

| # | Severity | File | Error Found | Fix Applied |
|---|---|---|---|---|
| 1 | **Build Blocker** | `postcss.config.js` | Line 1 contained stray text `postcss.config.js`, crashing PostCSS/Vite | Removed stray line 1 |
| 2 | **Build Blocker** | `tailwind.config.js` | Used CommonJS `module.exports` / `require()` inside ESM (`"type": "module"`), causing `ReferenceError: module is not defined` during `npm run build` | Converted to ESM `import tailwindcssAnimate` + `export default` |
| 3 | **Syntax / Lint / TS Blocker** | `src/pages/OAuthConsent.jsx` | File contained only the unparseable text `OAuthConsent.jsx` and was unused/unrouted | Deleted corrupted file |
| 4 | **Critical Runtime API Bug** | `src/components/crm/ImportLeadsDialog.jsx` | Called `base44.integrations.Core.UploadPublicFile({ file })`, which does not exist in Base44 Core (actual endpoint is `UploadFile`), breaking Excel/CSV lead imports | Replaced with `base44.integrations.Core.UploadFile({ file })` |
| 5 | **ESLint Error** | `src/components/crm/MobileStageView.jsx` | Unused import `STAGES` failed `unused-imports/no-unused-imports` | Removed unused `STAGES` import |
| 6 | **ESLint Error** | `src/components/crm/LeadInspector.jsx` | Unused import `Label` failed `unused-imports/no-unused-imports` | Removed unused `Label` import |
| 7 | **Config Bug** | `jsconfig.json` | Missing `"noEmit": true` caused `tsc -p ./jsconfig.json` to attempt emitting `.js` files into `src/` | Added `"noEmit": true` |
| 8 | **Auth Race Bug** | `src/lib/AuthContext.jsx` | `checkAppState()` `catch` blocks did not call `setAuthChecked(true)`, causing `ProtectedRoute` to fire redundant `checkUserAuth()` and overwrite `user_not_registered` errors | Added `setAuthChecked(true)` to both `catch` blocks |
| 9 | **Logout State Bug** | `src/components/crm/SettingsView.jsx` | Called `base44.auth.logout()` directly without updating `AuthContext` state | Switched to `useAuth().logout(false)` so React auth state clears immediately alongside server logout |
| 10 | **Missing Route** | `src/App.jsx` | `src/pages/Mfa.jsx` existed and `authMfaFlow.js` targeted `/mfa`, but no `<Route path="/mfa" />` was registered | Added `<Route path="/mfa" element={<Mfa />} />` |
| 11 | **Broken Desktop UI** | `src/pages/Home.jsx` | Clicking a lead in `MeetingsBoard` on desktop (`>= 1024px`) set `selected`, but `view === "meetings"` did not render `<LeadInspector>` | Added desktop `<LeadInspector>` side pane to `view === "meetings"` |
| 12 | **DnD Visual Bug** | `src/components/crm/LeadCard.jsx` | Checked `snapshot?.dragging` instead of `@hello-pangea/dnd`'s `snapshot?.isDragging`, so drag elevation never triggered | Changed to `snapshot?.isDragging` |
| 13 | **Stale State Bug** | `src/components/crm/LeadInspector.jsx` | `draft` only reset on `[lead?.id]`, showing stale stage/fields if the selected lead was dragged on Kanban | Added sync `useEffect` updating `draft` when `lead` changes while `!editing` |
| 14 | **Status Badge Bug** | `src/components/crm/MeetingsBoard.jsx` | Hardcoded `status="due"` for the Due/Missed section instead of derived status | Switched to `status={meetingStatus(m)}` |
| 15 | **Double-Book Risk** | `src/components/crm/ScheduleMeetingDialog.jsx` | Missing server-side `Meeting.filter(...)` slot-clash check before `Meeting.create(...)` | Added database clash verification before booking |
| 16 | **Unhandled Rejections** | `src/components/crm/ContactTimeline.jsx` | Missing `.catch()` on `ContactLog.filter(...)` and `try/catch` on `ContactLog.delete()` | Added safe error handling on both calls |
| 17 | **Type Safety Bug** | `src/components/crm/FollowUpsView.jsx` | Subtracted `Date` objects directly in `.sort()` (`new Date(a) - new Date(b)`) | Converted to `.getTime()` subtraction |

### Residual Notes
- **`npm run lint`**: Passes with **0 errors**.
- **`npm run build`**: Succeeds cleanly (`dist/` bundle generated with Vite 8).
- **`npm run typecheck` (`tsc -p ./jsconfig.json`)**: Because `src/components/ui/*.jsx` uses untyped JavaScript `React.forwardRef` definitions (generated by shadcn-ui) while `jsconfig.json` enables `"checkJs": true`, TypeScript flags untyped props on shadcn UI wrappers whenever imported by checked `.jsx` pages. All actual runtime/API errors surfaced by `typecheck` (notably `Core.UploadPublicFile` and `Date` arithmetic) were fixed.
- **Unused Legacy Helper**: `src/lib/authMfa.js` and `src/utils/index.ts` are currently not imported anywhere; `src/pages/Mfa.jsx` uses `src/lib/authMfaFlow.js` instead.
- **PWA Manifest**: `index.html` links `<link rel="manifest" href="/manifest.json" />`, which is served by Base44 hosting rather than a local `public/` folder.
