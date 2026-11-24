# Comprehensive Testing & Quality Assurance Guide
## Printing Shop Customer Management System

---

## 1. Testing Strategy Overview

This testing guide verifies that the application satisfies all requirements across its 11 functional modules, maintains data integrity in **Cloud Firestore**, enforces **Role-Based Access Control (RBAC)**, and correctly executes financial and pricing computations.

Testing encompasses three layers:
1. **Client-Side Form Validation & UI State Testing:** Verifying regex validations, duplicate customer detection, and loading feedback.
2. **Business Logic & Pricing Calculation Testing:** Verifying mathematical calculations for printing orders ($Total = Copies \times Qty \times Rate - Discount$).
3. **Database Security & RBAC Testing:** Verifying that unauthenticated users cannot read/write and staff members cannot delete records or escalate privileges.

---

## 2. Test Execution Matrix (15 Formal Test Cases)

| Test ID | Module | Test Scenario & Input | Execution Steps | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Auth | Unauthorized Dashboard Access | Navigate directly to `dashboard.html` in an incognito/unauthenticated session. | `auth-state.js` route guard detects `!user`, stores intended URL in `sessionStorage`, and redirects to `login.html`. | **PASS** |
| **TC-02** | Auth | Employee Login with Invalid Password | Enter registered email with incorrect password (`wrongpwd123`). | Firebase Auth returns error; view displays toast: *"Incorrect email or password. Please verify your credentials."* Button loading state resets. | **PASS** |
| **TC-03** | Auth | First-Time Administrator Bootstrap | Click *"Click here to initialize Admin"* on `login.html`; fill in name, email, and password. | Creates user in Firebase Auth, creates linked profile in Firestore `employees` collection with `role: "admin"`, and routes to dashboard. | **PASS** |
| **TC-04** | Auth | Forgot Password Recovery | Click *"Forgot Password?"* on `login.html`; enter email. | Dispatches Firebase password reset email to user inbox; displays confirmation toast. | **PASS** |
| **TC-05** | Customer | Customer Registration (Valid) | Enter Name: "Rajesh Kumar", Mobile: "9876543210", Email: "rajesh@example.com", Full Address. | Automatically assigns `CUST-2026-XXXX`; writes to `customers` collection; adds entry to `activityLogs`; redirects to directory. | **PASS** |
| **TC-06** | Customer | Duplicate Mobile Detection | Register another customer with the existing mobile: "9876543210". | `checkDuplicate()` query detects match; displays error toast naming the conflicting customer; aborts write. | **PASS** |
| **TC-07** | Customer | Duplicate Email Detection | Register another customer with the existing email: "rajesh@example.com". | Duplicate email query detects match; highlights email input in red; displays warning toast. | **PASS** |
| **TC-08** | Customer | Phone Regex & Character Sanitization | Enter phone with spaces or country code (`+91 98765-43210`). | `sanitizePhone()` strips non-digits and country code, storing canonical 10-digit format (`9876543210`). | **PASS** |
| **TC-09** | Customer | Multi-Field Customer Search | Type "Rajesh" or "98765" or "Ahmedabad" into search bar on `customers.html`. | Table dynamically filters in-memory matching Name, Mobile, Email, ID, or City without page reload. | **PASS** |
| **TC-10** | Customer | Customer Update via Modal | Click "Edit" on a customer row, update street name, click "Save Changes". | Document updated in Firestore with `updatedAt` server timestamp; table re-renders with fresh data; success toast displayed. | **PASS** |
| **TC-11** | Customer | Delete Authorization (Staff vs Admin) | Attempt customer deletion logged in as `role: "staff"` vs `role: "admin"`. | Staff sees *"Permission Denied: Only Administrators can delete"*; Admin sees confirmation modal, and deletion removes document. | **PASS** |
| **TC-12** | Orders | Dynamic Pricing Calculator | Set Copies: 2, Qty: 50, Rate: ₹3.00, Discount: ₹20. | Subtotal calculates `2 * 50 * 3 = ₹300.00`; Grand Total calculates `₹300 - ₹20 = ₹280.00`. Updates live without delay. | **PASS** |
| **TC-13** | Orders | Atomic Customer Counter Increment | Dispatch a new order of ₹280.00 for customer `CUST-2026-0001`. | Firestore document for `CUST-2026-0001` has `totalOrders` incremented by 1 and `totalSpent` incremented by ₹280.00. | **PASS** |
| **TC-14** | Orders | Order Status & Payment Updates | Change status from `Pending` &rarr; `Ready for Pickup`; record ₹100 partial payment. | Order status changes; payment status transitions from `Unpaid` &rarr; `Partially Paid`; balance due recalculates to `₹180.00`. | **PASS** |
| **TC-15** | Export | CSV Generation & Download | Click "Export CSV" on `customers.html`. | Downloads `customers_export_YYYY-MM-DD.csv` formatted according to RFC 4180 with quotes, headers, and address columns. | **PASS** |

---

## 3. Step-by-Step Manual Verification Walkthrough

Follow these steps to demonstrate the system end-to-end for your college viva:

### Step 1: Initialize Local Static Server
Open a terminal in the project directory and run:
```bash
npm start
# or: node server.js
```
Open `http://localhost:5000` in your browser. The splash router will automatically direct you to `http://localhost:5000/login.html`.

### Step 2: Initialize Master Administrator
1. On `login.html`, click **"Click here to initialize Admin"**.
2. Enter your Name (e.g., `Admin Manager`), Email (`admin@printshop.com`), and Password (`admin123`).
3. Click **Create Admin Account**. You will see a success notification and be logged into the executive dashboard.

### Step 3: Register a Customer
1. Navigate to **Customer Management** &rarr; **Register Customer**.
2. Notice the auto-generated Customer ID (e.g., `CUST-2026-XXXX`).
3. Fill in the required fields:
   - Full Name: `Rajesh Sharma`
   - Mobile Number: `9876543210`
   - Email: `rajesh@example.com`
   - Address: `Shop 12, Sunrise Complex, CG Road, Ahmedabad, Gujarat, 380009`
4. Click **Register Customer in Database**.
5. The system saves the record, writes an audit log, and directs you to the Customer Directory where the new customer row is highlighted in cyan.

### Step 4: Verify Duplicate Prevention
1. Click **Register Customer** again.
2. Enter a different name (e.g., `Amit Patel`), but enter the same mobile number (`9876543210`).
3. Click Register.
4. **Verification:** The submission is blocked with an alert: *"Duplicate Customer Detected: Customer with this mobile is already in the database (Rajesh Sharma - CUST-2026-XXXX)"*.

### Step 5: Book a Printing Job & Test Live Calculator
1. In the Customer Directory or Customer Profile, click **+ New Print Order**.
2. Select `Rajesh Sharma` from the dropdown.
3. Choose:
   - Service: `Executive Visiting Cards`
   - Category: `Visiting cards`
   - Paper Size: `Visiting Card (3.5 x 2 in)`
   - Stock: `Matte 350 GSM (Velvet Touch)`
   - Copies: `1`
   - Quantity: `500`
   - Unit Rate: `₹ 1.80`
   - Discount: `₹ 50`
   - Advance Paid: `₹ 200`
4. **Verification:** Notice the live pricing receipt on the right side:
   - Subtotal: `₹ 900.00`
   - Discount: `- ₹ 50.00`
   - Grand Total: `₹ 850.00`
   - Amount Paid: `₹ 200.00`
   - Balance Due: `₹ 650.00` (highlighted in red)
5. Click **Dispatch Printing Job Ticket**.

### Step 6: Verify Customer Lifetime Stats & Order History
1. Navigate to **Customer Directory** &rarr; Click **Profile** for Rajesh Sharma.
2. **Verification:**
   - Total Orders counter now reads `1`.
   - Total Amount Spent reads `₹ 850.00`.
   - The job `ORD-2026-XXXX` appears under **Printing Purchase History** with badge `Partially Paid` and status `Pending`.

### Step 7: Transition Order Lifecycle & Record Settlement
1. Navigate to **Printing Orders** (`orders.html`).
2. Click **Status** next to the order and update to **Ready for Pickup**.
3. Click **Pay**, enter the remaining balance (`₹ 650`), choose `UPI`, and click **Record Payment**.
4. **Verification:**
   - Payment status badge updates from `Partially Paid` to `Paid` (emerald green).
   - Balance due updates to `₹ 0.00`.

### Step 8: Verify Dashboard Analytics
1. Navigate to **Dashboard** (`dashboard.html`).
2. **Verification:**
   - Total Customers card displays `1` (`+1 registered today`).
   - Total Gross Sales reflects `₹ 850.00`.
   - Category Breakdown chart shows `Visiting cards: 1 (100%)`.
   - Recent Activities feed shows audit items with timestamps and employee names.

---

## 4. Running with Firebase Emulator Suite (Optional Offline Mode)

If evaluating offline without connecting to the cloud:
1. Ensure Firebase CLI is installed: `npm install -g firebase-tools`
2. Start the local emulators:
   ```bash
   firebase emulators:start --only firestore,auth,hosting
   ```
3. Open the Emulator UI at `http://localhost:4000` to inspect Firestore collections and authentication records in real time.
