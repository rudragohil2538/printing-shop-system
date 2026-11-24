/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/views/dashboard.view.js
 * Purpose: Dashboard View Controller (Real-Time Metrics, Visual Charts & Activity Feed)
 * ==============================================================================
 */

import { initAuthGuard } from "../firebase/auth-state.js";
import { statsService } from "../services/stats.service.js";
import { formatCurrency, formatDate, formatDateTime } from "../utils/formatters.js";
import { toast } from "../utils/toast.js";

initAuthGuard({
  onReady: ({ user, profile }) => {
    const greetingEl = document.getElementById("dash-greeting-name");
    if (greetingEl) {
      greetingEl.textContent = profile?.fullName || user.email.split("@")[0];
    }
    initDashboard();
  }
});

async function initDashboard() {
  setupSidebar();
  await loadAndRenderMetrics();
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

async function loadAndRenderMetrics() {
  try {
    const data = await statsService.getDashboardMetrics();

    // 1. Populate 8 Top Stat Cards
    document.getElementById("stat-total-customers").textContent = data.totalCustomers;
    document.getElementById("stat-cust-today").textContent = `+${data.customersRegisteredToday} registered today`;

    document.getElementById("stat-total-sales").textContent = formatCurrency(data.totalSales);
    document.getElementById("stat-total-orders").textContent = data.totalOrders;
    document.getElementById("stat-orders-today").textContent = `${data.ordersToday} placed today`;

    document.getElementById("stat-total-balance").textContent = formatCurrency(data.totalBalanceDue);
    document.getElementById("stat-pending-count").textContent = data.pendingOrders;
    document.getElementById("stat-processing-count").textContent = data.processingOrders;
    document.getElementById("stat-ready-count").textContent = data.readyOrders;
    document.getElementById("stat-delivered-count").textContent = data.completedOrders;

    // 2. Render Category Breakdown Bars
    renderCategoryChart(data.categoryCounts, data.totalOrders);

    // 3. Render Status Distribution Breakdown
    renderStatusDistribution(data);

    // 4. Render Recent Customers Table
    renderRecentCustomers(data.recentCustomers);

    // 5. Render Recent Activities Audit Feed
    renderActivityFeed(data.activityLogs);

  } catch (error) {
    console.error("Dashboard Render Error:", error);
    toast.error("Dashboard Error", "Failed to retrieve live statistics from Cloud Firestore.");
  }
}

function renderCategoryChart(categoryCounts, totalOrders) {
  const container = document.getElementById("category-chart-container");
  const categories = Object.keys(categoryCounts);

  if (categories.length === 0 || totalOrders === 0) {
    container.innerHTML = `
      <div class="text-center text-muted" style="padding: 2rem;">
        No printing orders recorded yet. As orders are placed, category statistics will appear here.
      </div>
    `;
    return;
  }

  // Sort descending by count
  categories.sort((a, b) => categoryCounts[b] - categoryCounts[a]);

  container.innerHTML = categories
    .slice(0, 6)
    .map((cat) => {
      const count = categoryCounts[cat];
      const pct = Math.round((count / totalOrders) * 100);
      return `
        <div class="bar-chart-row">
          <span class="bar-chart-label" title="${cat}">${cat}</span>
          <div class="bar-chart-track">
            <div class="bar-chart-fill" style="width: ${pct}%;"></div>
          </div>
          <span class="bar-chart-val font-mono">${count} (${pct}%)</span>
        </div>
      `;
    })
    .join("");
}

function renderStatusDistribution(data) {
  const container = document.getElementById("status-distribution-container");
  const total = data.totalOrders || 1;

  const deliveredPct = Math.round((data.completedOrders / total) * 100);
  const inProgress = data.pendingOrders + data.processingOrders + data.readyOrders;
  const inProgressPct = Math.round((inProgress / total) * 100);
  const cancelledPct = Math.round((data.cancelledOrders / total) * 100);

  container.innerHTML = `
    <div style="display: flex; height: 18px; border-radius: var(--radius-full); overflow: hidden; margin-bottom: 1.5rem; background-color: var(--color-bg-page); border: 1px solid var(--color-border);">
      <div style="width: ${deliveredPct}%; background-color: var(--color-success);" title="Delivered: ${deliveredPct}%"></div>
      <div style="width: ${inProgressPct}%; background-color: var(--color-accent-cyan);" title="In Progress: ${inProgressPct}%"></div>
      <div style="width: ${cancelledPct}%; background-color: var(--color-danger);" title="Cancelled: ${cancelledPct}%"></div>
    </div>

    <div style="display: flex; flex-direction: column; gap: 0.75rem; font-size: var(--font-size-xs);">
      <div class="flex items-center justify-between">
        <span class="flex items-center gap-2">
          <span style="width: 10px; height: 10px; background-color: var(--color-success); border-radius: 50%;"></span>
          <span>Delivered & Completed</span>
        </span>
        <strong class="font-mono">${data.completedOrders} orders (${deliveredPct}%)</strong>
      </div>

      <div class="flex items-center justify-between">
        <span class="flex items-center gap-2">
          <span style="width: 10px; height: 10px; background-color: var(--color-accent-cyan); border-radius: 50%;"></span>
          <span>In Production & Queue (Pending, Processing, Ready)</span>
        </span>
        <strong class="font-mono">${inProgress} orders (${inProgressPct}%)</strong>
      </div>

      <div class="flex items-center justify-between">
        <span class="flex items-center gap-2">
          <span style="width: 10px; height: 10px; background-color: var(--color-danger); border-radius: 50%;"></span>
          <span>Cancelled / Aborted</span>
        </span>
        <strong class="font-mono">${data.cancelledOrders} orders (${cancelledPct}%)</strong>
      </div>
    </div>
  `;
}

function renderRecentCustomers(customers) {
  const tbody = document.getElementById("recent-customers-tbody");
  if (!customers || customers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted" style="padding: 2rem;">No customers registered yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = customers
    .map((c) => {
      const cId = c.customerId || c.id;
      return `
        <tr>
          <td>
            <a href="customer-profile.html?id=${cId}" class="font-medium text-navy">
              ${c.fullName}
            </a>
            <div class="font-mono text-muted" style="font-size: 0.75rem;">${cId}</div>
          </td>
          <td>${c.mobile || "—"}</td>
          <td class="text-muted">${c.address?.city || "—"}</td>
          <td style="text-align: right;">
            <a href="customer-profile.html?id=${cId}" class="btn btn-outline btn-sm">View</a>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderActivityFeed(logs) {
  const container = document.getElementById("recent-activity-list");
  if (!logs || logs.length === 0) {
    container.innerHTML = `<div class="text-center text-muted" style="padding: 1.5rem;">No activities logged yet.</div>`;
    return;
  }

  container.innerHTML = logs
    .map((log) => {
      const timeStr = log.timestamp ? formatDateTime(log.timestamp) : "Recently";
      return `
        <div style="display: flex; gap: 0.75rem; align-items: flex-start; padding-bottom: 0.75rem; border-bottom: 1px solid var(--color-border);">
          <div style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--color-accent-cyan); margin-top: 5px; flex-shrink: 0;"></div>
          <div style="flex: 1; font-size: var(--font-size-xs);">
            <div style="color: var(--color-primary-dark); font-weight: var(--font-weight-medium);">
              ${log.details || log.action}
            </div>
            <div class="text-muted" style="margin-top: 2px;">
              By ${log.performedByName || "Staff"} &bull; ${timeStr}
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}
