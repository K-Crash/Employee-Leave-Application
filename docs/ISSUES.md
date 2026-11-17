# GitHub Issue Tracker — Milestone & Member Breakdown (`ISSUES.md`)

Ready-to-create GitHub Issues grouped by milestone, assigned team member (**Espineli**, **Viray**, **Marayag**), labels, and acceptance criteria.

---

## Milestone 1 — Proposal, User Needs, Scope, Wireframe, and GitHub Repository
**Target Date:** Nov 11, 2026 · **Lead:** Espineli

### Issue #1: Define Project Proposal, Scope, Entities & Workflow Diagram
- **Assignee:** Espineli
- **Labels:** `docs`, `planning`
- **Acceptance Criteria:**
  - [x] Document problem statement, target users (Professors, Instructors, Staff, Administrator), and 5+ project objectives in `docs/PROPOSAL.md`.
  - [x] Define in-scope vs. out-of-scope features and data entities (`users`, `leave_types`, `leave_applications`, `activity_logs`).
  - [x] Create Mermaid workflow diagram in `docs/WORKFLOW.md` and desktop/mobile wireframes in `docs/wireframes/`.

### Issue #2: Initialize GitHub Repository, Templates & Monorepo Scripts
- **Assignee:** Espineli
- **Labels:** `chore`, `docs`
- **Acceptance Criteria:**
  - [x] Configure `.gitignore` (excluding `node_modules`, `.env`, `server/uploads/*`, `dist`).
  - [x] Add `.env.example` in both `server/` and `client/`.
  - [x] Add `.github/ISSUE_TEMPLATE/` and `.github/pull_request_template.md`.
  - [x] Configure root `package.json` with `concurrently` scripts (`install:all`, `dev`, `build`, `start`, `seed`, `test`).

---

## Milestone 2 — React Components, Core Views, and Routing
**Target Date:** Nov 17, 2026 · **Lead:** Viray

### Issue #3: Implement CvSU Green Design Tokens, Responsive Header/Footer & Mobile Drawer
- **Assignee:** Viray
- **Labels:** `frontend`, `style`
- **Acceptance Criteria:**
  - [x] Define CSS custom properties in `client/src/styles/tokens.css` matching official CvSU Green (`#075a2b`) and Gold (`#f2b705`).
  - [x] Build `AppHeader`, `MobileNav` (accessible hamburger drawer closing on route change and `Escape`), `AppFooter`, and `CvsuSeal` with SVG fallback.
  - [x] Ensure all interactive controls meet ≥ 44×44 px touch targets.

### Issue #4: Build Reusable Prop-Driven UI Components & State Indicators
- **Assignee:** Viray
- **Labels:** `frontend`
- **Acceptance Criteria:**
  - [x] Build `Button`, `Input`, `Select`, `Textarea`, `FileInput`, `FormField`, `Card`, `StatCard`, `StatusBadge` (icon + text), `ConfirmDialog`, `Pagination`, `ResponsiveTable`.
  - [x] Build `LoadingState`, `EmptyState`, and `ErrorState` components used across all data views.
  - [x] Zero direct DOM manipulation (`no document.getElementById`, `querySelector`, or `innerHTML`).

### Issue #5: Configure React Router v6, Route Guards & Core Page Views
- **Assignee:** Viray
- **Labels:** `frontend`
- **Acceptance Criteria:**
  - [x] Configure all employee, administrator, auth, `/forbidden`, and `*` not-found routes in `App.jsx`.
  - [x] Implement dynamic detail routes (`/applications/:id`, `/admin/applications/:id`, `/admin/employees/:id`).
  - [x] Enforce `ProtectedRoute` and `RoleRoute` guards and post-submission navigation with `useNavigate()`.

---

## Milestone 3 — Express API, Mongoose Models, MongoDB Connection, CRUD Endpoints
**Target Date:** Nov 24, 2026 · **Lead:** Marayag

### Issue #6: Implement Mongoose Schemas, Validation, Indexes & Seed Script
- **Assignee:** Marayag
- **Labels:** `backend`, `database`
- **Acceptance Criteria:**
  - [x] Create `User`, `LeaveType`, `LeaveApplication`, and `ActivityLog` models in `server/src/models/`.
  - [x] Enforce schema validation (`endDate >= startDate`, mandatory `adminRemarks` on rejection, `bcryptjs` cost-12 password hashing).
  - [x] Create idempotent `server/src/seed/seed.js` with demo admin, 4 employees, 8 Philippine/university leave types, and sample applications.

### Issue #7: Implement Authentication, Session Security, RBAC & CSRF/NoSQL Hardening
- **Assignee:** Marayag
- **Labels:** `backend`, `security`
- **Acceptance Criteria:**
  - [x] Configure `express-session` with `connect-mongo`, `httpOnly: true`, `sameSite: 'lax'`, 30-min rolling idle timeout, and session regeneration on login.
  - [x] Implement `requireAuth`, `requireRole`, `csrfGuard` (`X-Requested-With` + Origin check), `express-mongo-sanitize`, `helmet`, and `loginRateLimiter`.
  - [x] Implement `logActivity` for all 19 security audit actions.

### Issue #8: Implement Full CRUD Endpoints for Leave Applications, Leave Types, Users, Reports & Logs
- **Assignee:** Marayag
- **Labels:** `backend`
- **Acceptance Criteria:**
  - [x] Implement `/api/applications` (`GET`, `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id/review`, `DELETE /:id`, `GET /:id/document`, `GET /balance/me`).
  - [x] Enforce working-day calculation, overlap detection (409), annual balance check (400), and data privacy (403).
  - [x] Validate supporting document uploads (PDF/JPG/PNG, max 5 MB, MIME + extension + magic bytes, random UUID filename).
  - [x] Implement `/api/leave-types`, `/api/users`, `/api/dashboard/*`, `/api/reports/leaves` (JSON + CSV), and `/api/logs`.

---

## Milestone 4 — Frontend and API Integration, Responsive Styling, and Testing
**Target Date:** Dec 1, 2026 · **Assignees:** Espineli, Marayag, Viray

### Issue #9: Connect React Views to Express API with `useEffect` & `AbortController`
- **Assignee:** Viray, Espineli
- **Labels:** `frontend`, `backend`
- **Acceptance Criteria:**
  - [x] Build `client/src/api/*` modules and `AuthContext` / `ToastContext`.
  - [x] Wire every employee and admin page with loading, empty, and error states plus retry handlers.

### Issue #10: Mobile Responsiveness (375 px) & Print Stylesheet (`print.css`)
- **Assignee:** Viray, Espineli
- **Labels:** `frontend`, `style`
- **Acceptance Criteria:**
  - [x] Convert tables to stacked label–value cards below 700 px with zero horizontal scroll at 375 px width.
  - [x] Add `@media print` stylesheet with official CvSU-CEIT letterhead for `/admin/reports`.

### Issue #11: Automated Jest + Supertest API Suite & MongoDB Persistence Verification
- **Assignee:** Marayag, Espineli
- **Labels:** `testing`, `security`
- **Acceptance Criteria:**
  - [x] Write and pass 5 Jest + Supertest suites (`auth`, `applications`, `leaveTypes`, `users`, `security`).
  - [x] Verify MongoDB persistence across server/connection restart (`npm run test:persistence`).
  - [x] Provide `docs/postman_collection.json` and `docs/api-tests.http`.

---

## Milestone 5 — Final Fixes, Documentation, Deployment/Demo Preparation, Presentation
**Target Date:** Dec 5, 2026 · **Assignees:** Espineli, Marayag, Viray

### Issue #12: Complete README, API Reference, Deployment Guide & UI Screenshots
- **Assignee:** Espineli, Viray, Marayag
- **Labels:** `docs`
- **Acceptance Criteria:**
  - [x] Write comprehensive `README.md` with all 17 required sections, Security Features mapping table, and MongoDB local + Atlas instructions.
  - [x] Capture desktop (1280 px) and mobile (375 px) screenshots in `docs/screenshots/` and document test results in `docs/TESTING.md`.
