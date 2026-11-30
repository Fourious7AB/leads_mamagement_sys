# Vais CRM — Complete API Endpoints, Request Bodies & Used Responses

> **Related Documentation**
> - [Frontend Architecture & Audit Analysis](./FRONTEND_ANALYSIS.md)
> - [Project Workflows & Sequence Diagrams](./PROJECT_WORKFLOW.md)
> - [Logic & Database Connection Blueprint](./LOGIC_AND_DATABASE_BLUEPRINT.md)

---

## 1. Global Client & Transport Configuration

All SDK requests flow through the singleton client in `src/api/base44Client.js`, created via `createClient()` from `@base44/sdk` (`^0.8.64`):

| Setting | Source | Description |
|---|---|---|
| `appId` | `import.meta.env.VITE_BASE44_APP_ID` | 24-hex Base44 application ID embedded in every `/api/apps/:appId/...` route |
| `token` | `getAccessToken()` (`?access_token=` URL param or `localStorage["base44_access_token"]`) | Bearer JWT applied automatically to Axios & WebSocket connections |
| `functionsVersion` | `import.meta.env.VITE_BASE44_FUNCTIONS_VERSION` | Optional header `Base44-Functions-Version` |
| `serverUrl` | `""` (same-origin) | Axios `baseURL` becomes `"/api"` (proxied by `@base44/vite-plugin` in dev) |
| `appBaseUrl` | `import.meta.env.VITE_BASE44_APP_BASE_URL` | Used for browser redirects (`loginWithProvider`, `logout`, `redirectToLogin`) |

### Automatic Headers Sent by `@base44/sdk` (Axios Client)

Every `base44.*` HTTP request automatically includes:
- `Content-Type: application/json` *(switches to `multipart/form-data` automatically when payload contains a `File` or `FormData`)*
- `Accept: application/json`
- `X-App-Id: <appId>`
- `X-Origin-URL: <window.location.href>`
- `Authorization: Bearer <access_token>` *(when authenticated)* **OR** `X-Base44-Anonymous-Id: <analyticsSessionId>` *(when unauthenticated)*

The SDK response interceptor unwraps `response.data` directly and converts HTTP failures into `Base44Error({ message, status, code, data, originalError })`.

---

## 2. Quick Endpoint Index

| Category | SDK / Call Site | HTTP Method & Path | Auth Required |
|---|---|---|---|
| **Bootstrap** | `base44.app.getPublicSettings()` | `GET /api/apps/public/prod/public-settings/by-id/:appId` | Optional |
| **Bootstrap** | `fetch()` in `authMfaFlow.js` / `authMfa.js` | `GET /api/apps/public/login-info/by-id/:appId` | Public |
| **Auth** | `base44.auth.me()` | `GET /api/apps/:appId/entities/User/me` | Bearer Token |
| **Auth** | `base44.auth.loginViaEmailPassword()` | `POST /api/apps/:appId/auth/login` | Public |
| **Auth** | `base44.auth.register()` | `POST /api/apps/:appId/auth/register` | Public |
| **Auth** | `base44.auth.verifyOtp()` | `POST /api/apps/:appId/auth/verify-otp` | Public |
| **Auth** | `base44.auth.resendOtp()` | `POST /api/apps/:appId/auth/resend-otp` | Public |
| **Auth** | `base44.auth.resetPasswordRequest()` | `POST /api/apps/:appId/auth/reset-password-request` | Public / Admin |
| **Auth** | `base44.auth.resetPassword()` | `POST /api/apps/:appId/auth/reset-password` | Reset Token |
| **Auth** | `base44.auth.changePassword()` | `POST /api/apps/:appId/auth/change-password` | Bearer Token |
| **Auth** | `base44.auth.loginWithProvider()` | `GET {appBaseUrl}/api/apps/auth[/:provider]/login` (browser redirect) | Public |
| **Auth** | `base44.auth.logout()` | `GET {appBaseUrl}/api/apps/auth/logout?from_url=...` (browser redirect) | Cookie / Token |
| **MFA** | `signInToManageMfa()` / `loginWithMfa()` | `POST /api/apps/:appId/auth/login` | Public |
| **MFA** | `resumeMfa()` | `POST /api/apps/:appId/auth/mfa/exchange` | PKCE Verifier |
| **MFA** | `continueMfa()` *(legacy)* | `POST /api/apps/:appId/auth/mfa/handoff` | MFA Session Token |
| **MFA** | `session.verify()` | `POST /api/apps/:appId/auth/mfa/verify` | MFA Session Token |
| **MFA** | `session.sendSignInCode()` | `POST /api/apps/:appId/auth/mfa/resend` | MFA Session Token |
| **MFA** | `session.setupAuthenticator()` | `POST /api/apps/:appId/auth/mfa/totp/setup` | MFA Token |
| **MFA** | `session.confirmAuthenticator()` | `POST /api/apps/:appId/auth/mfa/totp/verify` | MFA Token |
| **MFA** | `session.sendPhoneCode()` / `sendProofCode()` | `POST /api/apps/:appId/auth/mfa/sms/send-code` | MFA Token |
| **MFA** | `session.confirmPhone()` | `POST /api/apps/:appId/auth/mfa/sms/verify` | MFA Token |
| **MFA** | `session.status()` | `GET /api/apps/:appId/auth/mfa/status` | MFA Mgmt Token |
| **MFA** | `session.removeMethod()` | `POST /api/apps/:appId/auth/mfa/disable` | MFA Mgmt Token |
| **MFA** | `session.forgetDevices()` | `POST /api/apps/:appId/auth/mfa/trusted-devices/clear` | MFA Mgmt Token |
| **Users** | `base44.users.inviteUser()` | `POST /api/apps/:appId/runtime/users/invite-user` | Admin Bearer |
| **Users** | `base44.entities.User.list()` | `GET /api/apps/:appId/entities/User` | Admin Bearer |
| **Lead** | `Lead.list` / `create` / `update` / `delete` / `bulkCreate` / `bulkUpdate` | `GET/POST/PUT/DELETE /api/apps/:appId/entities/Lead[/:id|/bulk]` | Bearer Token |
| **ContactLog** | `ContactLog.filter` / `create` / `delete` | `GET/POST/DELETE /api/apps/:appId/entities/ContactLog[/:id]` | Bearer Token |
| **Meeting** | `Meeting.list` / `filter` / `create` / `update` | `GET/POST/PUT /api/apps/:appId/entities/Meeting[/:id]` | Bearer Token |
| **Meeting RT** | `Meeting.subscribe()` | `WSS /ws-user-apps/socket.io/` (Room `entities::appId:Meeting`) | Token / Anon ID |
| **SalesRep** | `SalesRep.list` / `create` / `update` / `delete` | `GET/POST/PUT/DELETE /api/apps/:appId/entities/SalesRep[/:id]` | Bearer Token |
| **Audit** | `AccountActivity.list` / `create` | `GET/POST /api/apps/:appId/entities/AccountActivity` | Bearer Token |
| **Core Files** | `Core.UploadFile()` | `POST /api/apps/:appId/integration-endpoints/Core/UploadFile` | Bearer Token |
| **Core AI** | `Core.ExtractDataFromUploadedFile()` | `POST /api/apps/:appId/integration-endpoints/Core/ExtractDataFromUploadedFile` | Bearer Token |

---

## 3. Detailed Endpoint Specifications

### 3.1 App Bootstrap & Public Login Configuration

#### 1) Get App Public Settings
- **SDK Call**: `base44.app.getPublicSettings()`
- **Underlying HTTP**: `GET /api/apps/public/prod/public-settings/by-id/:appId`
- **Used In**: `src/lib/AuthContext.jsx` (`checkAppState`)
- **What It Does**: Verifies app availability, auth requirements, and access status before mounting protected routes.
- **Needed (Params / Headers / Body)**:
  - Path: `appId`
  - Headers: SDK defaults (`X-App-Id`, `Authorization` if token exists)
  - Request Body: None
- **Received Response & Used Fields**:
  - Stored wholesale in `AuthContext` as `appPublicSettings` (expected shape `{ id, public_settings }`).
  - **Error Response Fields Used**: `appError.status` (`403`), `appError.data?.extra_data?.reason` (`"auth_required"`, `"user_not_registered"`, or other string), `appError.message`.

#### 2) Get Public Login Info
- **Call**: `fetch(\`/api/apps/public/login-info/by-id/${appParams.appId}\`)`
- **Underlying HTTP**: `GET /api/apps/public/login-info/by-id/:appId`
- **Used In**: `src/lib/authMfaFlow.js` (`loadSignInOptions`), `src/components/MfaParts.jsx` (`useAppInfo`), `src/pages/Mfa.jsx`, `src/lib/authMfa.js` (`loginWithSocial`)
- **What It Does**: Fetches app name, organization ID, enabled OAuth/SSO/password login providers, and whether MFA policy is `"required"`.
- **Needed**: Path `appId`; no auth header or body.
- **Received Response & Used Fields**:
  ```json
  {
    "name": "string (used in Mfa.jsx & MfaFlow.jsx headings)",
    "organization_id": "string | null (used for workspace SSO path)",
    "auth_config": {
      "mfa_policy": "'required' | 'optional' | 'disabled' (used to branch MFA redirect)",
      "enable_google_login": "boolean (defaults true when nullish)",
      "enable_microsoft_login": "boolean",
      "enable_facebook_login": "boolean",
      "enable_apple_login": "boolean",
      "enable_sso_login": "boolean",
      "use_workspace_sso": "boolean",
      "enable_username_password": "boolean"
    }
  }
  ```

---

### 3.2 Authentication & Password Management (`base44.auth.*`)

#### 3) Get Current Authenticated User
- **SDK Call**: `base44.auth.me()` *(deduplicates concurrent in-flight calls via `pendingMe` inside SDK)*
- **Underlying HTTP**: `GET /api/apps/:appId/entities/User/me`
- **Used In**: `AuthContext.jsx`, `useCurrentUser.js`, `PageNotFound.jsx`, `SettingsView.jsx`, `ChangePasswordCard.jsx`, `TeamAccounts.jsx`, `MeetingScheduler.jsx`, `ScheduleMeetingDialog.jsx`, `UpdateMeetingDialog.jsx`
- **What It Does**: Resolves the signed-in user's profile and role. Auto-clears stored token on `401`.
- **Needed**: Header `Authorization: Bearer <token>`, Path `appId`; no body.
- **Received Response & Actually Used Fields**:
  ```json
  {
    "id": "string (used by ChangePasswordCard as userId)",
    "full_name": "string (used in SettingsView, LeadInspector mobile-edit permission, Meeting.booked_by)",
    "email": "string (used in SettingsView, AccountActivity actor/target)",
    "role": "'admin' | 'user' (used for isAdmin gating, PageNotFound admin note, AccountActivity actor_role)"
  }
  ```

#### 4) Email & Password Login
- **SDK Call**: `base44.auth.loginViaEmailPassword(email, password)`
- **Underlying HTTP**: `POST /api/apps/:appId/auth/login`
- **Used In**: `src/pages/Login.jsx`
- **What It Does**: Authenticates email/password credentials, persists `access_token` into `localStorage` (`base44_access_token` & `token`), and sets the Axios `Authorization` header.
- **Needed Request Body**:
  ```json
  {
    "email": "string (required)",
    "password": "string (required)"
  }
  ```
- **Received Response & Used Fields**:
  - SDK extracts `access_token` (saved via `setToken`) and `user`.
  - `Login.jsx` ignores the returned object and navigates to `safeReturnTo()` via `window.location.href`.
  - On error, `Login.jsx` displays `err.message`.

#### 5) Register Account
- **SDK Call**: `base44.auth.register({ email, password })`
- **Underlying HTTP**: `POST /api/apps/:appId/auth/register`
- **Used In**: `src/pages/Register.jsx`
- **What It Does**: Creates a pending user account and triggers a 6-digit email OTP verification code.
- **Needed Request Body**:
  ```json
  {
    "email": "string (required)",
    "password": "string (required, client confirms match with confirmPassword)"
  }
  ```
- **Received Response & Used Fields**: Return value is not read; HTTP 2xx transitions UI to `showOtp = true`. On error, `err.message` is rendered.

#### 6) Verify Registration OTP
- **SDK Call**: `base44.auth.verifyOtp({ email, otpCode })`
- **Underlying HTTP**: `POST /api/apps/:appId/auth/verify-otp`
- **Used In**: `src/pages/Register.jsx`
- **What It Does**: Validates the 6-digit registration OTP and activates the account.
- **Needed Request Body** *(SDK maps `otpCode` -> `otp_code`)*:
  ```json
  {
    "email": "string (required)",
    "otp_code": "string (6 digits)"
  }
  ```
- **Received Response & Used Fields**:
  - `result?.access_token` — if present, passed to `base44.auth.setToken(result.access_token)`, then redirects to `safeReturnTo()`.

#### 7) Resend Registration OTP
- **SDK Call**: `base44.auth.resendOtp(email)`
- **Underlying HTTP**: `POST /api/apps/:appId/auth/resend-otp`
- **Used In**: `src/pages/Register.jsx`
- **What It Does**: Sends a fresh verification OTP to the user's email.
- **Needed Request Body**: `{ "email": "string" }`
- **Received Response & Used Fields**: Response ignored; success shows toast `"Code sent"`.

#### 8) Request Password Reset Email
- **SDK Call**: `base44.auth.resetPasswordRequest(email)`
- **Underlying HTTP**: `POST /api/apps/:appId/auth/reset-password-request`
- **Used In**: `src/pages/ForgotPassword.jsx` (self-service), `src/components/crm/TeamAccounts.jsx` (admin triggering reset for staff)
- **What It Does**: Emails a password reset link containing `?token=...` to the specified email.
- **Needed Request Body**: `{ "email": "string" }`
- **Received Response & Used Fields**:
  - `ForgotPassword.jsx`: Ignores response & errors intentionally (prevents email enumeration), sets `sent = true`.
  - `TeamAccounts.jsx`: Shows success toast and writes `AccountActivity` audit record; on error shows `e?.message`.

#### 9) Complete Password Reset
- **SDK Call**: `base44.auth.resetPassword({ resetToken, newPassword })`
- **Underlying HTTP**: `POST /api/apps/:appId/auth/reset-password`
- **Used In**: `src/pages/ResetPassword.jsx`
- **What It Does**: Resets the user's password using the `?token=` query parameter from the reset link.
- **Needed Request Body** *(SDK maps camelCase -> snake_case)*:
  ```json
  {
    "reset_token": "string (from URL ?token=)",
    "new_password": "string (confirmed against confirmPassword)"
  }
  ```
- **Received Response & Used Fields**: Return payload unused; HTTP 2xx redirects to `/login`.

#### 10) Change Own Password
- **SDK Call**: `base44.auth.changePassword({ userId, currentPassword, newPassword })`
- **Underlying HTTP**: `POST /api/apps/:appId/auth/change-password`
- **Used In**: `src/components/crm/ChangePasswordCard.jsx`
- **What It Does**: Changes the signed-in user's password (after client checks `newPassword.length >= 8`, matches confirmation, and differs from `currentPassword`).
- **Needed Headers & Request Body**:
  - Header: `Authorization: Bearer <token>`
  ```json
  {
    "user_id": "string (from base44.auth.me().id)",
    "current_password": "string",
    "new_password": "string (min 8 chars)"
  }
  ```
- **Received Response & Used Fields**: Return payload unused; HTTP 2xx resets form, displays confirmation + toast, and creates an `AccountActivity` log.

#### 11) OAuth / Social Provider Login Redirect
- **SDK Call**: `base44.auth.loginWithProvider(provider, fromUrl)`
- **Underlying HTTP (Browser Redirect / Popup if iframe)**:
  - Google: `GET {appBaseUrl}/api/apps/auth/login?app_id=:appId&from_url=:encodedReturnUrl`
  - Other social (`microsoft`, `facebook`, `apple`): `GET {appBaseUrl}/api/apps/auth/:provider/login?app_id=:appId&from_url=:encodedReturnUrl`
  - Enterprise SSO: `GET {appBaseUrl}/api/apps/:appId/auth/sso/login?app_id=:appId&from_url=:encodedReturnUrl`
  - *(If inside an iframe, appends `&popup_origin=:origin` and waits for `window.postMessage({ access_token, is_new_user })`.)*
- **Used In**: `Login.jsx`, `Register.jsx`, `authMfaFlow.js`, `authMfa.js`
- **Response**: Redirects back to `from_url` with `?access_token=...` (captured and stripped by `getAccessToken()` on boot).

#### 12) Server-Side Logout Redirect
- **SDK Call**: `base44.auth.logout(redirectUrl?)` (invoked via `AuthContext.logout`)
- **Underlying HTTP (Browser Redirect)**: `GET {appBaseUrl}/api/apps/auth/logout?from_url=:encodedUrl`
- **Used In**: `src/lib/AuthContext.jsx`, `src/components/crm/SettingsView.jsx`
- **What It Does**: Clears Axios `Authorization` header, clears `localStorage` keys (`base44_access_token`, `token`), resets `AuthContext` (`user = null`, `isAuthenticated = false`), and redirects to server logout to invalidate HTTP-only cookies.

---

### 3.3 Multi-Factor Authentication (MFA) & SSO Endpoints (`src/lib/authMfaFlow.js` & `src/lib/authMfa.js`)

All MFA fetch calls include `credentials: "include"`, `Content-Type: application/json`, and when a token is passed, `Authorization: Bearer <mfa_session_token | mfa_management_token>`. Non-2xx responses parse `result.error?.message || result.detail`, `response.status`, and `Retry-After` header into `MfaError` (`mustSignInAgain === (status === 401)`).

| Operation | Method & Path | Auth / Headers | Request Body | Used Response Fields |
|---|---|---|---|---|
| **Sign in to Manage MFA** (`signInToManageMfa`) | `POST /api/apps/:appId/auth/login` | Header `X-App-Mfa-Action: manage` | `{ "email": "string", "password": "string" }` | `mfa_session_token`, `next_step` (`"enroll"` \| `"verify"`), `mfa_methods` (`["totp"|"sms"]`), `phone_hint` |
| **PKCE Code Exchange** (`resumeMfa` on `/mfa?mfa_code=`) | `POST /api/apps/:appId/auth/mfa/exchange` | None (uses `sessionStorage["app-mfa-pkce:<appId>"]`) | `{ "code": "string", "code_verifier": "string" }` | `access_token` (if remembered device -> `setToken` + `finishSignIn`), or challenge (`mfa_session_token`, `next_step`, `mfa_methods`, `phone_hint`) |
| **Verify MFA Code** (`session.verify`) | `POST /api/apps/:appId/auth/mfa/verify` | `Bearer <mfa_session_token>` | `{ "code": "string (6 digits)", "method": "'totp' \| 'sms'", "remember_device": "boolean" }` | `access_token` (sign-in complete -> `setToken`), `mfa_management_token` (rotates grant & enters `<MfaManage>`) |
| **Resend SMS Sign-In Code** (`session.sendSignInCode`) | `POST /api/apps/:appId/auth/mfa/resend` | `Bearer <mfa_session_token>` | *(none)* | `mfa_management_token` / `access_token` if returned (triggers 60s cooldown) |
| **TOTP Setup** (`session.setupAuthenticator`) | `POST /api/apps/:appId/auth/mfa/totp/setup` | `Bearer <mfa_token>` | `{}` | `qr_code` (image src on desktop), `secret_formatted` (manual copy key on mobile/desktop), `mfa_management_token` (if rotated) |
| **TOTP Confirm** (`session.confirmAuthenticator`) | `POST /api/apps/:appId/auth/mfa/totp/verify` | `Bearer <mfa_token>` | `{ "code": "string (6 digits)", "remember_device": "boolean (default false)" }` | `access_token` or `mfa_management_token` |
| **Send SMS Setup / Proof Code** (`sendPhoneCode` / `sendProofCode`) | `POST /api/apps/:appId/auth/mfa/sms/send-code` | `Bearer <mfa_token>` | `{ "phone_number": "E.164 string (or '' for proof code)" }` | Truthy HTTP 200 (advances to 6-digit code step & 30s cooldown); `mfa_management_token` if rotated |
| **Confirm SMS Phone** (`session.confirmPhone`) | `POST /api/apps/:appId/auth/mfa/sms/verify` | `Bearer <mfa_token>` | `{ "code": "string (6 digits)", "remember_device": "boolean (default false)" }` | `access_token` or `mfa_management_token` |
| **Get Enrolled Methods** (`session.status`) | `GET /api/apps/:appId/auth/mfa/status` | `Bearer <mfa_management_token>` | *(none)* | `methods` (`string[]`, e.g. `["totp", "sms"]`), `phone_hint` (`string`) |
| **Disable Factor** (`session.removeMethod`) | `POST /api/apps/:appId/auth/mfa/disable` | `Bearer <mfa_management_token>` | `{ "method": "'totp'\|'sms'", "code": "string", "verification_method": "'totp'\|'sms'" }` | `mfa_management_token` (if rotated); triggers status reload |
| **Clear Trusted Devices** (`session.forgetDevices` — helper) | `POST /api/apps/:appId/auth/mfa/trusted-devices/clear` | `Bearer <mfa_management_token>` | `{ "code": "string", "method": "'totp'\|'sms'" }` | `mfa_management_token` (if rotated) |
| **Provider / SSO Start with PKCE** (`signInWithProvider`) | Browser Redirect to `/api/apps/auth[/:provider]/login`, `/api/apps/:appId/auth/sso/login`, `/api/apps/:orgId/:appId/auth/sso/login`, or `/auth/mfa` (in-app browsers) | Query params: `from_url`, `app_id`, `app_mfa_action=manage` (optional), `app_mfa_code_challenge`, `app_mfa_return=/mfa` | *(query string)* | Redirects back to `/mfa?mfa_code=...` |
| **Legacy Handoff** (`authMfa.js` — currently unused) | `POST /api/apps/:appId/auth/mfa/handoff` | `Bearer <mfa_session_token>` | `{ "code_challenge": "string" }` | `{ "code": "string" }` -> redirects to `/auth/mfa` |

---

### 3.4 User Administration (`base44.users.*` & `User` Entity)

#### 13) List Registered Accounts
- **SDK Call**: `base44.entities.User.list()`
- **Underlying HTTP**: `GET /api/apps/:appId/entities/User`
- **Used In**: `src/components/crm/TeamAccounts.jsx` (Admin only)
- **What It Does**: Fetches all registered CRM user accounts to display role badges and password-reset buttons.
- **Needed**: Admin `Authorization: Bearer <token>`, no query params or body.
- **Received Response & Used Fields** (`Array<User>`):
  - `id` — list key & `resettingId` state tracker
  - `full_name` — primary display label
  - `email` — subtitle, fallback display label, and target for `resetPasswordRequest`
  - `role` — renders `"Admin"` (`role === "admin"`) vs `"Staff"` badge

#### 14) Invite Staff / Admin User
- **SDK Call**: `base44.users.inviteUser(user_email, role)`
- **Underlying HTTP**: `POST /api/apps/:appId/runtime/users/invite-user`
- **Used In**: `src/components/crm/TeamAccounts.jsx` (Admin only)
- **What It Does**: Sends an email login invitation with either `"user"` (Staff) or `"admin"` (Admin) access level.
- **Needed Request Body**:
  ```json
  {
    "user_email": "string (trimmed email)",
    "role": "'user' | 'admin'"
  }
  ```
- **Received Response & Used Fields**: Return payload unused; success clears input, shows toast, logs `AccountActivity`, and reloads `User.list()`.

---

### 3.5 CRM Entity Endpoints (`base44.entities.*`)

#### A. `Lead` Entity (`/api/apps/:appId/entities/Lead`)

| SDK Method | HTTP Method & Path | Call Sites | Purpose | Request Params / Body | Received & Actually Used Response Fields |
|---|---|---|---|---|---|
| `Lead.list("-updated_date", 200)` | `GET /api/apps/:appId/entities/Lead?sort=-updated_date&limit=200` | `Home.jsx` (`loadLeads`, `refreshLeads`) | Loads up to 200 most recently updated leads into app state (then runs `moveSundayFollowUps` on initial load). | Query: `sort=-updated_date`, `limit=200` | Array of Lead records; used fields: `id`, `name`, `company`, `email`, `phone`, `alt_phone`, `stage`, `value`, `assigned_to`, `source`, `priority`, `next_follow_up`, `last_contact_date`, `remarks`, `notes`, `requirements` (`[{ item, note }]`), `quotation_sent`, `quotation_date`, `quotation_amount`, `quotation_status`, `quotation_details` |
| `Lead.create(data)` | `POST /api/apps/:appId/entities/Lead` | `Home.jsx` (`handleCreate` via `NewLeadDialog`) | Creates a new lead record. | JSON body: `{ name, company, email, phone, alt_phone, stage, value, assigned_to, source, priority, notes, next_follow_up, remarks, quotation_status, requirements }` | Returned `created` Lead object prepended to `leads` state; `created.name` shown in toast, `created.id` used across UI |
| `Lead.update(id, payload)` | `PUT /api/apps/:appId/entities/Lead/:id` | `Home.jsx` (`handleUpdate`, `handleStageChange`, `handleAssign`), `leadSync.js`, `CompleteFollowUpDialog.jsx`, `QuickMobileEdit.jsx` | Updates full lead draft, stage move (clearing `next_follow_up` on `won`/`completed`), rep assignment, Sunday follow-up roll-forward, follow-up completion, or quick mobile edit. | Path: `id`. Body (varies by caller):<br>- Full edit: entire draft with normalized `next_follow_up`<br>- Stage move: `{ stage }` or `{ stage, next_follow_up: "" }`<br>- Assign: `{ assigned_to }`<br>- Sunday sync: `{ next_follow_up }`<br>- Follow-up complete: `{ remarks, next_follow_up, last_contact_date }`<br>- Quick mobile: `{ phone }` | Returned `saved` Lead object replaces item in `leads` & `selected` state (`saved.id`, `saved.name`, plus all fields for `logLeadChanges` diff & UI re-render) |
| `Lead.delete(id)` | `DELETE /api/apps/:appId/entities/Lead/:id` | `Home.jsx` (`handleDelete`, Admin only) | Permanently deletes a lead. | Path: `id` | Unused; removes `lead.id` from `leads` and closes inspector/drawer |
| `Lead.bulkCreate(batch)` | `POST /api/apps/:appId/entities/Lead/bulk` | `ImportLeadsDialog.jsx` (`runImport`, chunks of 200) | Bulk-inserts newly imported spreadsheet rows. | JSON array of up to 200 objects: `[{ name, company, email, phone, stage, value, assigned_to, source, priority, next_follow_up, remarks, notes }]` | Unused; dialog counts `creates.length` and triggers `loadLeads()` |
| `Lead.bulkUpdate(batch)` | `PUT /api/apps/:appId/entities/Lead/bulk` | `ImportLeadsDialog.jsx` (`runImport`, chunks of 200) | Bulk-updates matched existing leads (matched by email or phone digits) in chunks of 200. | JSON array of up to 200 objects: `[{ id, name, company, email, phone, stage, value, assigned_to, source, priority, next_follow_up, remarks, notes }]` | Unused; dialog counts `updates.length` and triggers `loadLeads()` |

---

#### B. `ContactLog` Entity (`/api/apps/:appId/entities/ContactLog`)

| SDK Method | HTTP Method & Path | Call Sites | Purpose | Request Params / Body | Received & Actually Used Response Fields |
|---|---|---|---|---|---|
| `ContactLog.filter({ lead_id }, "-occurred_at", 100)` | `GET /api/apps/:appId/entities/ContactLog?q={"lead_id":"..."}&sort=-occurred_at&limit=100` | `ContactTimeline.jsx` | Loads up to 100 timeline activities for the inspected lead. | Query: `q={"lead_id":"<id>"}`, `sort=-occurred_at`, `limit=100` | Array of ContactLog records; used fields: `id`, `type` (`call\|email\|meeting\|sms\|whatsapp\|follow_up\|note`), `occurred_at`, `summary`, `logged_by` |
| `ContactLog.create(data)` | `POST /api/apps/:appId/entities/ContactLog` | `communication.js` (`logActivity` -> used by `Home`, `LeadInspector`, `LeadActions`, `ComposeDialog`, `LeadMeetingsSection`, `QuickMobileEdit`), `ContactTimeline.jsx`, `CompleteFollowUpDialog.jsx` | Logs a call, WhatsApp, email, meeting, follow-up outcome, stage change, or field edit to the lead's history. | JSON body: `{ "lead_id": "string", "type": "call\|email\|meeting\|sms\|whatsapp\|follow_up\|note", "summary": "string", "occurred_at": "YYYY-MM-DD", "logged_by": "string" }` | In `ContactTimeline.jsx`, returned `created` record is prepended directly to `logs` (`id`, `type`, `occurred_at`, `summary`, `logged_by`). Other callers await completion and increment `activityKey` to refetch. |
| `ContactLog.delete(id)` | `DELETE /api/apps/:appId/entities/ContactLog/:id` | `ContactTimeline.jsx` (`remove`) | Deletes a single timeline entry. | Path: `id` | Unused; filters `id` out of local `logs` state |

---

#### C. `Meeting` Entity (`/api/apps/:appId/entities/Meeting` + WebSocket)

| SDK Method | Transport & Path | Call Sites | Purpose | Request Params / Body | Received & Actually Used Response Fields |
|---|---|---|---|---|---|
| `Meeting.list("-date", 500)` | `GET /api/apps/:appId/entities/Meeting?sort=-date&limit=500` | `useMeetings.js` (used by `MeetingsWidget`, `MeetingsBoard`, `MeetingScheduler`, `LeadMeetingsSection`) | Loads up to 500 meetings sorted newest date first. | Query: `sort=-date`, `limit=500` | Array of Meeting records; used fields: `id`, `lead_id`, `lead_name`, `company`, `date` (`YYYY-MM-DD`), `slot_key` (`HH:mm-HH:mm`), `start_time`, `end_time`, `agenda`, `status` (`booked\|completed\|cancelled\|rescheduled\|missed`), `remarks`, `booked_by`, `rescheduled_from_id`, `created_date`, `updated_date` |
| `Meeting.subscribe(cb)` | `WSS /ws-user-apps/socket.io/?app_id=:appId&token=:token` (emits `join` room `entities::appId:Meeting`, listens for `update_model`) | `useMeetings.js` | Keeps booked slots and meeting boards synchronized in real time across users/views. | Handshake query: `app_id`, `token` (or `anonymous_id`). Room: `entities:<appId>:Meeting` | Event payload `{ type: "create" \| "update" \| "delete", id: string, data?: MeetingRecord }`. Replaces/inserts `event.data` by `event.id`, or removes on `delete`. |
| `Meeting.filter({ date, slot_key, status })` | `GET /api/apps/:appId/entities/Meeting?q={"date":"...","slot_key":"...","status":"booked"}` | `MeetingScheduler.jsx`, `ScheduleMeetingDialog.jsx` *(fixed)*, `UpdateMeetingDialog.jsx` | Server-side double-booking clash guard immediately before creating a booked slot. | Query `q`: `{ "date": "YYYY-MM-DD", "slot_key": "HH:mm-HH:mm", "status": "booked" }` | Array length (`clash.length > 0` blocks booking and displays destructive toast) |
| `Meeting.create(data)` | `POST /api/apps/:appId/entities/Meeting` | `MeetingScheduler.jsx`, `ScheduleMeetingDialog.jsx`, `UpdateMeetingDialog.jsx` (reschedule) | Books a new 45-minute meeting slot. | JSON body: `{ lead_id, lead_name, company, date, slot_key, start_time, end_time, agenda, booked_by, status: "booked", rescheduled_from_id? }` | Returned `created` Meeting record merged into `useMeetings` via `upsert(created)` and used to compose `ContactLog` summary (`date`, `start_time`, `end_time`, `rescheduled_from_id`) |
| `Meeting.update(id, patch)` | `PUT /api/apps/:appId/entities/Meeting/:id` | `MeetingScheduler.jsx` (cancel), `UpdateMeetingDialog.jsx` (complete, cancel, miss, reschedule-old) | Releases a slot or records meeting outcome. | Path: `id`. Body:<br>- Cancel from scheduler: `{ status: "cancelled" }`<br>- Complete: `{ status: "completed", remarks, completed_at }`<br>- Cancel/Miss from dialog: `{ status, remarks }`<br>- Mark old rescheduled: `{ status: "rescheduled", previous_date, previous_slot_key, remarks }` | Returned `updated` Meeting record merged via `upsert()` and used for `ContactLog` summary (`status`, `date`) |

---

#### D. `SalesRep` Entity (`/api/apps/:appId/entities/SalesRep`)

| SDK Method | HTTP Method & Path | Call Sites | Purpose | Request Params / Body | Received & Actually Used Response Fields |
|---|---|---|---|---|---|
| `SalesRep.list("name", 200)` | `GET /api/apps/:appId/entities/SalesRep?sort=name&limit=200` | `useReps.js` (used by `Home.jsx` -> `RepSelect`, `RepsManager`) | Loads up to 200 salespeople sorted alphabetically. | Query: `sort=name`, `limit=200` | Array of SalesRep records; used fields: `id`, `name`, `role`, `email`, `phone` |
| `SalesRep.create({ active: true, ...data })` | `POST /api/apps/:appId/entities/SalesRep` | `useReps.js` (`addRep` via `RepsManager` or `RepSelect` inline add) | Adds a salesperson to the assignable team list. | JSON body: `{ active: true, name, role?, email?, phone? }` | Returned `created` SalesRep appended & alpha-sorted in `reps` state |
| `SalesRep.update(id, data)` | `PUT /api/apps/:appId/entities/SalesRep/:id` | `useReps.js` (`updateRep` via `RepsManager`) | Edits an existing salesperson's name, role, email, or phone. | Path: `id`. Body: `{ ...draft }` (`name`, `role`, `email`, `phone`, etc.) | Returned `saved` SalesRep replaces item in `reps` state |
| `SalesRep.delete(id)` | `DELETE /api/apps/:appId/entities/SalesRep/:id` | `useReps.js` (`deleteRep` via `RepsManager`) | Removes a salesperson record. | Path: `id` | Unused; removes `id` from local `reps` state |

---

#### E. `AccountActivity` Entity (`/api/apps/:appId/entities/AccountActivity`)

| SDK Method | HTTP Method & Path | Call Sites | Purpose | Request Params / Body | Received & Actually Used Response Fields |
|---|---|---|---|---|---|
| `AccountActivity.list("-created_date", 20)` | `GET /api/apps/:appId/entities/AccountActivity?sort=-created_date&limit=20` | `AccountActivityList.jsx` (Admin only in `SettingsView`) | Displays the 20 most recent credential & access audit entries. | Query: `sort=-created_date`, `limit=20` | Array of AccountActivity records; used fields: `id`, `action`, `created_date`, `detail`, `actor` |
| `AccountActivity.create(data)` | `POST /api/apps/:appId/entities/AccountActivity` | `ChangePasswordCard.jsx`, `TeamAccounts.jsx` | Best-effort audit logging of password changes, staff invitations, and password reset requests. | JSON body: `{ "action": "string", "actor": "string (email)", "actor_role": "string", "target": "string (email)", "detail": "string" }` | Unused (wrapped in best-effort `try/catch`) |

---

### 3.6 Base44 Core Integrations (`base44.integrations.Core.*`)

#### 15) Upload File to Public Storage
- **SDK Call**: `base44.integrations.Core.UploadFile({ file })` *(fixed from invalid `UploadPublicFile`)*
- **Underlying HTTP**: `POST /api/apps/:appId/integration-endpoints/Core/UploadFile`
- **Used In**: `src/components/crm/ImportLeadsDialog.jsx` (`pickFile`)
- **What It Does**: Uploads a user-selected `.xlsx`, `.xls`, or `.csv` file to Base44 public storage and returns a retrievable URL for extraction.
- **Needed Headers & Request Body**:
  - Header: `Content-Type: multipart/form-data`, `Authorization: Bearer <token>`
  - FormData field: `file` (`File` binary + filename)
- **Received Response & Used Fields**:
  ```json
  {
    "file_url": "string (passed immediately to ExtractDataFromUploadedFile)"
  }
  ```

#### 16) Extract Structured Lead Data from Uploaded File
- **SDK Call**: `base44.integrations.Core.ExtractDataFromUploadedFile({ file_url, json_schema })`
- **Underlying HTTP**: `POST /api/apps/:appId/integration-endpoints/Core/ExtractDataFromUploadedFile`
- **Used In**: `src/components/crm/ImportLeadsDialog.jsx` (`pickFile`)
- **What It Does**: Uses Base44's server-side AI/parser extractor to map arbitrary spreadsheet headers into structured lead objects matching `SHEET_SCHEMA`.
- **Needed Request Body**:
  ```json
  {
    "file_url": "string (from Core.UploadFile)",
    "json_schema": {
      "type": "object",
      "required": ["leads"],
      "properties": {
        "leads": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": { "type": "string" },
              "company": { "type": "string" },
              "email": { "type": "string" },
              "phone": { "type": "string" },
              "stage": { "type": "string" },
              "value": { "type": "number" },
              "assigned_to": { "type": "string" },
              "source": { "type": "string" },
              "priority": { "type": "string" },
              "next_follow_up": { "type": "string" },
              "remarks": { "type": "string" },
              "notes": { "type": "string" }
            }
          }
        }
      }
    }
  }
  ```
- **Received Response & Used Fields**:
  ```json
  {
    "status": "'success' | 'error' (must equal 'success', else throws details)",
    "details": "string (used as fallback error message)",
    "output": "LeadRow[] | { leads: LeadRow[] } (normalized & filtered to rows with non-empty name)"
  }
  ```

---

### 3.7 External Deep Links & Media URLs (Non-API)

| Target | Constructed In | Format |
|---|---|---|
| Outbound Phone Dialer | `communication.js` -> `LeadActions.jsx` | `tel:<digitsOnly>` |
| WhatsApp Web / App | `communication.js` -> `ComposeDialog.jsx` | `https://wa.me/<digitsOnly>?text=<encodedMessage>` |
| Mail Client | `communication.js` -> `ComposeDialog.jsx` | `mailto:<email>?subject=<encoded>&body=<encoded>` |
| Brand Logo CDN | `src/lib/brand.js` | `https://base44.app/api/apps/6ab9f1da14963fda8e6000f7/files/mp/public/6ab9f1da14963fda8e6000f7/3d5b17c28_vais-logo.png` |
| Wix / Base44 Media Resizing | `src/components/ui/image-helpers.js` | `https://media.base44.com/images/public/.../v1/(fill\|fit)/.../file.webp` |

---

## 4. Frontend-Observed Entity Field Reference

Every entity field read or written by the frontend across all components:

| Entity | System / Auto Fields Used | Application Fields Read & Written |
|---|---|---|
| **`Lead`** | `id`, `updated_date` (sort) | `name`, `company`, `email`, `phone`, `alt_phone`, `stage` (`new\|contacted\|follow_up\|quotation_sent\|negotiation\|won\|completed\|lost`), `value` (number, INR), `assigned_to`, `source`, `priority` (`low\|medium\|high`), `next_follow_up` (`YYYY-MM-DDTHH:mm` or `""`), `last_contact_date` (`YYYY-MM-DD`), `remarks`, `notes`, `requirements` (`Array<{ item, note }>`), `quotation_sent` (boolean), `quotation_date` (`YYYY-MM-DD`), `quotation_amount` (number), `quotation_status` (`draft\|sent\|viewed\|accepted\|rejected\|expired`), `quotation_details` |
| **`Meeting`** | `id`, `created_date`, `updated_date` | `lead_id`, `lead_name`, `company`, `date` (`YYYY-MM-DD`), `slot_key` (`HH:mm-HH:mm`), `start_time` (`HH:mm`), `end_time` (`HH:mm`), `agenda`, `status` (`booked\|completed\|cancelled\|rescheduled\|missed`), `remarks`, `booked_by`, `completed_at` (ISO timestamp), `rescheduled_from_id`, `previous_date`, `previous_slot_key` |
| **`ContactLog`** | `id` | `lead_id`, `type` (`call\|email\|meeting\|sms\|whatsapp\|follow_up\|note`), `summary`, `occurred_at` (`YYYY-MM-DD`), `logged_by` |
| **`SalesRep`** | `id` | `name`, `role`, `email`, `phone`, `active` (boolean) |
| **`AccountActivity`** | `id`, `created_date` | `action`, `actor`, `actor_role`, `target`, `detail` |
| **`User`** | `id` | `full_name`, `email`, `role` (`admin\|user`) |
