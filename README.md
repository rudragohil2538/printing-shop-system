# Printing Shop Customer Management System

A web-based DBMS application designed for commercial printing press and print shop operations. It replaces manual paper registers with a centralized, real-time Cloud Firestore database with role-based access control, customer lifecycle management, and dynamic order pricing calculation.

---

## Project Structure & Architecture

```
printing-shop-system/
├── .firebaserc                     # Firebase active project configuration
├── .gitignore                      # Git exclusion rules
├── firebase.json                   # Firebase hosting and Firestore rule mappings
├── package.json                    # Project metadata & local dev scripts
├── server.js                       # Zero-dependency, lightweight local development server
├── README.md                       # Documentation & setup guide
│
├── firestore/                      # Database Configuration
│   ├── firestore.rules             # Cloud Firestore Security & Validation Rules
│   └── firestore.indexes.json      # Compound queries & sorting indexes
│
├── docs/                           # Academic Report, ERDs & Schema Diagrams
│
└── public/                         # Web Presentation Tier (Static Assets)
    ├── index.html                  # Landing / Root Router
    ├── login.html                  # Employee Authentication & Password Reset
    ├── dashboard.html              # Main Analytics & KPI Dashboard
    ├── customers.html              # Customer Directory, CRUD, and CSV Export
    ├── customer-register.html      # Customer Onboarding Form
    ├── customer-profile.html       # Individual Customer Profile & Order History
    ├── orders.html                 # Printing Job Orders List & Tracker
    ├── order-create.html           # New Print Job Specification & Price Calculator
    │
    ├── css/                        # Modular CSS3 Stylesheets
    │   ├── main.css                # Base styling, CSS variables, typography, reset
    │   ├── layout.css              # Responsive sidebar, header, card grids
    │   ├── components.css          # Tables, badges, buttons, modals, toasts
    │   └── forms.css               # Clean form groups, validations, error states
    │
    ├── js/                         # Vanilla JavaScript (ES6+ Modules)
    │   ├── firebase/
    │   │   ├── config.js           # Firebase app initialization & SDK instances
    │   │   └── auth-state.js       # Route guard, session watcher & role protection
    │   │
    │   ├── services/
    │   │   ├── auth.service.js     # Login, logout, password recovery
    │   │   ├── customer.service.js # Customer CRUD, duplicate checks, ID generation
    │   │   ├── order.service.js    # Order lifecycle, calculation, status update
    │   │   └── stats.service.js    # Dashboard metrics, sales tally, aggregated queries
    │   │
    │   ├── utils/
    │   │   ├── validators.js       # Email, phone, paper spec validation regexes
    │   │   ├── formatters.js       # Currency (₹), date/time formatters, ID generator
    │   │   ├── toast.js            # Toast notifications (Success/Warning/Error)
    │   │   └── export-csv.js       # Client-side CSV generation & download
    │   │
    │   └── views/                  # Page-specific View Controllers
    │       ├── auth.view.js        # Handles login & password reset UI
    │       ├── dashboard.view.js   # Renders metrics & real-time activity
    │       ├── customer-list.view.js # Search, filter, table render, pagination
    │       ├── customer-form.view.js # Registration & update form submission
    │       ├── customer-profile.view.js # Profile data & linked order timeline
    │       ├── order-list.view.js  # Order status tracking & filter UI
    │       └── order-form.view.js  # Dynamic pricing calculator & order dispatch
    │
    └── assets/                     # Media & Icons
```

---

## Architectural Principles

1. **Separation of Concerns:** Business logic (fetching, computing, mutating Firestore data) lives exclusively inside `js/services/`. View controllers in `js/views/` only manipulate DOM elements and display responses.
2. **Modular Styling:** CSS is broken down into semantic stylesheets (`main.css`, `layout.css`, `components.css`, `forms.css`) powered by CSS custom properties (variables) for consistent printing-themed design.
3. **No Heavy Bundlers:** Direct ES Module imports (`import { ... } from './...'`) run natively in modern browsers, ensuring high transparency and straightforward college project evaluation.
