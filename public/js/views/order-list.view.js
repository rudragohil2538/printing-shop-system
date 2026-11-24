/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/views/order-list.view.js
 * Purpose: Order Records Controller (Search, Filter, Quick Status & Payment Settlement)
 * ==============================================================================
 */

import { initAuthGuard } from "../firebase/auth-state.js";
import { orderService } from "../services/order.service.js";
import { toast } from "../utils/toast.js";
import { formatCurrency, formatDate } from "../utils/formatters.js";

let allOrders = [];
let filteredOrders = [];
let currentEmployee = null;

initAuthGuard({
  onReady: ({ user, profile }) => {
    currentEmployee = {
      uid: user.uid,
      displayName: profile?.fullName || user.email,
      role: profile?.role || "staff"
    };
    initOrderList();
  }
});

async function initOrderList() {
  setupSidebar();
  setupEventListeners();
  await loadOrders();
  checkSearchHighlight();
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

async function loadOrders() {
  const tbody = document.getElementById("orders-table-body");
  const subtitle = document.getElementById("orders-count-subtitle");

  try {
    allOrders = await orderService.getAllOrders();
    filteredOrders = [...allOrders];
    subtitle.textContent = `Displaying ${allOrders.length} printing jobs in database`;
    applyFiltersAndRender();
  } catch (error) {
    console.error("Load Orders Error:", error);
    tbody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align: center; color: var(--color-danger); padding: 2.5rem;">
          Failed to load orders from Firestore.
        </td>
      </tr>
    `;
    toast.error("Database Error", "Failed to load orders.");
  }
}

function setupEventListeners() {
  const searchInput = document.getElementById("order-search-input");
  const statusFilter = document.getElementById("status-filter");
  const paymentFilter = document.getElementById("payment-filter");
  const resetBtn = document.getElementById("btn-reset-order-filters");

  searchInput.addEventListener("input", applyFiltersAndRender);
  statusFilter.addEventListener("change", applyFiltersAndRender);
  paymentFilter.addEventListener("change", applyFiltersAndRender);

  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    statusFilter.value = "all";
    paymentFilter.value = "all";
    applyFiltersAndRender();
    toast.info("Filters Reset", "Showing all order records.");
  });

  // Modal Closures
  document.querySelectorAll(".modal-close-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("status-modal").classList.remove("active");
      document.getElementById("payment-modal").classList.remove("active");
    });
  });

  // Form Submissions
  document.getElementById("status-form").addEventListener("submit", handleStatusSubmit);
  document.getElementById("payment-form").addEventListener("submit", handlePaymentSubmit);
}

function applyFiltersAndRender() {
  const query = document.getElementById("order-search-input").value.trim().toLowerCase();
  const status = document.getElementById("status-filter").value;
  const payment = document.getElementById("payment-filter").value;

  filteredOrders = allOrders.filter((ord) => {
    const oId = (ord.orderId || ord.id || "").toLowerCase();
    const cName = (ord.customerName || "").toLowerCase();
    const cId = (ord.customerId || "").toLowerCase();
    const service = (ord.serviceName || "").toLowerCase();

    const matchesSearch =
      oId.includes(query) || cName.includes(query) || cId.includes(query) || service.includes(query);

    const matchesStatus = status === "all" || ord.orderStatus === status;
    const matchesPayment = payment === "all" || ord.paymentStatus === payment;

    return matchesSearch && matchesStatus && matchesPayment;
  });

  renderTable();
}

function renderTable() {
  const tbody = document.getElementById("orders-table-body");
  const emptyState = document.getElementById("orders-empty-state");

  if (filteredOrders.length === 0) {
    tbody.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  tbody.innerHTML = filteredOrders
    .map((ord) => {
      const oId = ord.orderId || ord.id;
      const specs = `${ord.paperSize || "A4"} &bull; ${ord.paperType || "Standard"}`;
      const qtyText = `${ord.copies || 1} &times; ${ord.quantity || 1} units`;
      const totalAmount = formatCurrency(ord.totalAmount || 0);
      const balanceDue = formatCurrency(ord.balanceDue || 0);
      const deliveryDate = ord.expectedDeliveryDate ? formatDate(ord.expectedDeliveryDate) : "—";

      const statusBadgeClass = getOrderStatusClass(ord.orderStatus);
      const paymentBadgeClass = getPaymentStatusClass(ord.paymentStatus);

      return `
        <tr data-order-id="${oId}">
          <td><span class="font-mono font-semibold text-cyan">${oId}</span></td>
          <td>
            <a href="customer-profile.html?id=${ord.customerId}" class="font-medium text-navy" title="View Customer Profile">
              ${ord.customerName || "Customer"}
            </a>
            <div class="font-mono text-muted" style="font-size: 0.75rem;">${ord.customerId || "—"}</div>
          </td>
          <td>
            <div class="font-medium">${ord.serviceName || "Print Job"}</div>
            <div class="text-muted" style="font-size: 0.75rem;">${specs}</div>
          </td>
          <td class="font-mono">${qtyText}</td>
          <td style="text-align: right;" class="font-mono font-semibold">${totalAmount}</td>
          <td style="text-align: right;" class="font-mono ${ord.balanceDue > 0 ? "text-danger" : "text-success"} font-semibold">
            ${balanceDue}
          </td>
          <td><span class="badge ${statusBadgeClass}">${ord.orderStatus || "Pending"}</span></td>
          <td><span class="badge ${paymentBadgeClass}">${ord.paymentStatus || "Unpaid"}</span></td>
          <td class="text-muted">${deliveryDate}</td>
          <td style="text-align: center; white-space: nowrap;">
            <div style="display: inline-flex; gap: 0.35rem;">
              <button class="btn btn-secondary btn-sm btn-quick-status" data-id="${oId}" title="Update Status">
                Status
              </button>
              <button class="btn btn-outline btn-sm btn-quick-payment" data-id="${oId}" title="Record Payment">
                Pay
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  // Attach button event handlers
  tbody.querySelectorAll(".btn-quick-status").forEach((btn) => {
    btn.addEventListener("click", () => openStatusModal(btn.dataset.id));
  });

  tbody.querySelectorAll(".btn-quick-payment").forEach((btn) => {
    btn.addEventListener("click", () => openPaymentModal(btn.dataset.id));
  });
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
   STATUS MODAL
   -------------------------------------------------------------------------- */
function openStatusModal(orderId) {
  const order = allOrders.find((o) => (o.orderId || o.id) === orderId);
  if (!order) return;

  document.getElementById("status-order-id").value = orderId;
  document.getElementById("status-modal-display-id").textContent = orderId;
  document.getElementById("new-order-status-select").value = order.orderStatus || "Pending";
  document.getElementById("status-modal").classList.add("active");
}

async function handleStatusSubmit(e) {
  e.preventDefault();
  const orderId = document.getElementById("status-order-id").value;
  const newStatus = document.getElementById("new-order-status-select").value;
  const saveBtn = document.getElementById("btn-save-status");

  saveBtn.classList.add("btn-loading");
  saveBtn.disabled = true;

  try {
    await orderService.updateOrderStatus(orderId, newStatus, currentEmployee);
    toast.success("Status Updated", `Order ${orderId} moved to ${newStatus}.`);
    document.getElementById("status-modal").classList.remove("active");
    await loadOrders();
  } catch (error) {
    toast.error("Update Failed", error.message);
  } finally {
    saveBtn.classList.remove("btn-loading");
    saveBtn.disabled = false;
  }
}

/* --------------------------------------------------------------------------
   PAYMENT MODAL
   -------------------------------------------------------------------------- */
function openPaymentModal(orderId) {
  const order = allOrders.find((o) => (o.orderId || o.id) === orderId);
  if (!order) return;

  document.getElementById("payment-order-id").value = orderId;
  document.getElementById("pay-modal-total").textContent = formatCurrency(order.totalAmount || 0);
  document.getElementById("pay-modal-paid").textContent = formatCurrency(order.amountPaid || 0);
  document.getElementById("pay-modal-balance").textContent = formatCurrency(order.balanceDue || 0);

  const amountInput = document.getElementById("additional-payment-amount");
  amountInput.value = order.balanceDue > 0 ? order.balanceDue : 0;
  amountInput.max = order.balanceDue > 0 ? order.balanceDue : 0;

  document.getElementById("payment-modal").classList.add("active");
}

async function handlePaymentSubmit(e) {
  e.preventDefault();
  const orderId = document.getElementById("payment-order-id").value;
  const amount = Number(document.getElementById("additional-payment-amount").value);
  const method = document.getElementById("pay-modal-method").value;
  const saveBtn = document.getElementById("btn-save-payment");

  if (!amount || amount <= 0) {
    toast.warning("Invalid Amount", "Please enter a valid positive payment amount.");
    return;
  }

  saveBtn.classList.add("btn-loading");
  saveBtn.disabled = true;

  try {
    const res = await orderService.recordPayment(orderId, amount, method, currentEmployee);
    toast.success("Payment Recorded", `Received ${formatCurrency(amount)}. Status: ${res.paymentStatus}.`);
    document.getElementById("payment-modal").classList.remove("active");
    await loadOrders();
  } catch (error) {
    toast.error("Payment Failed", error.message);
  } finally {
    saveBtn.classList.remove("btn-loading");
    saveBtn.disabled = false;
  }
}

function checkSearchHighlight() {
  const urlParams = new URLSearchParams(window.location.search);
  const searchId = urlParams.get("search");
  if (searchId) {
    document.getElementById("order-search-input").value = searchId;
    applyFiltersAndRender();
  }
}
