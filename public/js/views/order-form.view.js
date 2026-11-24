/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/views/order-form.view.js
 * Purpose: Order Creation Controller (Customer Select, Live Pricing Engine & Submission)
 * ==============================================================================
 */

import { initAuthGuard } from "../firebase/auth-state.js";
import { orderService } from "../services/order.service.js";
import { customerService } from "../services/customer.service.js";
import { toast } from "../utils/toast.js";
import { formatCurrency, generateOrderId, formatDateForInput } from "../utils/formatters.js";
import { validateRequired, validatePositiveNumber } from "../utils/validators.js";

let allCustomers = [];
let currentEmployee = null;

initAuthGuard({
  onReady: ({ user, profile }) => {
    currentEmployee = {
      uid: user.uid,
      displayName: profile?.fullName || user.email,
      role: profile?.role || "staff"
    };
    initOrderForm();
  }
});

async function initOrderForm() {
  setupSidebar();
  setupDefaults();
  await loadCustomerDropdown();
  setupCalculationListeners();
  setupFormSubmission();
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

function setupDefaults() {
  document.getElementById("order-id").value = generateOrderId();
  
  // Default delivery date to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById("delivery-date-input").value = formatDateForInput(tomorrow);
}

async function loadCustomerDropdown() {
  const select = document.getElementById("customer-select");
  try {
    allCustomers = await customerService.getAllCustomers();
    
    if (allCustomers.length === 0) {
      select.innerHTML = `<option value="">No registered customers found. Register one first.</option>`;
      toast.warning("Customer Required", "Please register a customer before creating a printing order.");
      return;
    }

    select.innerHTML = `
      <option value="">-- Choose Registered Customer --</option>
      ${allCustomers
        .map(
          (c) =>
            `<option value="${c.customerId || c.id}">
              ${c.customerId || c.id} &bull; ${c.fullName} (${c.mobile || "No phone"})
            </option>`
        )
        .join("")}
    `;

    // Check if ?customerId=... is passed in the URL
    const urlParams = new URLSearchParams(window.location.search);
    const prefillId = urlParams.get("customerId");
    if (prefillId) {
      select.value = prefillId;
      toast.info("Customer Pre-selected", `Client ID: ${prefillId}`);
    }

  } catch (error) {
    console.error("Error loading customers:", error);
    toast.error("Database Error", "Failed to retrieve customers list.");
  }
}

/**
 * Real-time Mathematical Pricing Calculation Engine
 */
function setupCalculationListeners() {
  const copiesInput = document.getElementById("copies-input");
  const qtyInput = document.getElementById("quantity-input");
  const unitPriceInput = document.getElementById("unit-price-input");
  const discountInput = document.getElementById("discount-input");
  const amountPaidInput = document.getElementById("amount-paid-input");
  const paperSizeSelect = document.getElementById("paper-size");
  const paperTypeSelect = document.getElementById("paper-type");
  const printSideSelect = document.getElementById("print-side");
  const printTypeSelect = document.getElementById("print-type");

  const inputsToWatch = [
    copiesInput,
    qtyInput,
    unitPriceInput,
    discountInput,
    amountPaidInput,
    paperSizeSelect,
    paperTypeSelect,
    printSideSelect,
    printTypeSelect
  ];

  inputsToWatch.forEach((elem) => {
    elem.addEventListener("input", recalculatePriceSummary);
    elem.addEventListener("change", recalculatePriceSummary);
  });

  recalculatePriceSummary();
}

function recalculatePriceSummary() {
  const copies = Math.max(1, Number(document.getElementById("copies-input").value) || 1);
  const qty = Math.max(1, Number(document.getElementById("quantity-input").value) || 1);
  const rate = Math.max(0, Number(document.getElementById("unit-price-input").value) || 0);
  const discount = Math.max(0, Number(document.getElementById("discount-input").value) || 0);
  const paid = Math.max(0, Number(document.getElementById("amount-paid-input").value) || 0);

  const totalUnits = copies * qty;
  const subtotal = totalUnits * rate;
  const grandTotal = Math.max(0, subtotal - discount);
  const balance = Math.max(0, grandTotal - paid);

  // Update UI Elements
  document.getElementById("summary-units").textContent = `${totalUnits} total units`;
  document.getElementById("summary-rate").textContent = formatCurrency(rate);
  document.getElementById("summary-subtotal").textContent = formatCurrency(subtotal);
  document.getElementById("summary-discount").textContent = `- ${formatCurrency(discount)}`;
  document.getElementById("summary-grand-total").textContent = formatCurrency(grandTotal);
  document.getElementById("summary-paid").textContent = formatCurrency(paid);
  document.getElementById("summary-balance").textContent = formatCurrency(balance);

  // Update Spec Tags
  const size = document.getElementById("paper-size").value.split(" ")[0];
  const type = document.getElementById("paper-type").value.split(" ")[0];
  const side = document.getElementById("print-side").value;
  const color = document.getElementById("print-type").value.includes("Color") ? "Color" : "B&W";

  document.getElementById("summary-media").textContent = `${size} &bull; ${type}`;
  document.getElementById("summary-mode").textContent = `${side} &bull; ${color}`;

  // Update Balance Pill Badge
  const balancePill = document.getElementById("summary-balance-pill");
  if (balance === 0 && grandTotal > 0) {
    balancePill.className = "balance-due-pill settled";
    balancePill.querySelector("span:first-child").textContent = "Balance Settled:";
  } else {
    balancePill.className = "balance-due-pill unpaid";
    balancePill.querySelector("span:first-child").textContent = "Balance Due on Delivery:";
  }
}

function setupFormSubmission() {
  const form = document.getElementById("order-create-form");
  const submitBtn = document.getElementById("btn-submit-order");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const customerId = document.getElementById("customer-select").value;
    const serviceName = document.getElementById("service-name").value.trim();
    const deliveryDate = document.getElementById("delivery-date-input").value;

    if (!customerId) {
      toast.warning("Customer Selection Missing", "Please select a registered customer.");
      return;
    }

    if (!validateRequired(serviceName, 2)) {
      toast.warning("Service Name Missing", "Please specify the printing job/service title.");
      return;
    }

    if (!deliveryDate) {
      toast.warning("Delivery Date Missing", "Please pick an expected delivery date.");
      return;
    }

    // Find selected customer record
    const customer = allCustomers.find((c) => (c.customerId || c.id) === customerId);

    submitBtn.classList.add("btn-loading");
    submitBtn.disabled = true;

    try {
      const orderPayload = {
        orderId: document.getElementById("order-id").value,
        customerId: customerId,
        customerDocId: customer?.id || customerId,
        customerName: customer?.fullName || "Walk-in Client",
        customerMobile: customer?.mobile || "",
        serviceName: serviceName,
        category: document.getElementById("category-select").value,
        paperSize: document.getElementById("paper-size").value,
        paperType: document.getElementById("paper-type").value,
        printType: document.getElementById("print-type").value,
        printSide: document.getElementById("print-side").value,
        copies: Number(document.getElementById("copies-input").value) || 1,
        quantity: Number(document.getElementById("quantity-input").value) || 1,
        unitPrice: Number(document.getElementById("unit-price-input").value) || 0,
        discount: Number(document.getElementById("discount-input").value) || 0,
        amountPaid: Number(document.getElementById("amount-paid-input").value) || 0,
        paymentMethod: document.getElementById("payment-method-select").value,
        specialInstructions: document.getElementById("instructions-input").value,
        expectedDeliveryDate: deliveryDate,
        orderStatus: "Pending"
      };

      const created = await orderService.createOrder(orderPayload, currentEmployee);

      toast.success(
        "Job Ticket Created!",
        `Order ${created.orderId} booked successfully for ${created.customerName}.`
      );

      setTimeout(() => {
        window.location.href = `orders.html?search=${created.orderId}`;
      }, 1000);

    } catch (error) {
      console.error("Order dispatch error:", error);
      toast.error("Failed to Create Order", error.message);
    } finally {
      submitBtn.classList.remove("btn-loading");
      submitBtn.disabled = false;
    }
  });
}
