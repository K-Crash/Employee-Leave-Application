# Project Proposal — Leave Application System for Staff / Instructors / Professors

- **Institution:** Cavite State University (CvSU) — Don Severino de las Alas Campus, Indang, Cavite
- **College:** College of Engineering and Information Technology (CEIT)
- **Course:** DCIT 26 — Application Development and Emerging Technologies (with Information Assurance and Security integration)
- **Course / Year / Section:** BSIT 3-5
- **Project Team:** Espineli, Viray, Marayag
- **Date Submitted:** November 10, 2026

---

## 1. Problem Statement

The process of filing a leave in Cavite State University, specifically in the College of Engineering and Information Technology (CEIT), is inefficient and time-consuming. Faculty members (Professors and Instructors) and University Staff are required to manually process their application by physically going to the Dean's Office to fill out a printed leave application form by hand and repeatedly follow up on its approval status.

---

## 2. Target Users

1. **Professors** (Employee role)
2. **Instructors** (Employee role)
3. **University Staff** (Employee role)
4. **CEIT Dean's Office / Authorized Administrative Personnel** (Administrator role)

---

## 3. Project Objectives

1. **Eliminate Manual Bottlenecks:** Create a centralized web system that alleviates the inefficient manual process of filing a printed leave application form in person.
2. **Employee Leave Portal & Real-Time Tracking:** Provide an intuitive portal where Professors, Instructors, and Staff can submit leave applications online with inclusive date ranges, leave category selection, and supporting document attachments while monitoring application status (`Pending`, `Approved`, `Rejected`) and annual leave balances in real time.
3. **Administrative Review & Reporting:** Enable Administrators in the CEIT Dean's Office to review a FIFO pending queue, approve or reject applications with official remarks, manage employee accounts and leave categories, inspect activity logs, and generate printable/exportable leave reports.
4. **Strict Role-Based Access Control (RBAC) & Data Privacy:** Enforce server-side and client-side RBAC so employees can only access their own leave records and attachments while administrative capabilities are restricted to authorized administrators.
5. **Information Assurance & Session Security:** Implement `bcryptjs` password hashing (cost 12), server-side MongoDB-backed sessions (`httpOnly`, `sameSite`, session regeneration on login, 30-minute idle timeout), NoSQL injection prevention, strict file upload verification (MIME, extension, and magic-byte signatures), and comprehensive security audit logging.

---

## 4. Key Features & Scope

### In-Scope Features
- **Role-Based Access Control (RBAC):** Separate dashboards, navigation, and API permissions for `employee` and `admin`.
- **Leave Application Submission & Management:** Online filing with automatic working-day (Mon–Fri) calculation, overlap detection, annual leave balance validation, and edit/cancel support while `Pending`.
- **Real-Time Application Tracking:** Status badges (`Pending`, `Approved`, `Rejected`), reviewer attribution, timestamps, and administrator remarks.
- **Leave Category Management:** Full CRUD for university leave types (Vacation, Sick, Special Privilege, Maternity, Paternity, Solo Parent, Emergency/Calamity, Study Leave).
- **Administrator Review Queue:** Oldest-first (`FIFO`) review queue with supporting document preview/download and mandatory remarks on rejection.
- **Printable & Exportable Leave Reports:** Filterable leave reports with an official CvSU-CEIT print stylesheet (`window.print()`) and CSV export.
- **Security Activity Logs:** Audit log recording authentication events, account changes, leave lifecycle actions, report generation, and access denials.

### Out of Scope
- Multi-tier executive approval hierarchies (e.g., Department Chair → College Dean → VPAA → University President).
- Third-party SMS gateway notifications.
- Dedicated native Android or iOS mobile applications (the web app is mobile-responsive down to a 375 px viewport).

---

## 5. Data Entities (MongoDB Collections)

1. **`users` (`User` model):** `_id`, `name`, `email` (unique), `password` (bcrypt hash), `role` (`employee` | `admin`), `department`, `created_at`, plus additive fields `position` (`Professor` | `Instructor` | `Staff` | `Administrator`), `isActive`, and `lastLoginAt`.
2. **`leave_types` (`LeaveType` model):** `_id`, `typeName` (unique, case-insensitive), `maxDaysPerYear`, `description`, `created_at`, plus additive fields `requiresDocument` and `isActive`.
3. **`leave_applications` (`LeaveApplication` model — Main Resource):** `_id`, `applicant` (`ObjectId` ref `User`), `leaveType` (`ObjectId` ref `LeaveType`), `startDate`, `endDate`, `reason`, `documentURL`, `status` (`Pending` | `Approved` | `Rejected`), `adminRemarks`, `reviewedBy` (`ObjectId` ref `User`), `createdAt`, plus additive fields `reviewedAt`, `numberOfDays`, and `originalDocumentName`.
4. **`activity_logs` (`ActivityLog` model — Security Audit Requirement):** `_id`, `user`, `userName`, `role`, `action`, `entity`, `entityId`, `details`, `ip`, `userAgent`, `createdAt`.

---

## 6. Milestone Plan & Team Responsibilities

| # | Milestone | Target Date | In Charge |
|---|---|---|---|
| 1 | Proposal, user needs, scope, wireframe, and GitHub repository | Nov 11, 2026 | Espineli |
| 2 | React components, core views, and routing | Nov 17, 2026 | Viray |
| 3 | Express API, Mongoose models, MongoDB connection, CRUD endpoints | Nov 24, 2026 | Marayag |
| 4 | Frontend and API integration, responsive styling, and testing | Dec 1, 2026 | Espineli, Marayag, Viray |
| 5 | Final fixes, documentation, deployment/demo preparation, presentation | Dec 5, 2026 | Espineli, Marayag, Viray |

---

## 7. Success Criteria

- An employee can register/log in, file a leave application with optional/required document attachment, and track its status without visiting the Dean's Office in person.
- An administrator can review pending requests from the queue, inspect supporting documents, and approve or reject with remarks.
- All CRUD operations persist in MongoDB across server restarts.
- Automated RBAC, data-privacy, upload-security, and NoSQL-injection tests pass.
- The user interface is responsive and usable at a 375 px mobile viewport with zero horizontal scrolling.
- The `README.md` enables a new developer or evaluator to install, seed, and run the application in under 10 minutes.
