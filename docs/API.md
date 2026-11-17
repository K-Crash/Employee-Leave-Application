# REST API Reference (`API.md`)

- **Base URL (Development):** `http://localhost:5000/api`
- **Authentication:** Server-side session cookie (`cvsu.leave.sid`, `httpOnly`, `SameSite=Lax`, 30-minute rolling idle timeout).
- **CSRF Header Requirement:** All state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) **must** include `X-Requested-With: XMLHttpRequest`.

---

## 1. Standard Response Envelope

### Success (`200 OK` / `201 Created`)
```json
{
  "success": true,
  "message": "Human readable summary.",
  "data": { ... }
}
```
Paginated list endpoints also include `page`, `limit`, `total`, and `totalPages`.

### Error (`400` / `401` / `403` / `404` / `409` / `413` / `415` / `429` / `500`)
```json
{
  "success": false,
  "message": "End date must be on or after the start date.",
  "errors": [
    {
      "field": "endDate",
      "message": "End date must be on or after the start date."
    }
  ]
}
```
*Note: Stack traces, raw Mongoose internals, passwords, and database connection strings are never included in API responses.*

---

## 2. Endpoint Summary Table

| Method | Path | Access | Success | Error Codes | Description |
|---|---|---|---|---|---|
| `GET` | `/api/health` | Public | `200` | `500` | API & MongoDB health status |
| `POST` | `/api/auth/register` | Public | `201` | `400, 403, 409` | Register a new `employee` account (ignores `role` in body) |
| `POST` | `/api/auth/login` | Public (Rate-limited) | `200` | `400, 401, 403, 429` | Authenticate user & regenerate session |
| `POST` | `/api/auth/logout` | Auth | `200` | `401` | Destroy session and clear cookie |
| `GET` | `/api/auth/me` | Auth | `200` | `401` | Return currently signed-in user |
| `PATCH` | `/api/auth/change-password` | Auth | `200` | `400, 401` | Verify current password and set new password |
| `GET` | `/api/applications/balance/me` | Employee | `200` | `401, 403` | Per-leave-type annual balance (`maxDaysPerYear`, `usedDays`, `pendingDays`, `remainingDays`) |
| `GET` | `/api/applications` | Auth | `200` | `401` | List own applications (Employee) or all with filters (Admin) |
| `GET` | `/api/applications/:id` | Owner or Admin | `200` | `400, 401, 403, 404` | Retrieve populated leave application by ID |
| `POST` | `/api/applications` | Employee | `201` | `400, 401, 403, 409, 413, 415` | Submit a new leave application (`multipart/form-data` or JSON) |
| `PUT` | `/api/applications/:id` | Employee (Owner, Pending) | `200` | `400, 401, 403, 404, 409, 413, 415` | Edit a `Pending` leave application |
| `PATCH` | `/api/applications/:id/review` | Admin | `200` | `400, 401, 403, 404, 409` | Approve or Reject a `Pending` application (remarks required on Reject) |
| `DELETE` | `/api/applications/:id` | Employee (Pending) or Admin | `200` | `400, 401, 403, 404` | Cancel/delete application and its uploaded file |
| `GET` | `/api/applications/:id/document` | Owner or Admin | `200` | `400, 401, 403, 404` | Authorized stream of attached PDF/JPG/PNG |
| `GET` | `/api/leave-types` | Auth | `200` | `401` | List active leave types (or all with `?all=true` for Admin) |
| `GET` | `/api/leave-types/:id` | Auth | `200` | `400, 401, 404` | Get single leave type |
| `POST` | `/api/leave-types` | Admin | `201` | `400, 401, 403, 409` | Create new leave category |
| `PUT` | `/api/leave-types/:id` | Admin | `200` | `400, 401, 403, 404, 409` | Update leave category |
| `DELETE` | `/api/leave-types/:id` | Admin | `200` | `400, 401, 403, 404, 409` | Delete unreferenced leave category (409 if in use) |
| `PATCH` | `/api/users/me/profile` | Auth | `200` | `400, 401` | Update own permitted profile fields (`name`, `department`, `position`) |
| `GET` | `/api/users` | Admin | `200` | `401, 403` | Paginated employee/user list with filters |
| `POST` | `/api/users` | Admin | `201` | `400, 401, 403, 409` | Create employee or admin account |
| `GET` | `/api/users/:id` | Admin | `200` | `400, 401, 403, 404` | User profile + application counts + leave balances |
| `PUT` | `/api/users/:id` | Admin | `200` | `400, 401, 403, 404` | Update user account or reset password |
| `DELETE` | `/api/users/:id` | Admin | `200` | `400, 401, 403, 404, 409` | Delete user without applications (409 if applications exist) |
| `GET` | `/api/users/:id/applications` | Admin | `200` | `400, 401, 403, 404` | Retrieve leave history for a specific employee |
| `GET` | `/api/dashboard/admin` | Admin | `200` | `401, 403` | Admin summary stats, leave-type breakdown, and pending queue |
| `GET` | `/api/dashboard/employee` | Employee | `200` | `401, 403` | Employee status counts, balances, and recent requests |
| `GET` | `/api/reports/leaves` | Admin | `200` | `401, 403` | Filtered leave report JSON or CSV (`?format=csv`) |
| `GET` | `/api/logs` | Admin | `200` | `401, 403` | Paginated security activity audit logs |

---

## 3. Command-Line `curl` Examples (with Cookie Jar)

### 3.1 Sign In as Employee and Save Session Cookie
```bash
curl -i -c cookies.txt -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -H "X-Requested-With: XMLHttpRequest" \
  -d "{\"email\":\"juan.delacruz@cvsu.edu.ph\",\"password\":\"Employee@12345\"}"
```

### 3.2 List Leave Types & Get a `leaveTypeId`
```bash
curl -s -b cookies.txt http://localhost:5000/api/leave-types
```

### 3.3 Submit a New Leave Application (`POST /api/applications`)
```bash
curl -i -b cookies.txt -X POST http://localhost:5000/api/applications \
  -H "Content-Type: application/json" \
  -H "X-Requested-With: XMLHttpRequest" \
  -d "{\"leaveType\":\"<LEAVE_TYPE_ID>\",\"startDate\":\"2026-12-14\",\"endDate\":\"2026-12-15\",\"reason\":\"Personal family vacation after semester grading.\"}"
```

### 3.4 Get Leave Application by ID (`GET /api/applications/:id`)
```bash
curl -s -b cookies.txt http://localhost:5000/api/applications/<APPLICATION_ID>
```

### 3.5 Update Pending Leave Application (`PUT /api/applications/:id`)
```bash
curl -i -b cookies.txt -X PUT http://localhost:5000/api/applications/<APPLICATION_ID> \
  -H "Content-Type: application/json" \
  -H "X-Requested-With: XMLHttpRequest" \
  -d "{\"reason\":\"Updated reason while application is still Pending.\"}"
```

### 3.6 Sign In as Administrator & Review Application (`PATCH /api/applications/:id/review`)
```bash
curl -i -c admin_cookies.txt -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -H "X-Requested-With: XMLHttpRequest" \
  -d "{\"email\":\"admin@cvsu.edu.ph\",\"password\":\"Admin@12345\"}"

curl -i -b admin_cookies.txt -X PATCH http://localhost:5000/api/applications/<APPLICATION_ID>/review \
  -H "Content-Type: application/json" \
  -H "X-Requested-With: XMLHttpRequest" \
  -d "{\"status\":\"Approved\",\"adminRemarks\":\"Approved by the CEIT Dean's Office.\"}"
```

### 3.7 Delete Leave Application (`DELETE /api/applications/:id`)
```bash
curl -i -b admin_cookies.txt -X DELETE http://localhost:5000/api/applications/<APPLICATION_ID> \
  -H "X-Requested-With: XMLHttpRequest"
```
