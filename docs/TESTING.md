# Testing Plan, Results & Verification Evidence (`TESTING.md`)

This document records the automated API test results, MongoDB persistence verification across restarts, manual/UI test matrix, and screenshot evidence for the **CvSU-CEIT Employee Leave Application System**.

---

## 1. Automated Jest + Supertest Suite Summary

Run all automated suites against the isolated test database (`MONGODB_URI_TEST`):

```bash
npm test
```

### Final Test Execution Summary
```text
PASS tests/applications.test.js
PASS tests/auth.test.js
PASS tests/leaveTypes.test.js
PASS tests/users.test.js
PASS tests/security.test.js

Test Suites: 5 passed, 5 total
Tests:       20 passed, 20 total
Snapshots:   0 total
```

### Automated Test Coverage Breakdown
| Suite File | Key Scenarios Verified | Status |
|---|---|---|
| `server/tests/auth.test.js` | Employee registration (`201`), privilege-escalation `role: "admin"` ignored, duplicate email (`409`), weak password (`400`), valid login (`200`), generic `401` on wrong email/password, deactivated account (`403`), `/api/auth/me` session lifecycle, password change (`200`), logout session destruction (`401` after logout), brute-force login rate limiter (`429` after 10 attempts). | **PASS** |
| `server/tests/applications.test.js` | Unit tests for `calculateWorkingDays` (Mon–Fri only) and `validateLeaveDates`; empty list (`200 []`); admin blocked from filing (`403`); missing fields (`400`); `endDate < startDate` (`400`); mandatory document check (`400`); overlapping dates (`409`); annual balance exceeded (`400`); data privacy (`Employee A` blocked with `403` from reading/updating/deleting `Employee B` application); invalid `ObjectId` (`400`); missing `ObjectId` (`404`); edit while `Pending` (`200`); review approve/reject (`400` if rejecting without remarks, `200` with remarks, `409` on double review); edit/cancel blocked after review; balance deduction verified. | **PASS** |
| `server/tests/leaveTypes.test.js` | Employee blocked from creating (`403`); admin CRUD (`201`, `200`); case-insensitive duplicate name (`409`); employees only see active types while admin `?all=true` sees all; deleting a leave type referenced by an application blocked (`409`). | **PASS** |
| `server/tests/users.test.js` | Employee blocked from `/api/users` (`403`); admin user CRUD (`201`, `200`); password hash never returned; self-deactivation/self-demotion/self-delete blocked (`400`); deleting a user with leave applications blocked (`409`); employee `/api/users/me/profile` updates permitted fields only (`name`, `department`, `position`) and ignores `role`/`email` tampering. | **PASS** |
| `server/tests/security.test.js` | Upload validation: `.exe` rejected (`415`), spoofed `.pdf` with plain-text bytes rejected by magic-byte check (`415`), file > 5 MB rejected (`413`), genuine PDF saved with random UUID filename (`201`), direct `/uploads/*` static access blocked (`403`), `/api/applications/:id/document` authorized for owner & admin (`200`) and blocked for other employees (`403`); NoSQL operator injection (`{"email":{"$gt":""}}`) blocked (`400`/`401`); CSRF guard blocks state-changing requests without `X-Requested-With` or from untrusted `Origin` (`403`); dashboards, reports (JSON + CSV), activity logs (`200` admin / `403` employee), and `404` unknown API route handler. | **PASS** |

---

## 2. MongoDB Persistence Across Restart Verification

### Automated Verification Command
```bash
npm run test:persistence
```

### Numbered Verification Procedure & Actual Output
1. **Step 1 (Create):** Connect to MongoDB (`mongodb://127.0.0.1:27017/cvsu_leave_system`) and insert a new `LeaveApplication` document.
2. **Step 2 (Disconnect / Restart):** Close the active Mongoose connection (`mongoose.disconnect()`, `readyState === 0`), simulating an Express server stop/restart.
3. **Step 3 (Reconnect & Query):** Open a fresh MongoDB connection and query `LeaveApplication.findById(savedId)`.
4. **Step 4 (Verify & Clean Up):** Confirm the document's `_id`, `applicant`, `leaveType`, and `status` match 100%, then remove the temporary test record.

```text
--- Step 1: Connecting to MongoDB and creating a test leave record ---
[MongoDB] Connected successfully to database.
[PASS] Created LeaveApplication with _id=6afc3996edd7fef04d3e6d02
--- Step 2: Disconnecting from MongoDB (simulating server stop) ---
[PASS] Connection state after disconnect: 0 (0 = disconnected)
--- Step 3: Reconnecting to MongoDB and reading record back ---
[MongoDB] Connected successfully to database.
[PASS] Record persisted across restart! Applicant="Dr. Juan Dela Cruz", LeaveType="Vacation Leave", Status="Pending"
--- Step 4: Cleaning up temporary verification record ---
[SUCCESS] MongoDB persistence verification passed 100%.
```

---

## 3. Manual / UI & Responsive Test Results Matrix

| ID | Area | Steps | Expected | Actual | Pass/Fail | Evidence (Screenshot) |
|---|---|---|---|---|---|---|
| **UI-01** | Authentication & Login | Open `/login`, test empty form submit, then sign in as `juan.delacruz@cvsu.edu.ph`. | Inline validation on empty fields; valid sign-in redirects to `/dashboard` with welcome toast. | Inline errors shown; redirected to `/dashboard` with CvSU Green header and user badge. | **PASS** | `docs/screenshots/01-login.png` |
| **UI-02** | Employee Dashboard & Balances | Inspect `/dashboard` as `Dr. Juan Dela Cruz`. | Shows 4 status summary cards, annual leave balance progress cards, and recent applications table. | All 4 stat cards, 8 leave category balance cards, and recent applications rendered accurately. | **PASS** | `docs/screenshots/02-employee-dashboard.png` |
| **UI-03** | Apply for Leave Form & Live Working Days | Open `/apply`, select Leave Type, pick `startDate` and `endDate`, enter reason, attach PDF. | Live working-day count (Mon–Fri) and remaining balance update; submitting redirects to `/applications/:newId`. | Working days calculated live; form validates reason length and file type/size; redirects to detail view. | **PASS** | `docs/screenshots/03-apply-form.png` |
| **UI-04** | Employee Dynamic Detail View | Open `/applications/:id` for a `Pending` application. | Shows full application details, attachment preview/download buttons, and Edit/Cancel buttons while `Pending`. | All fields, document preview/download links, and Edit/Cancel buttons displayed. | **PASS** | `docs/screenshots/04-application-detail.png` |
| **UI-05** | Administrator Dashboard | Sign in as `admin@cvsu.edu.ph` and open `/admin`. | Shows 6 stat cards (incl. On Leave Today), CSS bar chart by leave category, and pending queue preview. | All 6 metrics, leave category bar chart, quick actions, and FIFO queue rendered. | **PASS** | `docs/screenshots/05-admin-dashboard.png` |
| **UI-06** | Admin Pending Review Queue | Navigate to `/admin/review` and filter by department or leave type. | Lists `Pending` applications ordered oldest-first (FIFO) with `Review` links. | Pending requests listed oldest-first with instant search and department/category filters. | **PASS** | `docs/screenshots/06-review-queue.png` |
| **UI-07** | Admin Review Panel (Approve / Reject) | Open `/admin/applications/:id`, attempt Reject without remarks, then enter remarks and confirm. | Rejecting without remarks shows validation error; confirming Approve/Reject updates status and logs event. | Mandatory remarks enforced on Reject; confirmation modal updates status and records reviewer/timestamp. | **PASS** | `docs/screenshots/07-review-panel.png` |
| **UI-08** | Employee Management (Admin) | Open `/admin/employees`, search/filter, view `/admin/employees/:id`, add/edit/deactivate user. | Admin can create/edit/deactivate employees and view their leave history; self-delete is blocked. | Directory table, employee detail view, and create/edit forms work as specified. | **PASS** | `docs/screenshots/08-employees.png` |
| **UI-09** | Leave Categories CRUD (Admin) | Open `/admin/leave-types`, add or edit a leave category, toggle active state. | Creates/updates leave category; blocks deleting categories referenced by applications (`409`). | Leave category form and table update immediately with toast feedback. | **PASS** | `docs/screenshots/09-leave-types.png` |
| **UI-10** | Leave Reports, Print & CSV Export | Open `/admin/reports`, filter records, click `Export CSV` and `Print Report`. | Summary cards and tables update; CSV downloads; `window.print()` shows official CvSU-CEIT letterhead. | Report summary, CSV export, and `@media print` letterhead verified. | **PASS** | `docs/screenshots/10-reports.png` |
| **UI-11** | Security Activity Audit Logs | Open `/admin/logs` and filter by `LEAVE_APPROVED` or `LOGIN_SUCCESS`. | Displays chronological security audit trail with actor, role, action badge, details, and IP. | Paginated activity logs table and action filter verified. | **PASS** | `docs/screenshots/11-activity-logs.png` |
| **UI-12** | Mobile Responsive Viewport (`375 px`) | Resize viewport to `375 × 812 px` on `/dashboard` and `/apply`; open hamburger menu. | Hamburger drawer opens/closes; tables stack into cards; `document.documentElement.scrollWidth <= 375`. | Verified `scrollWidth = 375px` (zero horizontal overflow); stacked cards and 44px touch targets work cleanly. | **PASS** | `docs/screenshots/12-mobile-dashboard.png`, `docs/screenshots/12-mobile-apply.png` |
| **UI-13** | Route Guards & 404 Not-Found View | Navigate to `/this-route-does-not-exist` and test employee visiting `/admin`. | Unknown URL renders 404 page with home link; employee visiting `/admin` redirects to `/forbidden` (`403`). | Both 404 Not Found and 403 Forbidden views render properly. | **PASS** | `docs/screenshots/13-not-found.png` |

---

## 4. Manual API Testing Collections

- **Postman Collection:** Import `docs/postman_collection.json` into Postman or Thunder Client.
- **REST Client (`.http`):** Open `docs/api-tests.http` in VS Code REST Client or JetBrains HTTP Client to execute all 26 valid and invalid API test requests directly.
