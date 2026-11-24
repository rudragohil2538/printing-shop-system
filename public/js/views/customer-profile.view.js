/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/views/customer-profile.view.js
 * Purpose: Customer Profile & Linked Order History View Controller
 * ==============================================================================
 */

import { initAuthGuard } from "../firebase/auth-state.js";
import { customerService } from "../services/customer.service.js";
import { toast } from "../utils/toast.js";
import { formatCurrency, formatDate, formatDateTime } from "../utils/formatters.js";
import { validateEmail, validateMobile } from "../utils/validators.js";
import { collection, query, where, getDocs, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../firebase/config.js";

let customerId = null;
let customerData = null;
let customerOrders = [];
let currentEmployee = null;

initAuthGuard({
  onReady: ({ user, profile }) => {
    currentEmployee = {
      uid: user.uid,
      displayName: profile?.fullName || user.email,
      role: profile?.role || "staff"
    };
    initProfilePage();
  }
});

async function initProfilePage() {
  setupSidebar();

  const urlParams = new URLSearchParams(window.location.search);
  customerId = urlParams.get("id");

  if (!customerId) {
    toast.error("Invalid Request", "No Customer ID specified. Redirecting to directory.");
    setTimeout(() => {
      window.location.href = "customers.html";
    }, 1200);
    return;
  }

  // Pre-bind order creation link with prefilled customer query
  const createOrderBtn = document.getElementById("btn-create-order-for-customer");
  const createFirstOrderBtn = document.getElementById("btn-create-first-order");
  if (createOrderBtn) createOrderBtn.href = `order-create.html?customerId=${customerId}`;
  if (createFirstOrderBtn) createFirstOrderBtn.href = `order-create.html?customerId=${customerId}`;

  setupModalListeners();
  await loadCustomerProfile();
  await loadCustomerOrders();
}

function setupSidebar() {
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
}

async function loadCustomerProfile() {
  try {
    customerData = await customerService.getCustomerById(customerId);
    if (!customerData) {
      toast.error("Not Found", `Customer with ID ${customerId} does not exist.`);
      setTimeout(() => {
        window.location.href = "customers.html";
      }, 1500);
      return;
    }

    renderProfileData(customerData);
  } catch (error) {
    console.error("Profile Load Error:", error);
    toast.error("Database Error", "Failed to retrieve customer information.");
  }
}

function renderProfileData(c) {
  // Hero & Avatar
  const nameEl = document.getElementById("profile-name");
  const idEl = document.getElementById("profile-id-badge");
  const avatarEl = document.getElementById("profile-avatar-circle");
  const mobileEl = document.getElementById("profile-mobile").querySelector("span");
  const emailEl = document.getElementById("profile-email").querySelector("span");
  const regDateEl = document.getElementById("profile-reg-date").querySelector("span");

  const initials = (c.fullName || "C")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);

  if (nameEl) nameEl.textContent = c.fullName || "—";
  if (idEl) idEl.textContent = c.customerId || c.id;
  if (avatarEl) avatarEl.textContent = initials;
  if (mobileEl) mobileEl.textContent = c.mobile || "—";
  if (emailEl) emailEl.textContent = c.email || "—";
  if (regDateEl) regDateEl.textContent = `Registered: ${formatDate(c.createdAt)}`;

  // Address
  document.getElementById("profile-house").textContent = c.address?.houseNumber || "—";
  document.getElementById("profile-street").textContent = c.address?.street || "—";
  document.getElementById("profile-city").textContent = c.address?.city || "—";
  document.getElementById("profile-state").textContent = c.address?.state || "—";
  document.getElementById("profile-pin").textContent = c.address?.postalCode || "—";

  // Demographics & Notes
  document.getElementById("profile-gender").textContent = c.gender || "Not specified";
  document.getElementById("profile-dob").textContent = c.dob ? formatDate(c.dob) : "Not specified";
  document.getElementById("profile-notes").textContent = c.notes || "No additional printing notes or preferences recorded.";

  // Audit Metadata
  document.getElementById("meta-created-by").textContent = c.createdByName || c.createdBy || "System";
  document.getElementById("meta-created-at").textContent = formatDateTime(c.createdAt);
  document.getElementById("meta-updated-at").textContent = formatDateTime(c.updatedAt);
}

async function loadCustomerOrders() {
  const tbody = document.getElementById("customer-orders-tbody");
  const noOrdersState = document.getElementById("no-orders-state");
  const historyCounter = document.getElementById("history-counter-badge");

  try {
    const ordersRef = collection(db, "orders");
    // Query orders placed by this customer (by customerId or customerDocId)
    const q = query(
      ordersRef,
      where("customerId", "==", customerId),
      orderBy("createdAt", "desc")
    );

    const snap = await getDocs(q);
    customerOrders = [];
    snap.forEach((d) => customerOrders.push({ id: d.id, ...d.data() }));

    historyCounter.textContent = `${customerOrders.length} Orders`;

    // Compute Metrics
    let totalSpent = 0;
    let completedCount = 0;
    let pendingCount = 0;

    customerOrders.forEach((order) => {
      if (order.orderStatus !== "Cancelled") {
        totalSpent += Number(order.totalAmount || 0);
      }
      if (order.orderStatus === "Delivered") {
        completedCount++;
      } else if (["Pending", "Processing", "Ready for Pickup"].includes(order.orderStatus)) {
        pendingCount++;
      }
    });

    // Update KPI Stat Cards
    document.getElementById("stat-total-orders").textContent = customerOrders.length;
    document.getElementById("stat-total-spent").textContent = formatCurrency(totalSpent);
    document.getElementById("stat-completed-orders").textContent = completedCount;
    document.getElementById("stat-pending-orders").textContent = pendingCount;

    // Render Table Rows
    if (customerOrders.length === 0) {
      tbody.innerHTML = "";
      noOrdersState.classList.remove("hidden");
      return;
    }

    noOrdersState.classList.add("hidden");

    tbody.innerHTML = customerOrders
      .map((ord) => {
        const oId = ord.orderId || ord.id;
        const specs = `${ord.paperSize || "A4"} &bull; ${ord.paperType || "Standard"}`;
        const qtyText = `${ord.copies || 1} copies &times; ${ord.quantity || 1} sets`;
        const amount = formatCurrency(ord.totalAmount || 0);
        const orderDate = formatDate(ord.createdAt || ord.orderDate);

        // Map status badges
        const statusClass = getOrderStatusClass(ord.orderStatus);
        const paymentClass = getPaymentStatusClass(ord.paymentStatus);

        return `
          <tr>
            <td>
              <a href="orders.html?search=${oId}" class="font-mono font-semibold text-cyan">
                ${oId}
              </a>
            </td>
            <td>
              <div class="font-medium">${ord.serviceName || "Print Job"}</div>
              <span class="text-muted" style="font-size: 0.75rem;">${ord.category || "General"}</span>
            </td>
            <td>${specs}</td>
            <td class="font-mono">${qtyText}</td>
            <td style="text-align: right;" class="font-mono font-semibold">${amount}</td>
            <td><span class="badge ${statusClass}">${ord.orderStatus || "Pending"}</span></td>
            <td><span class="badge ${paymentClass}">${ord.paymentStatus || "Unpaid"}</span></td>
            <td class="text-muted">${orderDate}</td>
          </tr>
        `;
      })
      .join("");

  } catch (error) {
    console.error("Error loading customer orders:", error);
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; color: var(--color-danger); padding: 2rem;">
          Could not load order history for this customer.
        </td>
      </tr>
    `;
  }
}

function getOrderStatusClass(status) {
  switch (status) {
    case "Delivered": return "badge-delivered";
    case "Ready for Pickup": return "badge-ready";
    case "Processing": return "badge-processing";
    case "Cancelled": return "badge-cancelled";
    default: return "badge-pending";
  }
}

function getPaymentStatusClass(payment) {
  switch (payment) {
    case "Paid": return "badge-paid";
    case "Partially Paid": return "badge-partial";
    default: return "badge-unpaid";
  }
}

/* --------------------------------------------------------------------------
   EDIT PROFILE MODAL
   -------------------------------------------------------------------------- */
function setupModalListeners() {
  const editBtn = document.getElementById("btn-edit-profile");
  const modal = document.getElementById("edit-customer-modal");
  const form = document.getElementById("edit-customer-form");

  editBtn.addEventListener("click", () => {
    if (!customerData) return;

    document.getElementById("edit-customer-id").value = customerId;
    document.getElementById("edit-display-id").value = customerData.customerId || customerId;
    document.getElementById("edit-full-name").value = customerData.fullName || "";
    document.getElementById("edit-mobile").value = customerData.mobile || "";
    document.getElementById("edit-email").value = customerData.email || "";
    document.getElementById("edit-gender").value = customerData.gender || "";
    document.getElementById("edit-dob").value = customerData.dob || "";
    document.getElementById("edit-house").value = customerData.address?.houseNumber || "";
    document.getElementById("edit-street").value = customerData.address?.street || "";
    document.getElementById("edit-city").value = customerData.address?.city || "";
    document.getElementById("edit-state").value = customerData.address?.state || "";
    document.getElementById("edit-pin").value = customerData.address?.postalCode || "";
    document.getElementById("edit-notes").value = customerData.notes || "";

    modal.classList.add("active");
  });

  document.querySelectorAll(".modal-close-btn").forEach((btn) => {
    btn.addEventListener("click", () => modal.classList.remove("active"));
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById("btn-save-customer");

    const fullName = document.getElementById("edit-full-name").value.trim();
    const mobile = document.getElementById("edit-mobile").value.trim();
    const email = document.getElementById("edit-email").value.trim();

    if (!fullName || !validateMobile(mobile) || !validateEmail(email)) {
      toast.warning("Validation Error", "Please provide a valid name, 10-digit mobile, and email.");
      return;
    }

    saveBtn.classList.add("btn-loading");
    saveBtn.disabled = true;

    try {
      const updatedPayload = {
        fullName,
        mobile,
        email,
        gender: document.getElementById("edit-gender").value,
        dob: document.getElementById("edit-dob").value,
        houseNumber: document.getElementById("edit-house").value,
        street: document.getElementById("edit-street").value,
        city: document.getElementById("edit-city").value,
        state: document.getElementById("edit-state").value,
        postalCode: document.getElementById("edit-pin").value,
        notes: document.getElementById("edit-notes").value
      };

      await customerService.updateCustomer(customerId, updatedPayload, currentEmployee);
      toast.success("Profile Updated", "Customer details saved successfully.");
      modal.classList.remove("active");
      await loadCustomerProfile();
    } catch (error) {
      toast.error("Update Failed", error.message);
    } finally {
      saveBtn.classList.remove("btn-loading");
      saveBtn.disabled = false;
    }
  });
}
