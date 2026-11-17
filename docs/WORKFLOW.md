# System Workflow — CvSU-CEIT Employee Leave Application System

The diagram below illustrates the end-to-end workflow for **Employees** (Professors, Instructors, Staff) and **Administrators** (CEIT Dean's Office), matching our approved project proposal.

```mermaid
flowchart TD
    Start(["Start: User Opens CvSU-CEIT Leave Portal"]) --> AuthChoice{"Has Account?"}
    AuthChoice -- "No (New Employee)" --> Register["Register Employee Account (/register)"]
    Register --> Login["Sign In with Email & Password (/login)"]
    AuthChoice -- "Yes" --> Login

    Login --> ValidCreds{"Valid Credentials & Active Account?"}
    ValidCreds -- "No" --> LogFail["Record LOGIN_FAILED in Activity Logs & Show Generic Error"]
    LogFail --> Login

    ValidCreds -- "Yes" --> RegenSession["Regenerate Session ID & Record LOGIN_SUCCESS"]
    RegenSession --> RoleCheck{"Check User Role (RBAC)"}

    %% Employee Branch
    RoleCheck -- "role = employee" --> EmpDash["Employee Dashboard (/dashboard): View Counts & Leave Balances"]
    EmpDash --> ApplyForm["Fill Leave Application Form (/apply): Leave Type, Dates, Reason, Supporting Document"]
    ApplyForm --> ValidateLeave{"Valid Dates, No Overlap & Within Annual Balance?"}
    ValidateLeave -- "No" --> FormErrors["Display Inline Validation Errors"]
    FormErrors --> ApplyForm
    ValidateLeave -- "Yes" --> SavePending["Save LeaveApplication as Pending (201) & Log LEAVE_SUBMITTED"]
    SavePending --> EmpTrack["Redirect to Application Detail (/applications/:id) — Real-Time Status Tracking"]
    EmpTrack --> PendingEdit{"Still Pending?"}
    PendingEdit -- "Yes (Optional)" --> EditOrCancel["Employee Can Edit (/applications/:id/edit) or Cancel Request"]
    EditOrCancel --> EmpTrack

    %% Admin Branch
    RoleCheck -- "role = admin" --> AdminDash["Administrator Dashboard (/admin): View Summary Metrics & Charts"]
    AdminDash --> ManageTypes["Manage Employees (/admin/employees) & Leave Categories (/admin/leave-types)"]
    AdminDash --> ReviewQueue["Open Pending Review Queue (/admin/review)"]
    ReviewQueue --> InspectApp["Inspect Application Details & Preview Supporting Document (/admin/applications/:id)"]
    InspectApp --> Decision{"Approve or Reject?"}

    Decision -- "Approve" --> CheckBalApprove{"Within Remaining Annual Balance?"}
    CheckBalApprove -- "Yes" --> SetApproved["Update Status = Approved, Record Reviewer & Timestamp, Log LEAVE_APPROVED"]
    Decision -- "Reject" --> RequireRemarks{"Admin Remarks Provided?"}
    RequireRemarks -- "No" --> RemarksError["Block Rejection (400): Remarks Mandatory on Reject"]
    RemarksError --> InspectApp
    RequireRemarks -- "Yes" --> SetRejected["Update Status = Rejected + Remarks, Record Reviewer & Timestamp, Log LEAVE_REJECTED"]

    SetApproved --> UpdateHistory["Application Updated in MongoDB"]
    SetRejected --> UpdateHistory
    UpdateHistory --> EmpTrack
    UpdateHistory --> AdminReports["Generate / Print Official Leave Report (/admin/reports) & Audit Activity Logs (/admin/logs)"]
```
