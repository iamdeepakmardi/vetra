# Chapter 9: Super Admin & Billing Operations

## 1. Overview: The Agency Operations Engine

Vetra provides a dedicated **Super Admin Management Console** accessible via the `admin.*` subdomain (e.g. `admin.vetracrm.com` or `admin.localhost:3000`) or via `/admin` on the main domain.

This console enables platform operators and SaaS owners to:

1. **Provision New Agency Tenants**: Create custom workspace domains with predefined subscription plans, limits, and administrator credentials.
2. **Configure Granular Quotas & Feature Flags**: Override limits on jobs, candidate pool sizes, recruiter seats, and access to the Ask Vetra AI copilot.
3. **Verify Direct UPI & Bank Wire Payments**: Review 12-digit UPI reference numbers (UTR), approve subscription extensions, or reject invalid transactions.
4. **Super Admin Workspace Impersonation**: Seamlessly hop into any agency workspace with full read/write privileges to provide white-glove onboarding or diagnose customer issues.

---

## 2. Agency Workspace Lifecycle Management (`/organizations`)

### 2.1 Provisioning a New Agency Workspace

To onboard a new recruitment agency:

1. In the Super Admin console, click **"Create Workspace"** on the Organizations page.
2. Enter the following parameters:
   - **Agency Name**: (e.g. _"Apex Talent Partners"_).
   - **Workspace Slug**: Unique URL-safe identifier (e.g. `apex-talent`).
   - **Admin Name & Email**: Primary administrator account credentials.
   - **Initial Password**: Temporary password for the agency director.
   - **Subscription Plan**: Select tier (`free`, `pro`, `scale`, `enterprise`).
   - **Valid Until Date**: Initial active subscription duration (e.g., 30-day trial or 1-year contract).
3. **System Execution**:
   - Creates the `organization` document with `_id: "org.<slug>"`.
   - Hashes the initial password with `bcryptjs` and creates the `user` document with role `"client_admin"`.
   - Automatically initializes default quotas (5 seats for Pro, 20 seats for Scale).

### 2.2 Editing Agency Quotas & Feature Flags (`/organizations/[id]`)

Super Admins have real-time control over individual agency capabilities:

| Setting / Flag           | Schema Path                                      | Operational Impact                                                                                                       |
| :----------------------- | :----------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- |
| **Subscription Status**  | `organization.subscriptionStatus`                | `active`, `trial`, `expired`, or `suspended`. Setting to `expired` restricts agency access and displays renewal banners. |
| **Valid Until**          | `organization.validUntil`                        | Timestamp when the workspace expires. Automatically checked on every request by `requireOrg()`.                          |
| **AI Talent Agent**      | `organization.featureFlags.ai_agent`             | Enables or disables access to Ask Vetra copilot and one-click AI candidate sourcing.                                     |
| **Unlimited Jobs**       | `organization.featureFlags.unlimited_jobs`       | Bypasses the 1-job cap for Free tier workspaces.                                                                         |
| **Unlimited Candidates** | `organization.featureFlags.unlimited_candidates` | Bypasses the 25-candidate talent pool limit.                                                                             |
| **Max Recruiter Seats**  | `organization.quotas.maxSeats`                   | Controls the maximum number of recruiter teammate accounts that can be provisioned at `/dashboard/org`.                  |
| **Storage Quota (MB)**   | `organization.quotas.maxStorageMb`               | Storage allowance for candidate CVs and attachments.                                                                     |

---

## 3. Direct UPI & Bank Transfer Billing System (`/payments`)

Vetra includes a native billing workflow designed for direct bank transfers and Indian UPI payments (Google Pay, PhonePe, Paytm, BHIM, IMPS/NEFT), bypassing expensive 3-5% payment gateway aggregator cuts.

```
+-----------------------------------------------------------------------------------+
| 1. Client views /dashboard/billing                                                |
|    - Scans agency UPI QR code or copies VPA / IFSC / Bank Account Details         |
|    - Transfers funds via their mobile banking / UPI application                   |
+----------------------------------------+------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
| 2. Client submits UTR Reference Number                                            |
|    - Submits 12-digit UPI UTR number and selected renewal duration (1, 3, 6, 12 mo)  |
|    - Server Action creates paymentRecord (_type: "paymentRecord", status: "pending") |
+----------------------------------------+------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
| 3. Super Admin verifies transaction at /payments                                  |
|    - Matches UTR reference against bank statement                                 |
|    - Action: Approve or Reject                                                    |
+--------------------+-------------------------------------+------------------------+
                     |                                     |
                     v (Approve)                           v (Reject)
+------------------------------------------+   +------------------------------------+
| 4a. approvePayment(paymentId)            |   | 4b. rejectPayment(paymentId, notes)|
|     - Sets paymentRecord.status="approved"|   |     - Sets status="rejected"       |
|     - Calculates new validUntil date:    |   |     - Records rejection notes      |
|       baseDate.setMonth(+months)         |   |     - Payment flagged on client UI |
|     - Sets org.subscriptionStatus="active"|   +------------------------------------+
|     - Calls clearOrgCache(orgId)         |
+------------------------------------------+
```

### 3.1 Reviewing & Approving Payments

1. Navigate to **Payments Ledger** (`/admin/payments` or `/payments` on admin subdomain).
2. The **Pending Verifications** section lists all unverified client submissions.
3. Review the Workspace Name, Submitted By, UTR / Transaction Reference Number, and Amount (₹ INR).
4. Verify the UTR in your business bank statement.
5. Click **"Approve (+Xm)"**:
   - The backend sets `paymentRecord.status = "approved"`.
   - If the agency’s current `validUntil` is in the future, it adds X months to that date; if expired, it adds X months to `Date.now()`.
   - Updates `subscriptionStatus` to `"active"`.
   - Invalidates the in-memory `orgCache`, immediately restoring full platform access to the agency.

### 3.2 Recording Manual / Cash / Wire Payments

If an agency pays via annual enterprise check, international wire, or cash:

1. Scroll to the **"Record Manual / Offline Payment"** form at `/admin/payments`.
2. Select the target workspace from the dropdown.
3. Enter the amount (₹ INR), extension duration (e.g. 12 Months), and reference number.
4. Click **"Record & Extend"**. The payment record is created directly with status `"approved"` and the agency’s subscription is extended instantly.

---

## 4. Super Admin Impersonation Workflow

When an agency administrator contacts support or requests assistance setting up their recruitment pipelines, Super Admins can log into their workspace without needing the user's password:

1. In the Super Admin console, navigate to **Organizations** and select the agency.
2. Click **"Login / Impersonate Workspace"** in the top action bar.
3. The server action `impersonateWorkspace(orgId)`:
   - Verifies the administrator's active session.
   - Signs a temporary transfer token (5-minute TTL) containing `impersonatedBy: admin.email`.
   - Redirects to `http://yourdomain.com/api/auth/impersonate?token=<JWT>`.
4. The transfer endpoint verifies the token, sets the `vetra_session` cookie, and opens `/dashboard`.
5. **Audit Banner**: While impersonating, the user navigation menu displays:
   `Logged in as: Super Admin (Admin Impersonation) · Impersonated by: admin@vetracrm.com`.
6. To exit, the admin simply clicks **Sign Out** or navigates back to the admin subdomain.
