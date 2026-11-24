/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/views/customer-form.view.js
 * Purpose: Customer Registration View Controller (Validation, Duplicate Checks & Submission)
 * ==============================================================================
 */

import { initAuthGuard } from "../firebase/auth-state.js";
import { customerService } from "../services/customer.service.js";
import { toast } from "../utils/toast.js";
import { 
  validateEmail, 
  validateMobile, 
  validatePostalCode, 
  validateRequired, 
  setFieldInvalid, 
  setFieldValid, 
  resetFormValidation 
} from "../utils/validators.js";
import { generateCustomerId, formatDate } from "../utils/formatters.js";

// Keep track of logged in employee profile
let currentEmployee = null;

// Initialize route protection (ensures only authenticated employees access this form)
initAuthGuard({
  onReady: ({ user, profile }) => {
    currentEmployee = { uid: user.uid, displayName: profile?.fullName || user.email, email: user.email };
    initializeForm();
  }
});

function initializeForm() {
  const form = document.getElementById("customer-register-form");
  const custIdInput = document.getElementById("cust-id");
  const regDateInput = document.getElementById("reg-date");
  const refreshIdBtn = document.getElementById("btn-refresh-id");
  const submitBtn = document.getElementById("btn-submit-customer");

  // Inputs
  const fullNameInput = document.getElementById("full-name");
  const mobileInput = document.getElementById("mobile");
  const emailInput = document.getElementById("email");
  const houseInput = document.getElementById("house-number");
  const streetInput = document.getElementById("street");
  const cityInput = document.getElementById("city");
  const stateInput = document.getElementById("state");
  const postalCodeInput = document.getElementById("postal-code");
  const genderInput = document.getElementById("gender");
  const dobInput = document.getElementById("dob");
  const notesInput = document.getElementById("notes");

  // Setup Sidebar Toggle for Mobile Viewports
  const menuToggleBtn = document.getElementById("menu-toggle-btn");
  const sidebar = document.getElementById("sidebar");
  const sidebarOverlay = document.getElementById("sidebar-overlay");

  if (menuToggleBtn && sidebar) {
    menuToggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("open");
      sidebarOverlay.classList.toggle("active");
    });
    sidebarOverlay.addEventListener("click", () => {
      sidebar.classList.remove("open");
      sidebarOverlay.classList.remove("active");
    });
  }

  // Generate automated Customer ID and current date display
  function refreshGeneratedId() {
    custIdInput.value = generateCustomerId();
    regDateInput.value = formatDate(new Date()) + " (Today)";
  }
  refreshGeneratedId();

  refreshIdBtn.addEventListener("click", () => {
    refreshGeneratedId();
    toast.info("Customer ID Refreshed", custIdInput.value);
  });

  // Real-time input validation on blur
  fullNameInput.addEventListener("blur", () => {
    if (!validateRequired(fullNameInput.value, 3)) {
      setFieldInvalid(fullNameInput, "Full name must be at least 3 characters.");
    } else {
      setFieldValid(fullNameInput);
    }
  });

  mobileInput.addEventListener("blur", () => {
    if (!validateMobile(mobileInput.value)) {
      setFieldInvalid(mobileInput, "Enter a valid 10-digit mobile number.");
    } else {
      setFieldValid(mobileInput);
    }
  });

  emailInput.addEventListener("blur", () => {
    if (!validateEmail(emailInput.value)) {
      setFieldInvalid(emailInput, "Enter a valid email address.");
    } else {
      setFieldValid(emailInput);
    }
  });

  postalCodeInput.addEventListener("blur", () => {
    if (!validatePostalCode(postalCodeInput.value)) {
      setFieldInvalid(postalCodeInput, "Enter a 6-digit postal code.");
    } else {
      setFieldValid(postalCodeInput);
    }
  });

  // Handle Form Submission
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    let isValid = true;

    // Validate Full Name
    if (!validateRequired(fullNameInput.value, 3)) {
      setFieldInvalid(fullNameInput, "Full name is required (minimum 3 characters).");
      isValid = false;
    } else {
      setFieldValid(fullNameInput);
    }

    // Validate Mobile
    if (!validateMobile(mobileInput.value)) {
      setFieldInvalid(mobileInput, "Valid 10-digit mobile number is required.");
      isValid = false;
    } else {
      setFieldValid(mobileInput);
    }

    // Validate Email
    if (!validateEmail(emailInput.value)) {
      setFieldInvalid(emailInput, "Valid email address is required.");
      isValid = false;
    } else {
      setFieldValid(emailInput);
    }

    // Validate House Number
    if (!validateRequired(houseInput.value, 1)) {
      setFieldInvalid(houseInput, "Building or house number is required.");
      isValid = false;
    } else {
      setFieldValid(houseInput);
    }

    // Validate Street
    if (!validateRequired(streetInput.value, 2)) {
      setFieldInvalid(streetInput, "Street or locality is required.");
      isValid = false;
    } else {
      setFieldValid(streetInput);
    }

    // Validate City
    if (!validateRequired(cityInput.value, 2)) {
      setFieldInvalid(cityInput, "City is required.");
      isValid = false;
    } else {
      setFieldValid(cityInput);
    }

    // Validate State
    if (!validateRequired(stateInput.value, 2)) {
      setFieldInvalid(stateInput, "State is required.");
      isValid = false;
    } else {
      setFieldValid(stateInput);
    }

    // Validate Postal Code
    if (!validatePostalCode(postalCodeInput.value)) {
      setFieldInvalid(postalCodeInput, "Valid 6-digit PIN code is required.");
      isValid = false;
    } else {
      setFieldValid(postalCodeInput);
    }

    if (!isValid) {
      toast.warning("Validation Incomplete", "Please correct the highlighted fields before submitting.");
      return;
    }

    // Start loading state
    submitBtn.classList.add("btn-loading");
    submitBtn.disabled = true;

    try {
      // 1. Perform duplicate customer verification
      const dupCheck = await customerService.checkDuplicate(mobileInput.value, emailInput.value);
      if (dupCheck.isDuplicate) {
        if (dupCheck.field === "mobile") {
          setFieldInvalid(mobileInput, "A customer with this mobile number already exists.");
        } else {
          setFieldInvalid(emailInput, "A customer with this email already exists.");
        }
        toast.error(
          "Duplicate Customer Detected",
          `Customer with this ${dupCheck.field} is already in the database (${dupCheck.existingCustomer?.fullName} - ${dupCheck.existingCustomer?.customerId}).`
        );
        submitBtn.classList.remove("btn-loading");
        submitBtn.disabled = false;
        return;
      }

      // 2. Prepare customer payload
      const customerPayload = {
        customerId: custIdInput.value,
        fullName: fullNameInput.value,
        mobile: mobileInput.value,
        email: emailInput.value,
        gender: genderInput.value,
        dob: dobInput.value,
        houseNumber: houseInput.value,
        street: streetInput.value,
        city: cityInput.value,
        state: stateInput.value,
        postalCode: postalCodeInput.value,
        notes: notesInput.value
      };

      // 3. Save to Firestore
      const createdCustomer = await customerService.registerCustomer(customerPayload, currentEmployee);

      toast.success(
        "Registration Complete!",
        `Customer ${createdCustomer.fullName} registered with ID ${createdCustomer.customerId}.`
      );

      // Offer smooth transition: Redirect to customer directory or reset
      setTimeout(() => {
        window.location.href = `customers.html?newCustomer=${createdCustomer.customerId}`;
      }, 1200);

    } catch (error) {
      console.error("Submission Error:", error);
      toast.error("Registration Failed", error.message);
    } finally {
      submitBtn.classList.remove("btn-loading");
      submitBtn.disabled = false;
    }
  });

  // Handle Form Reset
  const resetBtn = document.getElementById("btn-reset-form");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      resetFormValidation(form);
      setTimeout(refreshGeneratedId, 50);
      toast.info("Form Cleared", "Ready for new customer entry.");
    });
  }
}
