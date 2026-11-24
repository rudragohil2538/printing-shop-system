/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/views/auth.view.js
 * Purpose: Authentication View Controller (Login, Password Reset & Admin Setup)
 * ==============================================================================
 */

import { authService } from "../services/auth.service.js";
import { toast } from "../utils/toast.js";
import { validateEmail, setFieldInvalid, setFieldValid } from "../utils/validators.js";
import { isConfigured } from "../firebase/config.js";
import { initAuthGuard } from "../firebase/auth-state.js";

// Initialize auth watcher (redirects already-logged-in users directly to dashboard)
initAuthGuard();

document.addEventListener("DOMContentLoaded", () => {
  // Check if Firebase placeholder keys are still in place
  if (!isConfigured()) {
    toast.warning(
      "Firebase Setup Notice",
      "Using demo/placeholder configuration. Please update config.js with your real Firebase Project keys before production use.",
      7000
    );
  }

  // DOM Elements: Login Form
  const loginForm = document.getElementById("login-form");
  const emailInput = document.getElementById("login-email");
  const passwordInput = document.getElementById("login-password");
  const loginSubmitBtn = document.getElementById("btn-login-submit");

  // DOM Elements: Password Reset Modal
  const resetLink = document.getElementById("forgot-password-link");
  const resetModal = document.getElementById("reset-password-modal");
  const resetForm = document.getElementById("reset-password-form");
  const resetEmailInput = document.getElementById("reset-email");
  const resetCloseButtons = document.querySelectorAll(".modal-close-btn");

  // DOM Elements: Admin Setup Modal
  const adminSetupTrigger = document.getElementById("admin-setup-trigger");
  const adminModal = document.getElementById("admin-setup-modal");
  const adminForm = document.getElementById("admin-setup-form");
  const adminCloseButtons = document.querySelectorAll(".admin-modal-close");

  /* --------------------------------------------------------------------------
     1. EMPLOYEE LOGIN HANDLER
     -------------------------------------------------------------------------- */
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let isValid = true;

    // Validate Email
    if (!validateEmail(email)) {
      setFieldInvalid(emailInput, "Please enter a valid email address.");
      isValid = false;
    } else {
      setFieldValid(emailInput);
    }

    // Validate Password
    if (!password || password.length < 6) {
      setFieldInvalid(passwordInput, "Password must be at least 6 characters.");
      isValid = false;
    } else {
      setFieldValid(passwordInput);
    }

    if (!isValid) return;

    // Begin Loading State
    loginSubmitBtn.classList.add("btn-loading");
    loginSubmitBtn.disabled = true;

    try {
      const { user, profile } = await authService.login(email, password);
      toast.success("Login Successful", `Welcome back, ${profile?.fullName || user.email}!`);

      // Redirect to intended route or dashboard
      setTimeout(() => {
        const redirectUrl = sessionStorage.getItem("redirectAfterLogin") || "dashboard.html";
        sessionStorage.removeItem("redirectAfterLogin");
        window.location.href = redirectUrl;
      }, 800);
    } catch (error) {
      loginSubmitBtn.classList.remove("btn-loading");
      loginSubmitBtn.disabled = false;
      toast.error("Authentication Failed", error.message);
    }
  });

  /* --------------------------------------------------------------------------
     2. FORGOT PASSWORD MODAL HANDLER
     -------------------------------------------------------------------------- */
  resetLink.addEventListener("click", (e) => {
    e.preventDefault();
    resetModal.classList.add("active");
    resetEmailInput.value = emailInput.value || "";
    resetEmailInput.focus();
  });

  resetCloseButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      resetModal.classList.remove("active");
    });
  });

  resetForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const resetEmail = resetEmailInput.value.trim();

    if (!validateEmail(resetEmail)) {
      setFieldInvalid(resetEmailInput, "Enter a valid email address.");
      return;
    }

    const submitBtn = document.getElementById("btn-reset-submit");
    submitBtn.classList.add("btn-loading");
    submitBtn.disabled = true;

    try {
      await authService.resetPassword(resetEmail);
      toast.success(
        "Reset Link Dispatched",
        "A password reset link has been sent to your email. Check your inbox."
      );
      resetModal.classList.remove("active");
      resetForm.reset();
    } catch (error) {
      toast.error("Failed to Send Reset Link", error.message);
    } finally {
      submitBtn.classList.remove("btn-loading");
      submitBtn.disabled = false;
    }
  });

  /* --------------------------------------------------------------------------
     3. INITIAL ADMIN SETUP HANDLER
     -------------------------------------------------------------------------- */
  adminSetupTrigger.addEventListener("click", (e) => {
    e.preventDefault();
    adminModal.classList.add("active");
  });

  adminCloseButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      adminModal.classList.remove("active");
    });
  });

  adminForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("admin-name").value.trim();
    const email = document.getElementById("admin-email").value.trim();
    const password = document.getElementById("admin-password").value;
    const phone = document.getElementById("admin-phone").value.trim();

    if (!name || !validateEmail(email) || password.length < 6) {
      toast.warning("Validation Error", "Please provide a valid name, email, and minimum 6-character password.");
      return;
    }

    const submitBtn = document.getElementById("btn-admin-submit");
    submitBtn.classList.add("btn-loading");
    submitBtn.disabled = true;

    try {
      await authService.registerEmployee({
        fullName: name,
        email: email,
        password: password,
        phone: phone,
        role: "admin"
      });

      toast.success("Administrator Created", "Admin account initialized successfully! Logging you in...");
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 1000);
    } catch (error) {
      toast.error("Setup Error", error.message);
    } finally {
      submitBtn.classList.remove("btn-loading");
      submitBtn.disabled = false;
    }
  });
});
