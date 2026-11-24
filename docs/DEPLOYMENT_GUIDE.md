# Production Deployment & Hosting Guide
## Printing Shop Customer Management System

---

## 1. Prerequisites Checklist

Before deploying, ensure you have:
1. **Node.js (v18 or higher)** installed on your machine (`node -v`).
2. A **Google / Firebase Account** to access the [Firebase Console](https://console.firebase.google.com).
3. A **GitHub Account** to host your source code repository.

---

## 2. Firebase Cloud Project Setup

### Step 2.1: Create Firebase Project
1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project**, name it (e.g., `printex-management-system`), and disable Google Analytics (or leave enabled) &rarr; Click **Create Project**.

### Step 2.2: Register Web Application
1. In the Project Overview page, click the **Web icon (`</>`)**.
2. App nickname: `Printing Shop Web App`.
3. Check the box: **"Also set up Firebase Hosting for this app"**.
4. Click **Register app**.
5. Copy your unique `firebaseConfig` object and paste it into:
   `public/js/firebase/config.js`

### Step 2.3: Enable Firebase Authentication
1. On the left sidebar, click **Build** &rarr; **Authentication** &rarr; **Get Started**.
2. Under the **Sign-in method** tab, select **Email/Password**.
3. Toggle **Enable** (leave Email link disabled) &rarr; Click **Save**.

### Step 2.4: Create Cloud Firestore Database
1. On the left sidebar, click **Build** &rarr; **Firestore Database** &rarr; **Create Database**.
2. Select a location close to your users (e.g., `asia-south1` for Mumbai).
3. Start in **Production mode** (our security rules will be deployed in the next step).
4. Click **Enable**.

---

## 3. Firebase CLI Setup & Local Linking

Open your terminal in the root project folder:
`C:\Users\Rudra Gohel\.gemini\antigravity\scratch\printing-shop-system`

### Step 3.1: Install Firebase Tools CLI
```bash
npm install -g firebase-tools
```

### Step 3.2: Log in to Firebase
```bash
firebase login
```
*A browser window will open asking you to sign in with your Google account. Grant the requested permissions.*

### Step 3.3: Link Local Project
Link your local directory to your cloud project:
```bash
firebase use --add
```
Select the project you created in Step 2.1 and give it an alias (e.g., `default`).

---

## 4. Deploying Firestore Security Rules & Indexes

Deploy database security rules and compound indexes directly from your project files:
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

**Expected Terminal Output:**
```
✔  firestore: released rules firestore/firestore.rules to cloud.firestore
✔  firestore: deployed indexes in firestore/firestore.indexes.json successfully
✔  Deploy complete!
```

---

## 5. Deploying to Firebase Hosting

Deploy the static web application located in the `public/` directory:
```bash
firebase deploy --only hosting
```

**Expected Terminal Output:**
```
=== Deploying to 'printex-management-system'...

i  deploying hosting
i  hosting[printex-management-system]: beginning deploy...
i  hosting[printex-management-system]: found 28 files in public
✔  hosting[printex-management-system]: file upload complete
✔  hosting: release complete

✔  Deploy complete!

Project Console: https://console.firebase.google.com/project/printex-management-system/overview
Hosting URL: https://printex-management-system.web.app
```

> [!TIP]
> Your application is now live on Google's global CDN with free SSL/HTTPS encryption at `https://<your-project-id>.web.app` and `https://<your-project-id>.firebaseapp.com`.

---

## 6. Git & GitHub Repository Setup

To submit your project or share it with evaluators, push it to GitHub:

### Step 6.1: Create GitHub Repository
1. Go to [GitHub](https://github.com/new).
2. Name the repository: `printing-shop-customer-management-system`.
3. Set visibility to **Public** (or **Private** based on college guidelines).
4. Do not initialize with README or .gitignore (we already have them).
5. Click **Create repository**.

### Step 6.2: Link and Push Local Commits
In your project terminal:
```bash
# Add your GitHub repository as origin
git remote add origin https://github.com/<your-username>/printing-shop-customer-management-system.git

# Set main branch
git branch -M main

# Push all commits to GitHub
git push -u origin main
```

---

## 7. Production Verification & Smoke Test

Once deployed, perform this 3-minute smoke test on your live hosting URL:

1. **Verify HTTPS & SSL:**
   - Open `https://<your-project-id>.web.app`.
   - Ensure the lock icon appears in the browser address bar.
2. **Authorize Hosting Domain in Auth:**
   - In the Firebase Console, go to **Authentication** &rarr; **Settings** &rarr; **Authorized domains**.
   - Verify that `<your-project-id>.web.app` and `<your-project-id>.firebaseapp.com` are listed (Firebase adds them automatically).
3. **Register Initial Administrator:**
   - On the live site, click **Click here to initialize Admin**.
   - Create your master administrator account.
4. **Smoke-Test Customer & Order Creation:**
   - Register one test customer.
   - Dispatch one printing job ticket.
   - Verify that counters update immediately on the Dashboard.
