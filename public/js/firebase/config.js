/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/firebase/config.js
 * Purpose: Firebase App, Authentication, and Cloud Firestore Initialization
 * SDK Version: Firebase v10.12.2 Modular ES Modules (Direct CDN)
 * ==============================================================================
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { 
  getAuth, 
  setPersistence, 
  browserLocalPersistence 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { 
  getFirestore, 
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/**
 * ------------------------------------------------------------------------------
 * FIREBASE PROJECT CREDENTIALS
 * ------------------------------------------------------------------------------
 * Replace these placeholder values with your real project configuration from:
 * Firebase Console -> Project Settings -> General -> Your Apps -> Web App (</>)
 */
const firebaseConfig = {
  apiKey: "AIzaSyDummyKey_ReplaceWithYourActualFirebaseApiKey",
  authDomain: "printshop-dbms.firebaseapp.com",
  projectId: "printshop-dbms",
  storageBucket: "printshop-dbms.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890abcdef"
};

/**
 * Validates if the user has replaced placeholder credentials.
 * @returns {boolean}
 */
export function isConfigured() {
  return (
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.includes("DummyKey") &&
    firebaseConfig.projectId !== "printshop-dbms"
  );
}

// 1. Initialize Firebase App
let app;
let auth;
let db;

try {
  app = initializeApp(firebaseConfig);
  
  // 2. Initialize Firebase Authentication with local persistence (keeps employee logged in across tabs/refreshes)
  auth = getAuth(app);
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn("Auth persistence warning:", err.message);
  });

  // 3. Initialize Cloud Firestore
  db = getFirestore(app);

  console.log("✓ Firebase initialized successfully.");
} catch (error) {
  console.error("Firebase Initialization Error:", error);
}

// Export ready-to-use instances and helpers
export { app, auth, db, serverTimestamp, firebaseConfig };
