# Academic Project Report
# Printing Shop Customer Management System
### A Cloud-Native NoSQL DBMS Project for Commercial Printing Press Management

**Department of Computer Science & Engineering**  
**Course:** Database Management Systems (DBMS) Laboratory & Project  
**Platform:** Web Application (HTML5, CSS3, Vanilla JavaScript ES Modules, Cloud Firestore, Firebase Auth)  
**Academic Year:** 2026

---

## Table of Contents
1. [Abstract](#1-abstract)
2. [Introduction](#2-introduction)
3. [Problem Statement](#3-problem-statement)
4. [Objectives](#4-objectives)
5. [Scope of the System](#5-scope-of-the-system)
6. [Hardware and Software Requirements](#6-hardware-and-software-requirements)
7. [System Architecture](#7-system-architecture)
8. [Use-Case Diagram](#8-use-case-diagram)
9. [Data Flow Diagrams (Level 0 and Level 1)](#9-data-flow-diagrams)
10. [Database Schema & NoSQL Rationale](#10-database-schema--nosql-rationale)
11. [Collection Relationships & Modeling](#11-collection-relationships--modeling)
12. [CRUD Operations Specification](#12-crud-operations-specification)
13. [Customer Management Module](#13-customer-management-module)
14. [Printing Order Management & Pricing Engine](#14-printing-order-management--pricing-engine)
15. [Security & Role-Based Access Control (RBAC)](#15-security--role-based-access-control-rbac)
16. [User Interface Design & Screens](#16-user-interface-design--screens)
17. [Testing & Quality Assurance](#17-testing--quality-assurance)
18. [Advantages of the System](#18-advantages-of-the-system)
19. [Limitations & Constraints](#19-limitations--constraints)
20. [Future Scope](#20-future-scope)
21. [Conclusion & References](#21-conclusion--references)

---

## 1. Abstract

Traditional commercial printing shops, press hubs, and digital copy centers rely heavily on manual paper registers, physical job tickets, and fragmented spreadsheets to record customer interactions and printing orders. This manual workflow results in data duplication, misplaced order details, inaccurate pricing calculations, uncollected debt balances, and slow customer lookups.

The **Printing Shop Customer Management System** is a professional, web-based digital solution designed to replace manual record-keeping with a centralized, cloud-native database. Developed using **HTML5, CSS3, native Vanilla JavaScript (ES Modules)**, and backed by **Google Cloud Firestore** and **Firebase Authentication**, the application enables authorized employees to register customers, assign unique immutable customer keys, prevent duplicate records, manage custom printing specifications (media size, paper GSM, color modes, and finishing), calculate pricing dynamically, track job production lifecycles, and monitor financial transactions.

A key highlight of this DBMS project is the deliberate implementation of a **NoSQL Document Database Model** rather than a traditional relational SQL database, demonstrating modern web-scale data denormalization, atomic transaction counters, and database-level security rule enforcement.

---

## 2. Introduction

The commercial printing industry operates on high-mix, variable-volume production. Unlike retail businesses that sell pre-packaged goods, print shops sell customized manufacturing services: every customer order involves distinct parameters such as paper weight (GSM), dimensions, single/double-sided passes, quantities, and post-press finishing (lamination, binding, die-cutting).

Managing these workflows on paper registers introduces human error, leading to financial loss and customer dissatisfaction. The Printing Shop Customer Management System provides an end-to-end operational platform that bridges client onboarding, production dispatch, and financial tracking into a unified, responsive web interface.

Built strictly without the overhead of heavy third-party UI or JavaScript frameworks, the software showcases clean separation of concerns, modular software engineering, and production-grade database practices.

---

## 3. Problem Statement

Commercial printing presses face critical operational bottlenecks due to manual data handling:
1. **Inefficient Customer Tracking:** Retrieving a returning customer’s previous paper preferences, visiting card templates, or company billing details requires sifting through paper binders.
2. **Data Redundancy & Fragmentation:** Customer phone numbers and addresses are rewritten across multiple loose receipts, creating inconsistent records.
3. **Billing Inaccuracies:** Mathematical pricing involving copies, quantity multipliers, double-sided sheet fees, and advance deposits is calculated manually, causing frequent undercharging.
4. **Uncollected Accounts Receivable:** Orders are often picked up without verifying whether the balance due was settled.
5. **Absence of Operational Auditability:** Lack of access control permits anyone to alter or delete records without accountability.

---

## 4. Objectives

The primary objectives of this project are:
- To design and implement a centralized, cloud-hosted **NoSQL Document Database** using Google Cloud Firestore.
- To eliminate duplicate customer registrations through automated database queries on phone numbers and email addresses.
- To generate permanent synthetic business keys (`CUST-YYYY-XXXX` and `ORD-YYYY-XXXX`) for unequivocal reference tracking.
- To develop a deterministic **Dynamic Pricing Calculation Engine** that calculates subtotals, applied discounts, taxes, and balances due in real time.
- To track printing jobs through a 5-stage lifecycle: `Pending` &rarr; `Processing` &rarr; `Ready for Pickup` &rarr; `Delivered` &rarr; `Cancelled`.
- To implement **Role-Based Access Control (RBAC)** ensuring only authorized employees access data and only administrators can delete records.
- To provide an executive dashboard with 8 real-time Key Performance Indicators (KPIs) backed by actual database aggregations.
- To enable customer data portability via client-side **RFC 4180 CSV export**.

---

## 5. Scope of the System

### In-Scope:
- Employee authentication with session persistence and password reset.
- Customer onboarding with address decomposition and preference notes.
- Customer management directory with in-memory multi-attribute search, date filters, and pagination.
- Dedicated Customer Profiles with lifetime analytics and order history timelines.
- Printing job configuration supporting 10 industry categories and 8 standard paper stocks.
- Balance due settlement and partial payment tracking.
- Immutable activity auditing (`activityLogs` collection).
- Responsive UI design themed after commercial print machinery.

### Out-of-Scope (Future Enhancements):
- Direct physical integration with press machine hardware/RIP drivers.
- Automated payment gateway integration (e.g., Razorpay/Stripe API webhooks).
- Automated SMS/WhatsApp notification gateway.

---

## 6. Hardware and Software Requirements

### Hardware Requirements:
- **Processor:** Intel Core i3 / AMD Ryzen 3 or higher.
- **RAM:** Minimum 4 GB (8 GB recommended).
- **Storage:** 200 MB free hard drive space for local files.
- **Network:** Active internet connection (minimum 512 kbps) for Cloud Firestore synchronization.
- **Display Resolution:** Minimum 1280 &times; 720 (responsive layouts support mobile viewports down to 360 px width).

### Software Requirements:
- **Operating System:** Windows 10/11, macOS, or Linux.
- **Web Browser:** Modern Chromium or WebKit browser supporting ES Modules (Google Chrome 90+, Microsoft Edge 90+, Mozilla Firefox 88+, Safari 14+).
- **Database Engine:** Google Cloud Firestore (NoSQL Document Store).
- **Authentication Provider:** Firebase Authentication (Identity Platform).
- **Runtime / Dev Server:** Node.js v18+ with `npx serve` or Firebase CLI (`firebase-tools`).
- **Version Control:** Git v2.30+ and GitHub.

---

## 7. System Architecture

The application implements a modern **Serverless 3-Tier Architecture**:

```mermaid
flowchart TD
    subgraph Tier1["1. Presentation Tier (Client Browser)"]
        HTML["Semantic HTML5 Views (Pages & Modals)"]
        CSS["Modular CSS3 Engine (Variables, Components, Responsive Grids)"]
        DOM["DOM Manipulation & Event Listeners"]
        HTML --- CSS
        HTML --- DOM
    end

    subgraph Tier2["2. Application Tier (Native ES Modules)"]
        AuthGuard["Route Guard (auth-state.js)"]
        Services["Business Services (Auth, Customer, Order, Stats)"]
        Utils["Utilities (Toast, Formatters, Validators, CSV Export)"]
        DOM --> AuthGuard
        AuthGuard --> Services
        Services --> Utils
    end

    subgraph Tier3["3. Cloud Data Tier (Google Cloud Backend)"]
        FirebaseAuth["Firebase Auth (Identity Management & Session Persistence)"]
        SecurityEngine{"Firestore Security Rules (RBAC & Schema Engine)"}
        Firestore[("Cloud Firestore (NoSQL Document Database)")]
        Services -->|"Token Auth"| FirebaseAuth
        Services -->|"CRUD Queries"| SecurityEngine
        SecurityEngine -->|"Authorized"| Firestore
    end
```

---

## 8. Use-Case Diagram

```mermaid
flowchart LR
    Staff((Employee / Staff))
    Admin((Administrator))

    subgraph UseCases["Printing Shop Management System"]
        UC1["Employee Login / Password Reset"]
        UC2["Register New Customer"]
        UC3["Search & Browse Customers"]
        UC4["Update Customer Details"]
        UC5["Delete Customer Record"]
        UC6["View Customer Profile & History"]
        UC7["Create Printing Job Ticket"]
        UC8["Update Production Status"]
        UC9["Record Payment & Settle Balance"]
        UC10["Export Customers to CSV"]
        UC11["View Dashboard & Analytics"]
        UC12["Manage Employee Accounts"]
    end

    Staff --> UC1
    Staff --> UC2
    Staff --> UC3
    Staff --> UC4
    Staff --> UC6
    Staff --> UC7
    Staff --> UC8
    Staff --> UC9
    Staff --> UC10
    Staff --> UC11

    Admin --> Staff
    Admin --> UC5
    Admin --> UC12
```

---

## 9. Data Flow Diagrams

### Level 0 DFD (Context Diagram)

```mermaid
flowchart LR
    Employee["Employee / Admin"]
    System["Printing Shop Customer Management System"]
    Firestore[("Cloud Firestore")]
    AuthServer["Firebase Auth"]

    Employee -->|"Credentials & Input Forms"| System
    System -->|"Auth Token & Verification"| AuthServer
    AuthServer -->|"Session JWT"| System
    System -->|"Validated CRUD Payloads"| Firestore
    Firestore -->|"Real-Time Documents & Counters"| System
    System -->|"UI Feedback, Receipts, Dashboard KPIs"| Employee
```

### Level 1 DFD (Decomposed Module Flow)

```mermaid
flowchart TD
    Staff["Employee"] --> P1["1.0 Authentication & Session"]
    P1 -->|"Verify Auth"| D1[("employees")]

    Staff --> P2["2.0 Customer Management"]
    P2 -->|"Duplicate Check & Register"| D2[("customers")]
    D2 -->|"Customer Details"| P2

    Staff --> P3["3.0 Printing Order Management"]
    P3 -->|"Fetch Customer Ref"| D2
    P3 -->|"Create Job Ticket"| D3[("orders")]
    P3 -->|"Atomic Increment Total Orders & Spent"| D2

    P3 --> P4["4.0 Payment Settlement"]
    P4 -->|"Update Balance & Status"| D3

    P1 & P2 & P3 & P4 --> P5["5.0 Audit Logging"]
    P5 -->|"Append Immutable Log"| D4[("activityLogs")]

    D2 & D3 & D4 --> P6["6.0 Dashboard Aggregation"]
    P6 -->|"Real-Time Analytics"| Staff
```

---

## 10. Database Schema & NoSQL Rationale

### Why Cloud Firestore (NoSQL) Instead of Relational SQL?

| Feature | Relational Database (MySQL / PostgreSQL) | Cloud Firestore (NoSQL Document Store) |
| :--- | :--- | :--- |
| **Data Structure** | Strict tabular rows and columns | Flexible hierarchical JSON-like Documents within Collections |
| **Schema Evolution** | Requires altering table schemas with migrations | Schemaless documents allow adding fields without database downtime |
| **Relationships** | Rigid foreign keys resolved via SQL `JOIN`s | Document References and selective lightweight denormalization |
| **Scalability** | Vertical scaling (requires larger CPU/RAM servers) | Automatic horizontal sharding across Google Cloud clusters |
| **Real-time Sync** | Requires manual polling or WebSocket servers | Built-in reactive snapshot listeners update UI immediately |
| **Security Layer** | Handled through backend ORMs / server code | Database-level declarative Security Rules validated at the cloud boundary |

---

## 11. Collection Relationships & Modeling

```mermaid
erDiagram
    employees ||--o{ activityLogs : "audits"
    employees ||--o{ orders : "creates"
    customers ||--o{ orders : "places"

    employees {
        string uid PK "Firebase Auth UID"
        string fullName "Employee name"
        string email "Work email"
        string role "admin or staff"
        string phone "Contact number"
        boolean isActive "Access flag"
        timestamp createdAt "Registration timestamp"
    }

    customers {
        string customerId PK "e.g. CUST-2026-9F3B"
        string fullName "Client name"
        string mobile "10-digit mobile"
        string email "Email address"
        string gender "Optional"
        string dob "Optional"
        map address "House, Street, City, State, PIN"
        number totalOrders "Atomic order counter"
        number totalSpent "Cumulative INR revenue"
        string notes "Print preferences"
        string createdBy "Employee UID"
        timestamp createdAt "Server timestamp"
        timestamp updatedAt "Server timestamp"
    }

    orders {
        string orderId PK "e.g. ORD-2026-8A1C"
        string customerDocId FK "Reference to customer doc"
        string customerId "Denormalized ID"
        string customerName "Denormalized name"
        string customerMobile "Denormalized phone"
        string serviceName "e.g. Visiting Cards"
        string category "Print category"
        string paperSize "A4, A3, etc."
        string paperType "300 GSM, Flex, etc."
        string printType "Color or B&W"
        string printSide "Single or Double"
        number copies "Copies per set"
        number quantity "Volume multiplier"
        number unitPrice "Unit cost (INR)"
        number subtotal "Copies * Qty * Rate"
        number discount "Discount (INR)"
        number totalAmount "Net amount"
        number amountPaid "Amount received"
        number balanceDue "Remaining balance"
        string orderStatus "Pending, Processing, Ready, Delivered, Cancelled"
        string paymentStatus "Unpaid, Partially Paid, Paid"
        string paymentMethod "Cash, UPI, Card, Net Banking"
        string specialInstructions "Finishing notes"
        timestamp orderDate "Booking date"
        string expectedDeliveryDate "Delivery date"
        string createdBy "Employee UID"
        timestamp createdAt "Server timestamp"
        timestamp updatedAt "Server timestamp"
    }

    activityLogs {
        string logId PK "Auto ID"
        string action "Event code"
        string entityType "customer or order"
        string entityId "Target document ID"
        string performedBy "Employee UID"
        string performedByName "Employee display name"
        string details "Human-readable description"
        timestamp timestamp "Server timestamp"
    }
```

---

## 12. CRUD Operations Specification

| Entity | CREATE | READ | UPDATE | DELETE |
| :--- | :--- | :--- | :--- | :--- |
| **Employees** | Initial setup or Admin registration via `authService.registerEmployee()` | Self-read or active employee profile fetch (`getEmployeeProfile()`) | Profile update; role elevation restricted strictly to Admin | Admin delete via Firestore console or management modal |
| **Customers** | Onboarding form via `customerService.registerCustomer()` with duplicate checks | Paginated searchable directory (`getAllCustomers()`) & Profile (`getCustomerById()`) | In-place modal update (`updateCustomer()`) with non-conflicting validation | **Admin Only** via `deleteCustomer()` with confirmation dialog |
| **Orders** | Job ticket dispatch via `orderService.createOrder()` with atomic increments | Master order table (`getAllOrders()`) & customer history query | Status update modal (`updateOrderStatus()`) & Payment recording modal (`recordPayment()`) | **Admin Only** via `deleteDoc(orderRef)` |
| **Activity Logs** | System-dispatched via `logActivity()` upon data mutations | Activity timeline displayed on Dashboard (`getDashboardMetrics()`) | **Disallowed** (Rules: `allow update: if false;`) | **Disallowed** (Rules: `allow delete: if false;`) |

---

## 13. Customer Management Module

The customer management module eliminates paper records:
1. **Automated Primary Key Generation:** The system generates synthetic keys formatted as `CUST-YYYY-XXXX` (e.g., `CUST-2026-4B8F`), preventing reliance on mutable fields like phone numbers.
2. **Duplicate Detection Algorithm:**
   ```javascript
   // Firestore compound duplicate query
   const phoneSnap = await getDocs(query(customersRef, where("mobile", "==", cleanPhone)));
   const emailSnap = await getDocs(query(customersRef, where("email", "==", cleanEmail)));
   ```
   If either returns an existing document whose ID is not the current customer, the transaction is rejected with a warning.
3. **Structured Address Decomposition:** Address data is decomposed into discrete fields (`houseNumber`, `street`, `city`, `state`, `postalCode`), enabling precise geographic sorting and delivery coordination.
4. **Data Portability:** An in-browser CSV generator exports customer rosters directly to `.csv` format.

---

## 14. Printing Order Management & Pricing Engine

### Deterministic Mathematical Calculation Formula:
$$\text{Total Units} = \text{Copies} \times \text{Quantity}$$
$$\text{Base Subtotal} = \text{Total Units} \times \text{Unit Price}$$
$$\text{Total Amount} = \max(0, \text{Base Subtotal} - \text{Discount})$$
$$\text{Balance Due} = \max(0, \text{Total Amount} - \text{Amount Paid})$$

### Payment Status Classification:
$$\text{Payment Status} = \begin{cases} 
\text{"Paid"}, & \text{if } \text{Amount Paid} \ge \text{Total Amount} \land \text{Total Amount} > 0 \\ 
\text{"Partially Paid"}, & \text{if } 0 < \text{Amount Paid} < \text{Total Amount} \\ 
\text{"Unpaid"}, & \text{otherwise} 
\end{cases}$$

### Atomic Counter Synchronization:
When an order is created, Firestore executes an atomic field update:
```javascript
await updateDoc(customerRef, {
  totalOrders: increment(1),
  totalSpent: increment(totalAmount)
});
```
This guarantees that `totalOrders` and `totalSpent` on the customer profile match total billings without recalculating all historical documents on every load.

---

## 15. Security & Role-Based Access Control (RBAC)

Security is implemented at two defense lines:
1. **Client-Side Guard (`auth-state.js`):** Intercepts unauthorized navigation and redirects to `login.html`.
2. **Database Engine Guard (`firestore.rules`):** Evaluated in the cloud. Even if an attacker uses the browser console or Postman to manipulate database endpoints, Firestore denies unauthorized read/write requests.

```
+-------------------------------------------------------------+
|                FIRESTORE SECURITY MATRIX                   |
+-------------------+-----------+-------------+---------------+
| Collection        | Role      | Read/Create | Update/Delete |
+-------------------+-----------+-------------+---------------+
| /employees        | Staff     | Read Only   | Blocked       |
|                   | Admin     | Full Access | Full Access   |
| /customers        | Staff     | Read/Create | Update Only   |
|                   | Admin     | Full Access | Full Access   |
| /orders           | Staff     | Read/Create | Update Only   |
|                   | Admin     | Full Access | Full Access   |
| /activityLogs     | All Staff | Read/Create | IMMUTABLE     |
+-------------------+-----------+-------------+---------------+
```

---

## 16. User Interface Design & Screens

The design language uses a commercial printing aesthetic with **Navy Blue (`#0F172A`)**, **Electric Cyan (`#0284C7`)**, and **Slate Paper (`#F8FAFC`)**:

1. **`login.html` (Authentication Gateway):**
   - Split-screen layout. Left side showcases branding and features; right side provides inputs with real-time validation, forgot-password modal, and first-time admin setup trigger.
2. **`dashboard.html` (Executive Operations Command):**
   - 8 analytical KPI cards, live horizontal bar charts for printing categories, production workflow queue distribution, recent registrations, and activity logs.
3. **`customer-register.html` (Client Onboarding):**
   - 4-section structured form: System Identification, Personal Details, Billing/Delivery Address, and Operational Printing Notes.
4. **`customers.html` (Customer Directory):**
   - Master searchable table with live debounce search, date filters, sorting controls, pagination, update modal, delete confirmation modal, and CSV export.
5. **`customer-profile.html` (Customer Profile & History):**
   - Customer hero card with avatar, 4 aggregated KPI metrics, address dossier, and linked **Printing Purchase History Table**.
6. **`order-create.html` (Job Ticket Dispatch & Live Calculator):**
   - Two-column split layout. Left side configures printing specifications; right side provides a sticky **Live Pricing Summary Receipt** updating balance due as values change.
7. **`orders.html` (Master Printing Order Tracker):**
   - Full queue table with status badges (`Pending`, `Processing`, `Delivered`), quick status modal, and payment recording modal.

---

## 17. Testing & Quality Assurance

A 15-test-case validation suite was executed to verify system behavior:

- **Authentication Tests:** Verified route protection on `dashboard.html`, invalid credential feedback, and first-time admin initialization.
- **Customer Tests:** Confirmed that duplicate mobile numbers and emails are blocked, and verified that 10-digit phone sanitization works properly.
- **Order Calculation Tests:** Verified pricing math:
  $$\text{Copies (2)} \times \text{Qty (50)} \times \text{Rate (₹3.00)} - \text{Discount (₹20)} = \text{₹280.00}$$
- **RBAC Security Tests:** Confirmed that regular staff members cannot delete customer records, while administrators can delete records after confirmation.
- **Data Export Tests:** Verified that the exported CSV matches RFC 4180 standards and opens correctly in spreadsheet software.

---

## 18. Advantages of the System

1. **Replaces Paper Registers:** Centralizes customer records, preventing lost files and manual search delays.
2. **Eliminates Duplicate Records:** Pre-write duplicate detection ensures unique customer entries.
3. **Prevents Financial Leakage:** Live balance due calculations make unpaid balances immediately visible before order pickup.
4. **Cloud-Native Availability:** Hosted on Firebase CDN with automatic global availability and offline browser caching.
5. **Zero Maintenance Serverless Backend:** Automatic scaling with no custom backend servers to patch or maintain.
6. **Transparent Architecture for Academic Evaluation:** Built with native Vanilla JS ES Modules, ensuring readable, reviewable code without bundler obfuscation.

---

## 19. Limitations & Constraints

1. **Requires Internet Connectivity for Cloud Sync:** Cloud Firestore operations require internet connectivity, though cached reads function offline in modern browsers.
2. **Firestore Free Tier Limits:** The Firebase Spark tier allows up to 50,000 document reads and 20,000 writes per day (ample for college evaluation and small-to-medium shops, but high-volume commercial press hubs would require the pay-as-you-go Blaze plan).
3. **Client-Side CSV Generation:** Generating CSVs directly in the browser works well for up to thousands of records, but exporting hundreds of thousands of documents would benefit from server-side batch streaming.

---

## 20. Future Scope

1. **Automated WhatsApp / SMS Order Alerts:** Integrating Twilio or WhatsApp Business API to send notifications when an order transitions to `Ready for Pickup`.
2. **Barcode / QR Code Job Tickets:** Printing scannable QR codes onto physical job tickets so press operators can update order status by scanning the paper ticket.
3. **Payment Gateway Integration:** Integrating Razorpay or Stripe to allow customers to settle balance due online before pickup.
4. **Customer Self-Service Portal:** A customer-facing portal where clients can track print job progress, view invoices, and reorder previous jobs.

---

## 21. Conclusion & References

The **Printing Shop Customer Management System** successfully replaces manual, error-prone paper workflows with a centralized digital DBMS. By combining standard web technologies (HTML5, CSS3, native JavaScript ES Modules) with **Cloud Firestore** and **Firebase Authentication**, the system provides structured customer onboarding, duplicate detection, deterministic pricing calculations, job tracking, and role-based access control.

This project demonstrates practical software engineering, cloud database architecture, and security design suited for commercial print operations and academic evaluation.

### References & Documentation:
1. Google Cloud Firestore Documentation: https://firebase.google.com/docs/firestore
2. Firebase Authentication Guide: https://firebase.google.com/docs/auth
3. MDN Web Docs: JavaScript ES Modules (`import`/`export`): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
4. RFC 4180 Specification for Common Format and MIME Type for CSV Files: https://datatracker.ietf.org/doc/html/rfc4180
5. Modern CSS Custom Properties & Grid Systems: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Grid_Layout
