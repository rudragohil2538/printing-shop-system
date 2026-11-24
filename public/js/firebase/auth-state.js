/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/firebase/auth-state.js
 * Purpose: Central Authentication Route Guard, Session Watcher & UI Hydration
 * ==============================================================================
 */

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth } from "./config.js";
import { authService } from "../services/auth.service.js";

/**
 * Initialize route protection and UI hydration for authenticated pages
 * @param {object} options
 * @param {boolean} options.requireAdmin - Restricts page strictly to admins
 * @param {Function} options.onReady - Callback executed once user profile is loaded
 */
export function initAuthGuard(options = {}) {
  const { requireAdmin = false, onReady = null } = options;
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const isLoginPage = currentPage === "login.html";

  // Watch authentication state changes
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      // User is NOT logged in
      if (!isLoginPage) {
        // Redirect protected pages to login
        sessionStorage.setItem("redirectAfterLogin", window.location.href);
        window.location.replace("login.html");
      }
      return;
    }

    // User IS logged in
    if (isLoginPage) {
      // If already on login page, redirect to dashboard
      window.location.replace("dashboard.html");
      return;
    }

    // Fetch employee business profile from Firestore
    let profile = await authService.getEmployeeProfile(user.uid);

    // Bootstrap fallback: If user exists in Auth but not yet in Firestore 'employees' collection
    if (!profile) {
      console.info("Creating initial administrative profile for first user...");
      await authService.createEmployeeProfile(user.uid, {
        fullName: user.displayName || user.email.split("@")[0],
        email: user.email,
        role: "admin",
        phone: ""
      });
      profile = await authService.getEmployeeProfile(user.uid);
    }

    // Check account active status
    if (profile && profile.isActive === false) {
      alert("Your employee account has been deactivated. Contact the shop manager.");
      await authService.logout();
      return;
    }

    // Enforce role restriction if page requires Admin
    if (requireAdmin && profile?.role !== "admin") {
      alert("Access Restricted: This management feature requires Administrator privileges.");
      window.location.replace("dashboard.html");
      return;
    }

    // Hydrate User details into Sidebar & Topbar UI
    hydrateUserInterface(user, profile);

    // Execute page-specific readiness callback
    if (typeof onReady === "function") {
      onReady({ user, profile });
    }
  });
}

/**
 * Injects logged-in employee details into DOM
 */
function hydrateUserInterface(user, profile) {
  const userNameEl = document.querySelector(".user-name");
  const userRoleEl = document.querySelector(".user-role");
  const userAvatarEl = document.querySelector(".user-avatar");

  const displayName = profile?.fullName || user.displayName || user.email.split("@")[0];
  const role = profile?.role || "staff";

  if (userNameEl) userNameEl.textContent = displayName;
  if (userRoleEl) {
    userRoleEl.innerHTML = `
      <span class="badge badge-${role}">${role.toUpperCase()}</span>
    `;
  }
  if (userAvatarEl) {
    const initials = displayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
    userAvatarEl.textContent = initials || "PS";
  }

  // Bind logout action to all logout buttons
  const logoutButtons = document.querySelectorAll(".btn-logout-icon, .btn-logout, #logout-btn");
  logoutButtons.forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      if (confirm("Are you sure you want to log out of the Printing Shop System?")) {
        await authService.logout();
      }
    });
  });
}
