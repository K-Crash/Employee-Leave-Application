# Project Assumptions & Design Decisions (`ASSUMPTIONS.md`)

This document records the technical and business assumptions made while building the **CvSU-CEIT Employee Leave Application System** so that behavior is transparent and reproducible during evaluation.

1. **Status Enumeration (`Pending`, `Approved`, `Rejected`):**
   - The early handwritten proposal draft wrote `"Approve"`, whereas the course specification and standard English use `"Approved"`. We standardized on `"Pending" | "Approved" | "Rejected"` across Mongoose schemas, REST endpoints, and React UI badges.
2. **Working Days Calculation (Monday–Friday):**
   - `numberOfDays` is computed server-side (and previewed live on the client) as the count of weekdays (Monday through Friday inclusive) between `startDate` and `endDate`.
   - Philippine national and local Cavite holidays are out of scope and noted as a future enhancement in `README.md`.
3. **Date Range Validation Rules:**
   - Leave applications must have `endDate >= startDate` and cover at least `1` working day.
   - To allow retroactive filing of emergency or sick leaves while preventing arbitrary historical backdating, `startDate` may be at most **30 calendar days in the past** (`MAX_PAST_DAYS = 30` in `server/src/utils/dateUtils.js`) and a single application cannot span more than **365 calendar days**.
4. **Annual Leave Balance Enforcement:**
   - Annual balances reset per calendar year based on `startDate` year.
   - Official `remainingDays = maxDaysPerYear - usedDays` (where `usedDays` sums `Approved` applications in the calendar year).
   - During new application submission or editing, the system checks against `availableDays = maxDaysPerYear - usedDays - pendingDays` so an employee cannot submit multiple pending requests that exceed their annual allowance.
5. **Supporting Document Storage & Authorization:**
   - Supporting documents are optional by default unless the selected `LeaveType` has `requiresDocument: true` (e.g., Maternity Leave, Paternity Leave, Solo Parent Leave, Study Leave).
   - Uploaded files are restricted to **PDF, JPG, JPEG, and PNG** up to **5 MB**, validated by file extension, MIME type, and binary magic-byte signatures (`%PDF`, `FF D8 FF`, `89 50 4E 47`).
   - Files are stored in `server/uploads/` under a random `UUID` filename and are **never** served statically; they can only be viewed or downloaded through `GET /api/applications/:id/document` after session authentication and ownership/admin verification.
6. **Administrator Role Restriction on Filing Leave:**
   - Per business rules, accounts with `role: 'admin'` represent the CEIT Dean's Office reviewer role and cannot submit leave applications (`POST /api/applications` returns `403 Forbidden` for admins).
7. **Referential Integrity on Delete:**
   - Deleting a `LeaveType` or `User` that is referenced by existing `LeaveApplication` documents returns `409 Conflict` and instructs the administrator to **deactivate** (`isActive: false`) the record instead, preserving historical audit integrity.
8. **CvSU Seal Image (`client/public/cvsu-logo.png`):**
   - A clean CvSU green-and-gold emblem PNG is provided at `client/public/cvsu-logo.png`, and `CvsuSeal.jsx` also includes an automatic `onError` fallback to an inline SVG shield so the header and print letterhead never display a broken image.
