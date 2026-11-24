/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/views/customer-list.view.js
 * Purpose: Customer Directory Controller (Search, Filter, Pagination, CSV & Modal CRUD)
 * ==============================================================================
 */

import { initAuthGuard } from "../firebase/auth-state.js";
import { customerService } from "../services/customer.service.js";
import { toast } from "../utils/toast.js";
import { formatCurrency, formatDate } from "../utils/formatters.js";
import { exportToCSV } from "../utils/export-csv.js";
import { validateEmail, validateMobile } from "../utils/validators.js";

let allCustomers = [];
let filteredCustomers = [];
let currentPage = 1;
const rowsPerPage = 10;
let currentEmployee = null;
let customerToDelete = null;

// Initialize route guard
initAuthGuard({
  onReady: ({ user, profile }) => {
    currentEmployee = {
      uid: user.uid,
      displayName: profile?.fullName || user.email,
      role: profile?.role || "staff"
    };
    initCustomerDirectory();
  }
});

async function initCustomerDirectory() {
  setupSidebar();
  setupEventListeners();
  await loadCustomers();
  checkForNewCustomerHighlight();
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

async function loadCustomers() {
  const tbody = document.getElementById("customers-table-body");
  const subtitle = document.getElementById("customer-count-subtitle");

  try {
    allCustomers = await customerService.getAllCustomers();
    filteredCustomers = [...allCustomers];
    subtitle.textContent = `Displaying ${allCustomers.length} registered printing clients`;
    applyFiltersAndRender();
  } catch (error) {
    console.error("Load Customers Error:", error);
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; color: var(--color-danger); padding: 2.5rem;">
          Failed to load customers from Firestore. Check database connection.
        </td>
      </tr>
    `;
    toast.error("Database Error", "Unable to fetch customer records.");
  }
}

function setupEventListeners() {
  const searchInput = document.getElementById("search-input");
  const sortFilter = document.getElementById("sort-filter");
  const dateFilter = document.getElementById("date-filter");
  const resetBtn = document.getElementById("btn-reset-filters");
  const exportBtn = document.getElementById("btn-export-csv");

  // Search input live filtering
  searchInput.addEventListener("input", () => {
    currentPage = 1;
    applyFiltersAndRender();
  });

  // Sort & Date filters
  sortFilter.addEventListener("change", () => {
    currentPage = 1;
    applyFiltersAndRender();
  });

  dateFilter.addEventListener("change", () => {
    currentPage = 1;
    applyFiltersAndRender();
  });

  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    sortFilter.value = "date-desc";
    dateFilter.value = "all";
    currentPage = 1;
    applyFiltersAndRender();
    toast.info("Filters Reset", "Showing all customer records.");
  });

  // CSV Export
  exportBtn.addEventListener("click", handleCSVExport);

  // Modal Close buttons
  document.querySelectorAll(".modal-close-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("edit-customer-modal").classList.remove("active");
      document.getElementById("delete-customer-modal").classList.remove("active");
    });
  });

  // Edit Customer Form Submission
  document.getElementById("edit-customer-form").addEventListener("submit", handleEditSubmit);

  // Delete Customer Confirmation Action
  document.getElementById("btn-confirm-delete").addEventListener("click", handleDeleteConfirm);
}

function applyFiltersAndRender() {
  const query = document.getElementById("search-input").value.trim().toLowerCase();
  const sortType = document.getElementById("sort-filter").value;
  const dateFilter = document.getElementById("date-filter").value;

  // 1. Filter by Search Query
  filteredCustomers = allCustomers.filter((c) => {
    const name = (c.fullName || "").toLowerCase();
    const phone = (c.mobile || "").toLowerCase();
    const email = (c.email || "").toLowerCase();
    const id = (c.customerId || c.id || "").toLowerCase();
    const city = (c.address?.city || "").toLowerCase();

    return (
      name.includes(query) ||
      phone.includes(query) ||
      email.includes(query) ||
      id.includes(query) ||
      city.includes(query)
    );
  });

  // 2. Filter by Date Range
  if (dateFilter !== "all") {
    const now = new Date();
    filteredCustomers = filteredCustomers.filter((c) => {
      if (!c.createdAt) return false;
      const created = c.createdAt.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
      const diffMs = now - created;
      const diffDays = diffMs / (1000 * 60 * 60 * 24);

      if (dateFilter === "today") return diffDays <= 1;
      if (dateFilter === "week") return diffDays <= 7;
      if (dateFilter === "month") return diffDays <= 30;
      return true;
    });
  }

  // 3. Sorting
  filteredCustomers.sort((a, b) => {
    if (sortType === "name-asc") {
      return (a.fullName || "").localeCompare(b.fullName || "");
    }
    if (sortType === "name-desc") {
      return (b.fullName || "").localeCompare(a.fullName || "");
    }
    if (sortType === "spent-desc") {
      return (b.totalSpent || 0) - (a.totalSpent || 0);
    }
    if (sortType === "date-asc") {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return timeA - timeB;
    }
    // Default: date-desc
    const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return timeB - timeA;
  });

  renderTable();
  renderPagination();
}

function renderTable() {
  const tbody = document.getElementById("customers-table-body");
  const emptyState = document.getElementById("empty-state");

  if (filteredCustomers.length === 0) {
    tbody.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  // Calculate slice for current page
  const startIndex = (currentPage - 1) * rowsPerPage;
  const pageRows = filteredCustomers.slice(startIndex, startIndex + rowsPerPage);

  tbody.innerHTML = pageRows
    .map((cust) => {
      const cId = cust.customerId || cust.id;
      const location = [cust.address?.city, cust.address?.state].filter(Boolean).join(", ") || "—";
      const regDate = formatDate(cust.createdAt);
      const totalOrders = cust.totalOrders || 0;
      const totalSpent = formatCurrency(cust.totalSpent || 0);

      return `
        <tr data-customer-id="${cId}">
          <td>
            <a href="customer-profile.html?id=${cId}" class="font-mono font-semibold text-cyan" title="View Customer Profile">
              ${cId}
            </a>
          </td>
          <td class="font-medium">${cust.fullName || "—"}</td>
          <td>${cust.mobile || "—"}</td>
          <td class="text-muted">${cust.email || "—"}</td>
          <td>${location}</td>
          <td style="text-align: center;">
            <span class="badge ${totalOrders > 0 ? "badge-delivered" : "badge-pending"}">
              ${totalOrders}
            </span>
          </td>
          <td style="text-align: right;" class="font-mono font-semibold">${totalSpent}</td>
          <td class="text-muted">${regDate}</td>
          <td style="text-align: center; white-space: nowrap;">
            <div style="display: inline-flex; gap: 0.35rem;">
              <a href="customer-profile.html?id=${cId}" class="btn btn-secondary btn-sm" title="View Profile">
                Profile
              </a>
              <button class="btn btn-outline btn-sm btn-edit" data-id="${cId}" title="Edit Customer">
                Edit
              </button>
              <button class="btn btn-danger-outline btn-sm btn-delete" data-id="${cId}" title="Delete Customer">
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  // Attach Action Listeners
  tbody.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => openEditModal(btn.dataset.id));
  });

  tbody.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", () => openDeleteModal(btn.dataset.id));
  });
}

function renderPagination() {
  const container = document.getElementById("pagination-container");
  const infoEl = document.getElementById("pagination-info");
  const controlsEl = document.getElementById("pagination-controls");

  const total = filteredCustomers.length;
  if (total === 0) {
    infoEl.textContent = "Showing 0 of 0 records";
    controlsEl.innerHTML = "";
    return;
  }

  const totalPages = Math.ceil(total / rowsPerPage);
  const start = (currentPage - 1) * rowsPerPage + 1;
  const end = Math.min(currentPage * rowsPerPage, total);

  infoEl.textContent = `Showing ${start} to ${end} of ${total} customers`;

  let html = `
    <button class="btn btn-outline btn-sm" ${currentPage === 1 ? "disabled" : ""} id="page-prev">
      &larr; Prev
    </button>
  `;

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      html += `
        <button class="btn btn-sm ${i === currentPage ? "btn-primary" : "btn-outline"} page-num" data-page="${i}">
          ${i}
        </button>
      `;
    } else if (i === currentPage - 2 || i === currentPage + 2) {
      html += `<span style="padding: 0 4px; color: var(--color-text-light);">...</span>`;
    }
  }

  html += `
    <button class="btn btn-outline btn-sm" ${currentPage === totalPages ? "disabled" : ""} id="page-next">
      Next &rarr;
    </button>
  `;

  controlsEl.innerHTML = html;

  // Bind pagination clicks
  document.getElementById("page-prev")?.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderTable();
      renderPagination();
    }
  });

  document.getElementById("page-next")?.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderTable();
      renderPagination();
    }
  });

  controlsEl.querySelectorAll(".page-num").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentPage = Number(btn.dataset.page);
      renderTable();
      renderPagination();
    });
  });
}

/* --------------------------------------------------------------------------
   EDIT MODAL LOGIC
   -------------------------------------------------------------------------- */
function openEditModal(customerId) {
  const customer = allCustomers.find((c) => (c.customerId || c.id) === customerId);
  if (!customer) return;

  document.getElementById("edit-customer-id").value = customerId;
  document.getElementById("edit-display-id").value = customerId;
  document.getElementById("edit-full-name").value = customer.fullName || "";
  document.getElementById("edit-mobile").value = customer.mobile || "";
  document.getElementById("edit-email").value = customer.email || "";
  document.getElementById("edit-gender").value = customer.gender || "";
  document.getElementById("edit-dob").value = customer.dob || "";
  document.getElementById("edit-house").value = customer.address?.houseNumber || "";
  document.getElementById("edit-street").value = customer.address?.street || "";
  document.getElementById("edit-city").value = customer.address?.city || "";
  document.getElementById("edit-state").value = customer.address?.state || "";
  document.getElementById("edit-pin").value = customer.address?.postalCode || "";
  document.getElementById("edit-notes").value = customer.notes || "";

  document.getElementById("edit-customer-modal").classList.add("active");
}

async function handleEditSubmit(e) {
  e.preventDefault();
  const customerId = document.getElementById("edit-customer-id").value;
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
    toast.success("Customer Updated", `Changes for ${fullName} saved successfully.`);

    document.getElementById("edit-customer-modal").classList.remove("active");
    await loadCustomers();
  } catch (error) {
    toast.error("Update Failed", error.message);
  } finally {
    saveBtn.classList.remove("btn-loading");
    saveBtn.disabled = false;
  }
}

/* --------------------------------------------------------------------------
   DELETE CONFIRMATION LOGIC
   -------------------------------------------------------------------------- */
function openDeleteModal(customerId) {
  // Enforce Role Restriction: Staff cannot delete
  if (currentEmployee?.role !== "admin") {
    toast.warning(
      "Permission Denied",
      "Only Administrators can delete customer records. Contact your supervisor."
    );
    return;
  }

  const customer = allCustomers.find((c) => (c.customerId || c.id) === customerId);
  if (!customer) return;

  customerToDelete = customer;
  document.getElementById("delete-customer-name").textContent = customer.fullName;
  document.getElementById("delete-customer-id-text").textContent = `ID: ${customer.customerId || customer.id}`;
  document.getElementById("delete-customer-modal").classList.add("active");
}

async function handleDeleteConfirm() {
  if (!customerToDelete) return;
  const deleteBtn = document.getElementById("btn-confirm-delete");

  deleteBtn.classList.add("btn-loading");
  deleteBtn.disabled = true;

  try {
    const cId = customerToDelete.customerId || customerToDelete.id;
    await customerService.deleteCustomer(cId, currentEmployee);
    toast.success("Record Deleted", `Customer ${customerToDelete.fullName} removed.`);

    document.getElementById("delete-customer-modal").classList.remove("active");
    customerToDelete = null;
    await loadCustomers();
  } catch (error) {
    toast.error("Delete Failed", error.message);
  } finally {
    deleteBtn.classList.remove("btn-loading");
    deleteBtn.disabled = false;
  }
}

/* --------------------------------------------------------------------------
   CSV EXPORT HANDLER
   -------------------------------------------------------------------------- */
function handleCSVExport() {
  if (filteredCustomers.length === 0) {
    toast.warning("Export Notice", "No customer records to export.");
    return;
  }

  const columns = [
    { key: "customerId", label: "Customer ID" },
    { key: "fullName", label: "Full Name" },
    { key: "mobile", label: "Mobile Number" },
    { key: "email", label: "Email Address" },
    { key: "gender", label: "Gender" },
    { key: "dob", label: "DOB" },
    { key: "address.houseNumber", label: "House/Building" },
    { key: "address.street", label: "Street" },
    { key: "address.city", label: "City" },
    { key: "address.state", label: "State" },
    { key: "address.postalCode", label: "Postal Code" },
    { key: "totalOrders", label: "Total Orders" },
    { key: "totalSpent", label: "Total Spent (INR)", formatter: (val) => val || 0 },
    { key: "createdAt", label: "Registration Date", formatter: (val) => formatDate(val) },
    { key: "notes", label: "Notes" }
  ];

  try {
    const dateStr = new Date().toISOString().split("T")[0];
    exportToCSV(filteredCustomers, columns, `customers_export_${dateStr}.csv`);
    toast.success("CSV Exported", `Downloaded ${filteredCustomers.length} customer records.`);
  } catch (error) {
    toast.error("Export Failed", error.message);
  }
}

function checkForNewCustomerHighlight() {
  const urlParams = new URLSearchParams(window.location.search);
  const newCustId = urlParams.get("newCustomer");
  if (newCustId) {
    setTimeout(() => {
      const row = document.querySelector(`tr[data-customer-id="${newCustId}"]`);
      if (row) {
        row.style.backgroundColor = "var(--color-accent-light)";
        row.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 500);
  }
}
