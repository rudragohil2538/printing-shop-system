/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/utils/formatters.js
 * Purpose: Currency, Date, Time, and Unique Business ID Formatters
 * ==============================================================================
 */

/**
 * Formats a numeric value into standard Indian Rupee currency format (₹ 1,500.00)
 * @param {number|string} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

/**
 * Formats a timestamp, date string, or Firestore Timestamp object to readable date
 * Output Example: "24 Nov 2026"
 * @param {any} dateVal
 * @returns {string}
 */
export function formatDate(dateVal) {
  if (!dateVal) return "—";
  
  let date;
  // Handle Firestore Timestamp object (has .toDate() method)
  if (typeof dateVal.toDate === "function") {
    date = dateVal.toDate();
  } else if (dateVal instanceof Date) {
    date = dateVal;
  } else {
    date = new Date(dateVal);
  }

  if (isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

/**
 * Formats a timestamp to include exact time
 * Output Example: "24 Nov 2026, 02:45 PM"
 * @param {any} dateVal
 * @returns {string}
 */
export function formatDateTime(dateVal) {
  if (!dateVal) return "—";

  let date;
  if (typeof dateVal.toDate === "function") {
    date = dateVal.toDate();
  } else if (dateVal instanceof Date) {
    date = dateVal;
  } else {
    date = new Date(dateVal);
  }

  if (isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  }).format(date);
}

/**
 * Formats a Date object to YYYY-MM-DD for HTML input[type="date"]
 * @param {Date} date
 * @returns {string}
 */
export function formatDateForInput(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Generates an automated, professional Customer ID
 * Format: CUST-YYYY-XXXX (e.g. CUST-2026-9F3B)
 * @returns {string}
 */
export function generateCustomerId() {
  const year = new Date().getFullYear();
  const randomChars = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `CUST-${year}-${randomChars}`;
}

/**
 * Generates an automated, professional Order ID
 * Format: ORD-YYYY-XXXX (e.g. ORD-2026-8A1C)
 * @returns {string}
 */
export function generateOrderId() {
  const year = new Date().getFullYear();
  const randomChars = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${year}-${randomChars}`;
}

/**
 * Capitalizes the first letter of each word
 * @param {string} text
 * @returns {string}
 */
export function capitalizeWords(text) {
  if (!text) return "";
  return text
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Cleans phone number by removing spaces, hyphens, and brackets
 * @param {string} phone
 * @returns {string}
 */
export function sanitizePhone(phone) {
  if (!phone) return "";
  const cleaned = phone.replace(/[\s\-\(\)\+]/g, "");
  // If 12 digits with 91 prefix, keep last 10
  if (cleaned.length === 12 && cleaned.startsWith("91")) {
    return cleaned.substring(2);
  }
  return cleaned;
}
