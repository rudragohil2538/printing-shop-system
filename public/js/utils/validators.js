/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/utils/validators.js
 * Purpose: Form Input Validation Engine with Regular Expressions & Helper Routines
 * ==============================================================================
 */

/**
 * Validates email according to RFC standards
 * @param {string} email
 * @returns {boolean}
 */
export function validateEmail(email) {
  if (!email || typeof email !== "string") return false;
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(email.trim());
}

/**
 * Validates 10-digit mobile number
 * Allows optional country code prefix (+91 or 91)
 * @param {string} phone
 * @returns {boolean}
 */
export function validateMobile(phone) {
  if (!phone || typeof phone !== "string") return false;
  // Accepts 10 digits starting with 6, 7, 8, or 9 (standard mobile format)
  // or stripped 10-digit format
  const cleaned = phone.replace(/[\s\-\(\)\+]/g, "");
  const standard10 = /^[6-9]\d{9}$/;
  
  if (cleaned.length === 10) {
    return standard10.test(cleaned);
  } else if (cleaned.length === 12 && cleaned.startsWith("91")) {
    return standard10.test(cleaned.substring(2));
  }
  return false;
}

/**
 * Validates 6-digit postal code (PIN code)
 * @param {string} pin
 * @returns {boolean}
 */
export function validatePostalCode(pin) {
  if (!pin) return false;
  return /^\d{6}$/.test(pin.toString().trim());
}

/**
 * Validates that a number is strictly greater than zero
 * @param {number|string} val
 * @returns {boolean}
 */
export function validatePositiveNumber(val) {
  const num = Number(val);
  return !isNaN(num) && num > 0;
}

/**
 * Validates non-negative number (>= 0)
 * @param {number|string} val
 * @returns {boolean}
 */
export function validateNonNegativeNumber(val) {
  const num = Number(val);
  return !isNaN(num) && num >= 0;
}

/**
 * Checks if a string is non-empty
 * @param {string} val
 * @param {number} minLength
 * @returns {boolean}
 */
export function validateRequired(val, minLength = 1) {
  if (val === null || val === undefined) return false;
  return val.toString().trim().length >= minLength;
}

/**
 * Marks a form field as invalid with a specific error message
 * @param {HTMLElement} inputElement
 * @param {string} message
 */
export function setFieldInvalid(inputElement, message) {
  if (!inputElement) return;
  inputElement.classList.remove("is-valid");
  inputElement.classList.add("is-invalid");

  let feedback = inputElement.parentElement.querySelector(".invalid-feedback");
  if (!feedback) {
    feedback = document.createElement("div");
    feedback.className = "invalid-feedback";
    inputElement.parentElement.appendChild(feedback);
  }
  feedback.textContent = message;
  feedback.style.display = "block";
}

/**
 * Marks a form field as valid
 * @param {HTMLElement} inputElement
 */
export function setFieldValid(inputElement) {
  if (!inputElement) return;
  inputElement.classList.remove("is-invalid");
  inputElement.classList.add("is-valid");

  const feedback = inputElement.parentElement.querySelector(".invalid-feedback");
  if (feedback) {
    feedback.textContent = "";
    feedback.style.display = "none";
  }
}

/**
 * Resets all validation classes from a form
 * @param {HTMLFormElement} formElement
 */
export function resetFormValidation(formElement) {
  if (!formElement) return;
  const inputs = formElement.querySelectorAll(".form-control");
  inputs.forEach((input) => {
    input.classList.remove("is-invalid", "is-valid");
  });
  const feedbacks = formElement.querySelectorAll(".invalid-feedback");
  feedbacks.forEach((fb) => {
    fb.textContent = "";
    fb.style.display = "none";
  });
}
