# Leave Application System for Staff / Instructors / Professors — Cavite State University (CEIT)

<p align="center">
  <img src="client/public/cvsu-logo.png" alt="Cavite State University Seal" width="88" height="88" />
</p>

<p align="center">
  <strong>Republic of the Philippines · Cavite State University (Don Severino de las Alas Campus, Indang, Cavite)</strong><br />
  <strong>College of Engineering and Information Technology (CEIT)</strong><br />
  <em>DCIT 26 — Application Development and Emerging Technologies (with Information Assurance &amp; Security) · BSIT 3-5</em>
</p>

A full-stack, mobile-responsive web application built with **React 18 (Vite)**, **React Router v6**, **Node.js + Express 4**, and **MongoDB + Mongoose 8** that digitizes the employee leave filing, tracking, review, and reporting workflow for the **College of Engineering and Information Technology (CEIT)** at **Cavite State University**.

---

## 2. Problem and Users

### Problem Statement
The process of filing a leave in **Cavite State University**, specifically in the **College of Engineering and Information Technology (CEIT)**, is inefficient and time-consuming. Staff and faculty members are required to manually process their application by physically going to the Dean's Office to fill out a printed leave application form by hand and repeatedly follow up on its approval status.

### Target Users
1. **Professors** (*Employee* role)
2. **Instructors** (*Employee* role)
3. **University Staff** (*Employee* role)
4. **CEIT Dean's Office / Authorized Administrative Personnel** (*Administrator* role)

---

## 3. Objectives

1. **Alleviate Manual Filing Bottlenecks:** Replace the paper-based, in-person leave filing process with an accessible online web portal for CEIT faculty and staff.
2. **Employee Leave Portal & Real-Time Status Tracking:** Enable employees to submit leave applications with leave category selection, inclusive date ranges, working-day computation, and supporting document attachments while tracking status (`Pending`, `Approved`, `Rejected`) and annual balances in real time.
3. **Administrative Review Queue & Printable Reports:** Empower the CEIT Dean's Office to process a FIFO pending queue, approve or reject requests with remarks, manage employee accounts and leave categories, audit activity logs, and generate printable/CSV leave reports.
4. **Strict Role-Based Access Control (RBAC) & Data Privacy:** Enforce server-side and client-side RBAC so employees can only view/edit/cancel their own records while administrative routes and endpoints are restricted to administrators.
5. **Information Assurance & Session Security:** Implement `bcryptjs` password hashing (cost 12), MongoDB-backed sessions (`httpOnly`, `sameSite`, session ID regeneration on login, 30-minute idle timeout), NoSQL injection prevention, magic-byte file upload verification, and immutable security audit logs.

---

## 4. Features and Out-of-Scope

### Employee Module
- **Self-Registration & Secure Sign-In:** Register as a CEIT Professor, Instructor, or Staff member with password policy validation.
- **Interactive Dashboard (`/dashboard`):** View application status counts (`Total`, `Pending`, `Approved`, `Rejected`), annual leave balance cards with progress bars, upcoming approved leave, and recent applications.
- **Online Leave Filing (`/apply`):** Controlled form with live working-day (Mon–Fri) calculation, remaining balance preview, overlap detection, character counter, and optional/mandatory supporting document upload (PDF/JPG/PNG up to 5 MB).
- **Real-Time Tracking & History (`/applications`, `/applications/:id`):** Filter by status, search by reason, sort, view administrator remarks, preview/download attached documents, and **edit** (`/applications/:id/edit`) or **cancel** requests while `Pending`.
- **Self-Service Profile (`/profile`):** Update permitted details (`name`, `department`, `position`) and change account password.

### Administrator Module (CEIT Dean's Office)
- **Executive Dashboard (`/admin`):** 6 real-time KPI cards (Active Employees, Total Applications, Pending, Approved, Rejected, On Leave Today), CSS bar chart by leave category, and pending review queue preview.
- **FIFO Review Queue (`/admin/review`, `/admin/applications/:id`):** Inspect applicant profile, dates, working days, and attached supporting documents; **Approve** or **Reject** (with mandatory remarks on rejection) via accessible confirmation modals.
- **Employee Management (`/admin/employees`):** Search, filter, create, edit, activate/deactivate, or delete employee accounts and inspect individual leave histories (`/admin/employees/:id`).
- **Leave Categories CRUD (`/admin/leave-types`):** Add, edit, activate/deactivate, or delete university leave types with annual day allowances and document requirements.
- **Printable & Exportable Leave Reports (`/admin/reports`):** Filter by date range, status, leave category, department, or employee; **Export CSV** or **Print Report** (`window.print()`) with an official CvSU-CEIT printed letterhead (`@media print`).
- **Security Activity Logs (`/admin/logs`):** Filterable, paginated audit trail of 19 system and security events.

### Out of Scope
The following items are explicitly **out of scope** for this course project:
- Automated multi-tier executive approval hierarchies (e.g., Department Chair → College Dean → VPAA → University President).
- Third-party SMS gateway notifications.
- Dedicated native Android or iOS mobile apps (the web application is fully mobile-responsive down to a `375 px` viewport).
- Automatic Philippine national/local holiday calendar exclusions in weekday counts.

---

## 5. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18 (Functional Components, `useState`, `useEffect`), Vite 6, React Router v6 (`react-router-dom`), Custom Properties CSS (`tokens.css`, `layout.css`, `components.css`, `print.css`) |
| **Backend** | Node.js 20+, Express 4.x, `express-session`, `connect-mongo`, `bcryptjs`, `multer`, `validator`, `dotenv`, `morgan` |
| **Security Middleware** | `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, custom `csrfGuard`, magic-byte file signature inspector |
| **Database** | MongoDB + Mongoose 8 (`users`, `leave_types`, `leave_applications`, `activity_logs`, `sessions`) |
| **Testing & Tooling** | Jest 29, Supertest 7, Postman v2.1 Collection, REST Client (`.http`), `concurrently`, `nodemon` |

---

## 6. Project Structure

```text
cvsu-leave-application-system/
├── .github/
│   ├── ISSUE_TEMPLATE/ (bug_report.md, feature_task.md)
│   └── pull_request_template.md
├── client/                      # React 18 + Vite Frontend
│   ├── public/ (cvsu-logo.png, favicon.svg)
│   ├── index.html
│   ├── vite.config.js           # Dev proxy (/api -> http://localhost:5000)
│   ├── .env.example
│   └── src/
│       ├── main.jsx, App.jsx
│       ├── api/ (http.js, auth.js, applications.js, leaveTypes.js, users.js, reports.js, logs.js)
│       ├── context/ (AuthContext.jsx, ToastContext.jsx)
│       ├── hooks/ (useFetch.js, useDebounce.js, useMediaQuery.js)
│       ├── routes/ (ProtectedRoute.jsx, RoleRoute.jsx)
│       ├── components/
│       │   ├── layout/ (AppHeader, MobileNav, AppFooter, PageContainer, PageTitle, CvsuSeal)
│       │   ├── ui/ (Button, Input, Select, Textarea, FileInput, FormField, Card, StatusBadge, StatCard, LoadingState, EmptyState, ErrorState, ConfirmDialog, Pagination, ResponsiveTable)
│       │   └── features/ (LeaveApplicationForm, LeaveApplicationCard, LeaveApplicationTable, LeaveBalanceCards, ReviewPanel, EmployeeForm, EmployeeTable, LeaveTypeForm, ReportFilters, ActivityLogTable, dateFormatters.js)
│       ├── pages/
│       │   ├── auth/ (LoginPage.jsx, RegisterPage.jsx)
│       │   ├── employee/ (EmployeeDashboard.jsx, ApplyLeavePage.jsx, MyApplicationsPage.jsx, ApplicationDetailPage.jsx, EditApplicationPage.jsx, ProfilePage.jsx)
│       │   ├── admin/ (AdminDashboard.jsx, ReviewQueuePage.jsx, AdminApplicationsPage.jsx, AdminApplicationDetailPage.jsx, EmployeesPage.jsx, EmployeeFormPage.jsx, EmployeeDetailPage.jsx, LeaveTypesPage.jsx, ReportsPage.jsx, ActivityLogsPage.jsx)
│       │   └── NotFoundPage.jsx, ForbiddenPage.jsx
│       └── styles/ (tokens.css, base.css, layout.css, components.css, print.css)
├── server/                      # Express 4 + Mongoose 8 REST API
│   ├── package.json
│   ├── .env.example
│   ├── uploads/ (.gitkeep)      # Authorized supporting documents (git-ignored)
│   ├── src/
│   │   ├── server.js, app.js
│   │   ├── config/ (env.js, db.js, session.js)
│   │   ├── models/ (User.js, LeaveType.js, LeaveApplication.js, ActivityLog.js)
│   │   ├── controllers/ (auth, applications, leaveTypes, users, dashboard, reports, logs)
│   │   ├── routes/ (auth.routes.js, application.routes.js, leaveType.routes.js, user.routes.js, dashboard.routes.js, report.routes.js, log.routes.js, index.js)
│   │   ├── middleware/ (requireAuth.js, requireRole.js, validate.js, upload.js, rateLimiters.js, csrfGuard.js, notFound.js, errorHandler.js)
│   │   ├── utils/ (apiError.js, asyncHandler.js, dateUtils.js, leaveBalance.js, logActivity.js, passwordPolicy.js)
│   │   └── seed/ (seed.js, persistenceCheck.js)
│   └── tests/ (setup.js, auth.test.js, applications.test.js, leaveTypes.test.js, users.test.js, security.test.js)
├── docs/
│   ├── PROPOSAL.md, WORKFLOW.md, ASSUMPTIONS.md, TESTING.md, API.md, DEPLOYMENT.md, GIT_WORKFLOW.md, ISSUES.md
│   ├── postman_collection.json, api-tests.http
│   ├── wireframes/ (01-login-wireframe.svg, 02-employee-dashboard-wireframe.svg, 03-admin-and-mobile-wireframe.svg)
│   └── screenshots/ (01-login.png .. 13-not-found.png)
├── .gitignore
├── package.json
└── README.md
```

---

## 7. Installation and Run Steps

### Prerequisites
- **Node.js** `v20.0.0+` and **npm** `v10+`
- **MongoDB** `v6.0+` running locally on port `27017` (or a **MongoDB Atlas** connection string)

### Step-by-Step Setup
```bash
# 1. Clone the repository and enter the project folder
git clone <your-github-repo-url>
cd cvsu-leave-application-system

# 2. Install root, backend, and frontend dependencies
npm run install:all

# 3. Copy environment variable templates (never commit .env!)
cp server/.env.example server/.env
cp client/.env.example client/.env

# 4. Seed initial Leave Types, Demo Admin, Demo Employees, and Sample Applications
npm run seed

# 5. Start both the Express API (port 5000) and Vite React Client (port 5173)
npm run dev
```

### Application URLs
- **React Frontend (Development):** `http://localhost:5173`
- **Express REST API:** `http://localhost:5000/api`
- **Health Check:** `http://localhost:5000/api/health`

### Demo Credentials (Development & Academic Evaluation Only)
| Role | Email Address | Password | Department / Position |
|---|---|---|---|
| **Administrator** | `admin@cvsu.edu.ph` | `Admin@12345` | CEIT Dean's Office (`Administrator`) |
| **Employee** | `juan.delacruz@cvsu.edu.ph` | `Employee@12345` | Dept. of Information Technology (`Professor`) |
| **Employee** | `maria.santos@cvsu.edu.ph` | `Employee@12345` | Dept. of Computer, Electronics & Electrical Eng. (`Instructor`) |
| **Employee** | `roberto.reyes@cvsu.edu.ph` | `Employee@12345` | CEIT Admin & Laboratory Services (`Staff`) |
| **Employee** | `angela.mendoza@cvsu.edu.ph` | `Employee@12345` | Dept. of Civil & Architectural Eng. (`Instructor`) |

### Production Build & Single-Service Start
```bash
npm run build
npm start
```

---

## 8. MongoDB Setup (Local & MongoDB Atlas)

### Option A: Local MongoDB (`mongod` & MongoDB Compass)
1. Install **MongoDB Community Server** from [mongodb.com/try/download/community](https://www.mongodb.com/try/download/community).
2. Ensure the `MongoDB` Windows service or `mongod` daemon is running on `127.0.0.1:27017`.
3. Optionally open **MongoDB Compass**, connect to `mongodb://127.0.0.1:27017`, and inspect the `cvsu_leave_system` database (`users`, `leave_types`, `leave_applications`, `activity_logs`, `sessions`).

### Option B: MongoDB Atlas (Cloud Database)
1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and provision an **M0 Free Cluster**.
2. Go to **Database Access** → **Add New Database User** and create a username/password with **Read and write to any database** permissions.
3. Go to **Network Access** → **Add IP Address** and add your current IP (or `0.0.0.0/0` for cloud deployment).
4. Click **Clusters → Connect → Drivers**, copy the `mongodb+srv://...` connection string, and paste it into `MONGODB_URI` in `server/.env`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/cvsu_leave_system?retryWrites=true&w=majority
   ```

---

## 9. Environment Variables

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`. **Never commit real `.env` files to Git.**

| Variable | Location | Purpose | Example / Default |
|---|---|---|---|
| `NODE_ENV` | `server/.env` | Execution environment (`development`, `test`, `production`) | `development` |
| `PORT` | `server/.env` | Port for the Express API server | `5000` |
| `MONGODB_URI` | `server/.env` | Primary MongoDB connection URI | `mongodb://127.0.0.1:27017/cvsu_leave_system` |
| `MONGODB_URI_TEST` | `server/.env` | Isolated database URI for automated Jest/Supertest runs | `mongodb://127.0.0.1:27017/cvsu_leave_system_test` |
| `SESSION_SECRET` | `server/.env` | Secret key signing `express-session` cookies (≥ 24 chars required in prod) | `change-this-to-a-long-random-string` |
| `SESSION_MAX_AGE_MINUTES` | `server/.env` | Rolling session idle timeout in minutes | `30` |
| `CLIENT_ORIGIN` | `server/.env` | Allowed CORS & CSRF origin for the React frontend | `http://localhost:5173` |
| `ALLOW_SELF_REGISTRATION` | `server/.env` | Enables public employee registration (`/api/auth/register`) | `true` |
| `MAX_UPLOAD_MB` | `server/.env` | Maximum upload size in MB for supporting documents | `5` |
| `SEED_ADMIN_EMAIL` | `server/.env` | Initial administrator email created by `npm run seed` | `admin@cvsu.edu.ph` |
| `SEED_ADMIN_PASSWORD` | `server/.env` | Initial administrator password created by `npm run seed` | `Admin@12345` |
| `VITE_API_URL` | `client/.env` | Optional external API base URL (leave empty to use Vite proxy / same-origin) | *(empty)* |

---

## 10. API Capabilities

Full request/response examples and `curl` commands are documented in [`docs/API.md`](docs/API.md).

| Method & Endpoint | Access | Success | Error Codes | Description |
|---|---|---|---|---|
| `POST /api/auth/register` | Public | `201` | `400, 403, 409` | Register employee account (forces `role: 'employee'`) |
| `POST /api/auth/login` | Public | `200` | `400, 401, 403, 429` | Verify credentials, regenerate session ID, set cookie |
| `POST /api/auth/logout` | Auth | `200` | `401` | Destroy server session and clear cookie |
| `GET /api/auth/me` | Auth | `200` | `401` | Current authenticated user profile |
| `PATCH /api/auth/change-password` | Auth | `200` | `400, 401` | Change password with policy validation |
| `GET /api/applications` | Auth | `200` | `401` | List own applications (Employee) or all with filters (Admin) |
| `GET /api/applications/:id` | Owner / Admin | `200` | `400, 401, 403, 404` | Get populated leave application details |
| `POST /api/applications` | Employee | `201` | `400, 401, 403, 409, 413, 415` | File new leave application with optional/required document |
| `PUT /api/applications/:id` | Owner (`Pending`) | `200` | `400, 401, 403, 404, 409, 413, 415` | Update a `Pending` leave application |
| `PATCH /api/applications/:id/review` | Admin | `200` | `400, 401, 403, 404, 409` | Approve or Reject application (remarks required on Reject) |
| `DELETE /api/applications/:id` | Owner (`Pending`) / Admin | `200` | `400, 401, 403, 404` | Cancel/delete application and remove uploaded document |
| `GET /api/applications/:id/document` | Owner / Admin | `200` | `400, 401, 403, 404` | Stream supporting document after authorization check |
| `GET /api/applications/balance/me` | Employee | `200` | `401, 403` | Get annual leave balances per active leave category |
| `GET /api/leave-types` | Auth | `200` | `401` | List active leave categories (`?all=true` for Admin) |
| `POST /api/leave-types` | Admin | `201` | `400, 401, 403, 409` | Create leave category |
| `PUT /api/leave-types/:id` | Admin | `200` | `400, 401, 403, 404, 409` | Update leave category |
| `DELETE /api/leave-types/:id` | Admin | `200` | `400, 401, 403, 404, 409` | Delete unreferenced leave category |
| `GET /api/users` | Admin | `200` | `401, 403` | Paginated list of employees and administrators |
| `POST /api/users` | Admin | `201` | `400, 401, 403, 409` | Create employee or admin account |
| `GET /api/users/:id` | Admin | `200` | `400, 401, 403, 404` | Employee profile, status counts, and balances |
| `PUT /api/users/:id` | Admin | `200` | `400, 401, 403, 404` | Update user account (blocks self-demotion/deactivation) |
| `DELETE /api/users/:id` | Admin | `200` | `400, 401, 403, 404, 409` | Delete user without applications (blocks self-delete) |
| `GET /api/users/:id/applications` | Admin | `200` | `400, 401, 403, 404` | Leave history for a specific employee |
| `PATCH /api/users/me/profile` | Auth | `200` | `400, 401` | Self-service update of `name`, `department`, `position` |
| `GET /api/dashboard/admin` | Admin | `200` | `401, 403` | Admin KPI counts, category chart data, pending preview |
| `GET /api/dashboard/employee` | Employee | `200` | `401, 403` | Employee counts, balances, upcoming approved, recent list |
| `GET /api/reports/leaves` | Admin | `200` | `401, 403` | Filtered leave report JSON or CSV (`?format=csv`) |
| `GET /api/logs` | Admin | `200` | `401, 403` | Paginated security activity audit logs |

---

## 11. Security Features (Information Assurance & Security Mapping)

| Security Requirement | How Implemented in This Project | Source File(s) |
|---|---|---|
| **1. Password Hashing & Policy** | Passwords are hashed using `bcryptjs` with **cost factor 12** in a Mongoose `pre('save')` hook. `password` has `select: false` and is stripped in `toJSON`/`toObject`. Password policy requires ≥ 8 chars, uppercase, lowercase, and digit on both server and client. | `server/src/models/User.js`, `server/src/utils/passwordPolicy.js` |
| **2. Authentication** | All protected API routes require an active server-side session (`requireAuth` → `401`). Sessions are stored in MongoDB (`connect-mongo`) so they survive server restarts. Deactivated users (`isActive: false`) have their sessions immediately destroyed. | `server/src/middleware/requireAuth.js`, `server/src/config/session.js` |
| **3. Role-Based Access Control (RBAC)** | Server-side `requireRole('admin')` and `requireRole('employee')` guard every endpoint and log `ACCESS_DENIED` on violation (`403`). Client-side `RoleRoute` redirects unauthorized role navigation to `/forbidden` (`403`). Self-registration ignores any `role` field in the request body. | `server/src/middleware/requireRole.js`, `client/src/routes/RoleRoute.jsx`, `server/src/controllers/auth.controller.js` |
| **4. Data Privacy & Ownership** | Employees can only list, view, edit, cancel, or download attachments for **their own** leave applications. `GET /api/applications` forces `filter.applicant = req.user._id` for employees, and `/:id` endpoints verify ownership (`403` on mismatch). `/uploads` is blocked from static access (`403`). | `server/src/controllers/applications.controller.js`, `server/src/app.js` |
| **5. Injection Prevention (NoSQL Equivalent of Prepared Statements)** | Because this project uses MongoDB rather than SQL, the course's "SQL injection / prepared statements" requirement is implemented as its strict **NoSQL equivalent**: all queries use typed Mongoose schemas and cast parameters (`ObjectId`), `express-mongo-sanitize` strips `$` and `.` operators from `req.body`/`req.query`/`req.params`, sort fields are whitelisted, user search text is escaped with `escapeRegex`, and `$where`/`eval` are never used. | `server/src/app.js`, `server/src/middleware/validate.js`, `server/src/utils/dateUtils.js` |
| **6. Input & File Upload Validation** | Server-side validation checks types, lengths, enums, `endDate >= startDate`, max 30 days in past, working days ≥ 1, overlap (`409`), and annual balance (`400`). Uploaded files are restricted to **PDF, JPG, JPEG, PNG** ≤ **5 MB** (`413`), verified by extension, MIME type, **and binary magic-byte signatures** (`415`), and stored under a random `crypto.randomUUID()` filename. | `server/src/middleware/upload.js`, `server/src/utils/dateUtils.js`, `server/src/utils/leaveBalance.js` |
| **7. Security Activity Logs** | Records 19 security & audit actions (`LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`, `REGISTER`, `PASSWORD_CHANGED`, `USER_*`, `LEAVE_*`, `LEAVETYPE_*`, `REPORT_GENERATED`, `ACCESS_DENIED`) with user snapshot, role, IP, user-agent, and timestamp (never logging passwords or tokens). Viewable by admins at `/admin/logs`. | `server/src/models/ActivityLog.js`, `server/src/utils/logActivity.js`, `client/src/pages/admin/ActivityLogsPage.jsx` |
| **8. Session Security & Timeout** | Cookie `cvsu.leave.sid` uses `httpOnly: true`, `sameSite: 'lax'`, `secure: true` in production (`trust proxy: 1`), **regenerates session ID on login** (preventing session fixation), enforces a **30-minute rolling idle timeout**, and destroys the session + clears cookie on logout. Mid-session `401` responses automatically clear React auth state and notify the user. | `server/src/config/session.js`, `server/src/controllers/auth.controller.js`, `client/src/context/AuthContext.jsx` |
| **9. Extra Hardening (Headers, Rate Limit, CSRF, Error Sanitization)** | `helmet` sets HTTP security headers; `loginRateLimiter` limits login attempts to 10 / 15 min / IP (`429`); `csrfGuard` requires `X-Requested-With: XMLHttpRequest` and validates `Origin`/`Referer` against `CLIENT_ORIGIN` on all state-changing requests (`403`); `errorHandler` never leaks stack traces or DB credentials; zero `dangerouslySetInnerHTML` in React. | `server/src/middleware/rateLimiters.js`, `server/src/middleware/csrfGuard.js`, `server/src/middleware/errorHandler.js` |

---

## 12. Testing Notes

Detailed test plans, execution logs, and test matrices are available in [`docs/TESTING.md`](docs/TESTING.md).

```bash
# Run all 5 automated Jest + Supertest API test suites (20 tests)
npm test

# Run the automated MongoDB persistence-across-restart verification script
npm run test:persistence
```

- **Manual API Testing:** Import [`docs/postman_collection.json`](docs/postman_collection.json) into Postman / Thunder Client, or open [`docs/api-tests.http`](docs/api-tests.http) in VS Code REST Client.

---

## 13. Screenshots (Desktop 1280 px & Mobile 375 px)

### Login & Employee Portal (Desktop)
| Sign-In Page (`/login`) | Employee Dashboard (`/dashboard`) |
|---|---|
| ![Login Page](docs/screenshots/01-login.png) | ![Employee Dashboard](docs/screenshots/02-employee-dashboard.png) |

| Apply for Leave Form (`/apply`) | Application Detail & Status Tracking (`/applications/:id`) |
|---|---|
| ![Apply for Leave](docs/screenshots/03-apply-form.png) | ![Application Detail](docs/screenshots/04-application-detail.png) |

### Administrator Portal (CEIT Dean's Office)
| Administrator Dashboard (`/admin`) | Pending Review Queue (`/admin/review`) |
|---|---|
| ![Admin Dashboard](docs/screenshots/05-admin-dashboard.png) | ![Review Queue](docs/screenshots/06-review-queue.png) |

| Application Review Decision Panel (`/admin/applications/:id`) | Employee Directory (`/admin/employees`) |
|---|---|
| ![Review Panel](docs/screenshots/07-review-panel.png) | ![Employee Directory](docs/screenshots/08-employees.png) |

| Leave Categories CRUD (`/admin/leave-types`) | Printable Leave Reports (`/admin/reports`) |
|---|---|
| ![Leave Types](docs/screenshots/09-leave-types.png) | ![Leave Reports](docs/screenshots/10-reports.png) |

| Security Activity Logs (`/admin/logs`) | 404 Not Found Page (`/*`) |
|---|---|
| ![Activity Logs](docs/screenshots/11-activity-logs.png) | ![Not Found Page](docs/screenshots/13-not-found.png) |

### Mobile Responsive Viewport (`375 × 812 px`)
| Mobile Employee Dashboard (`375 px`) | Mobile Apply for Leave Form (`375 px`) |
|---|---|
| ![Mobile Dashboard](docs/screenshots/12-mobile-dashboard.png) | ![Mobile Apply Form](docs/screenshots/12-mobile-apply.png) |

---

## 14. Deployment / Demo Link

- **Live Deployment URL (Placeholder):** `https://cvsu-ceit-leave-system.onrender.com` *(see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for Render/Railway + MongoDB Atlas deployment instructions)*
- **Local Classroom Demo Fallback:**
  1. Ensure local MongoDB is running on `127.0.0.1:27017`.
  2. Run `npm run seed` to populate demo accounts and sample applications.
  3. Run `npm run dev` and open `http://localhost:5173`.

---

## 15. Maintenance Notes

1. **Adding or Modifying a Leave Type:** Sign in as `admin@cvsu.edu.ph`, navigate to **Leave Types** (`/admin/leave-types`), and use the form to add a new category, adjust `maxDaysPerYear`, or toggle `requiresDocument` / `isActive`.
2. **Rotating `SESSION_SECRET`:** Generate a new 64-character secret (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`), update `SESSION_SECRET` in `server/.env` (or cloud environment variables), and restart the server. All existing sessions will gracefully re-authenticate.
3. **Backing Up MongoDB (`mongodump`):**
   ```bash
   mongodump --uri="mongodb://127.0.0.1:27017/cvsu_leave_system" --out="./backups/backup-$(date +%F)"
   ```
4. **Updating Dependencies:** Run `npm audit` and `npm update` in the root, `server/`, and `client/` directories, then execute `npm test` and `npm run build` to verify compatibility.
5. **Where Logs Live:** Application-level security and audit logs are stored in the MongoDB `activity_logs` collection and viewed via `/admin/logs`. HTTP access logs (`morgan`) stream to `stdout` during development.
6. **Known Limitations:** Weekday working-day calculation excludes Saturdays and Sundays (`Mon–Fri`) but does not automatically exclude Philippine national or local Cavite holidays; uploaded files on free ephemeral cloud containers require a persistent volume or object storage to survive container redeploys.

---

## 16. Team & Contributions

**Group Members (BSIT 3-5 — Cavite State University):**
- **Espineli** — Milestone 1 Lead (Proposal, user needs, scope, wireframes, GitHub repository setup) & Milestone 4/5 Co-Lead (Integration, testing, documentation).
- **Viray** — Milestone 2 Lead (React functional components, CvSU Green theme, responsive layout, React Router v6 views) & Milestone 4/5 Co-Lead.
- **Marayag** — Milestone 3 Lead (Express REST API, Mongoose schemas/validation, MongoDB connection, RBAC/session security, file upload validation) & Milestone 4/5 Co-Lead.

See [`docs/PROPOSAL.md`](docs/PROPOSAL.md), [`docs/GIT_WORKFLOW.md`](docs/GIT_WORKFLOW.md), and [`docs/ISSUES.md`](docs/ISSUES.md) for the complete milestone schedule and issue assignments.

---

## 17. License & Acknowledgments

Developed as the Final Course Project for **DCIT 26 — Application Development and Emerging Technologies** at the **College of Engineering and Information Technology (CEIT), Cavite State University — Don Severino de las Alas Campus, Indang, Cavite** (Academic Year 2026–2027). For educational and academic evaluation purposes.
