/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/services/auth.service.js
 * Purpose: Employee Authentication, Role Verification & Session Management
 * ==============================================================================
 */

import { 
  signInWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs, 
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "../firebase/config.js";

class AuthService {
  /**
   * Authenticate an employee with email & password
   * @param {string} email
   * @param {string} password
   * @returns {Promise<{user: object, profile: object}>}
   */
  async login(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;

      // Fetch employee profile from Firestore 'employees' collection
      const profile = await this.getEmployeeProfile(user.uid);

      if (profile && profile.isActive === false) {
        // Employee has been deactivated by admin
        await signOut(auth);
        throw new Error("Your account has been deactivated by the administrator. Contact your supervisor.");
      }

      return { user, profile };
    } catch (error) {
      throw new Error(this.formatAuthError(error));
    }
  }

  /**
   * Log out the current employee and clear session
   */
  async logout() {
    try {
      await signOut(auth);
      window.location.href = "login.html";
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    }
  }

  /**
   * Send a password reset email
   * @param {string} email
   */
  async resetPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (error) {
      throw new Error(this.formatAuthError(error));
    }
  }

  /**
   * Retrieve employee profile document from Firestore
   * @param {string} uid
   */
  async getEmployeeProfile(uid) {
    try {
      const docRef = doc(db, "employees", uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { uid, ...docSnap.data() };
      }
      return null;
    } catch (error) {
      console.error("Error fetching employee profile:", error);
      return null;
    }
  }

  /**
   * Initial Setup / Admin Registration
   * Creates an employee document linked to the Firebase Auth UID
   * @param {string} uid
   * @param {object} employeeData
   */
  async createEmployeeProfile(uid, employeeData) {
    try {
      const docRef = doc(db, "employees", uid);
      await setDoc(docRef, {
        fullName: employeeData.fullName || "Printing Staff",
        email: employeeData.email,
        role: employeeData.role || "staff", // "admin" or "staff"
        phone: employeeData.phone || "",
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });

      return true;
    } catch (error) {
      console.error("Error creating employee profile:", error);
      throw error;
    }
  }

  /**
   * Register a new employee (Only available to Admins or during initial system bootstrap)
   * @param {object} data - { email, password, fullName, role, phone }
   */
  async registerEmployee(data) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
      const user = userCredential.user;

      await updateProfile(user, { displayName: data.fullName });

      await this.createEmployeeProfile(user.uid, {
        fullName: data.fullName,
        email: data.email,
        role: data.role || "staff",
        phone: data.phone || ""
      });

      return user;
    } catch (error) {
      throw new Error(this.formatAuthError(error));
    }
  }

  /**
   * Check if any employee exists in the database (used for initial bootstrap)
   */
  async checkIfFirstTimeSetup() {
    try {
      const colRef = collection(db, "employees");
      const snap = await getDocs(colRef);
      return snap.empty;
    } catch (error) {
      return false;
    }
  }

  /**
   * Translates Firebase Auth error codes into clean, professional messages
   */
  formatAuthError(error) {
    const code = error.code || "";
    switch (code) {
      case "auth/invalid-email":
        return "The provided email address is invalid.";
      case "auth/user-disabled":
        return "This employee account has been suspended.";
      case "auth/user-not-found":
        return "No employee account found with this email.";
      case "auth/wrong-password":
      case "auth/invalid-credential":
        return "Incorrect email or password. Please verify your credentials.";
      case "auth/email-already-in-use":
        return "An account with this email address already exists.";
      case "auth/weak-password":
        return "Password is too weak. Please use at least 6 characters.";
      case "auth/too-many-requests":
        return "Access temporarily blocked due to repeated failed attempts. Try again later.";
      case "auth/network-request-failed":
        return "Network connection error. Please check your internet connection.";
      default:
        return error.message || "An authentication error occurred. Please try again.";
    }
  }
}

export const authService = new AuthService();
