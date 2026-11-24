/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/services/stats.service.js
 * Purpose: Analytical Aggregation Engine (KPIs, Sales Tally & Audit Feeds)
 * ==============================================================================
 */

import { 
  collection, 
  getDocs, 
  query, 
  orderBy, 
  limit 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../firebase/config.js";

class StatsService {
  /**
   * Aggregates live metrics from Firestore
   */
  async getDashboardMetrics() {
    try {
      // 1. Fetch Customers
      const customersSnap = await getDocs(collection(db, "customers"));
      const customers = [];
      customersSnap.forEach((d) => customers.push({ id: d.id, ...d.data() }));

      // 2. Fetch Orders
      const ordersSnap = await getDocs(collection(db, "orders"));
      const orders = [];
      ordersSnap.forEach((d) => orders.push({ id: d.id, ...d.data() }));

      // 3. Fetch Recent Activity Logs (top 8)
      const logsRef = collection(db, "activityLogs");
      const logsQuery = query(logsRef, orderBy("timestamp", "desc"), limit(8));
      const logsSnap = await getDocs(logsQuery);
      const activityLogs = [];
      logsSnap.forEach((d) => activityLogs.push({ id: d.id, ...d.data() }));

      // Time calculations
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

      // Metric tallies
      let customersRegisteredToday = 0;
      customers.forEach((c) => {
        const time = c.createdAt?.toMillis ? c.createdAt.toMillis() : new Date(c.createdAt || 0).getTime();
        if (time >= startOfToday) {
          customersRegisteredToday++;
        }
      });

      let totalSales = 0;
      let totalBalanceDue = 0;
      let pendingOrders = 0;
      let processingOrders = 0;
      let readyOrders = 0;
      let completedOrders = 0;
      let cancelledOrders = 0;
      let ordersToday = 0;

      const categoryCounts = {};

      orders.forEach((ord) => {
        const time = ord.createdAt?.toMillis ? ord.createdAt.toMillis() : new Date(ord.createdAt || 0).getTime();
        if (time >= startOfToday) {
          ordersToday++;
        }

        const amt = Number(ord.totalAmount) || 0;
        const bal = Number(ord.balanceDue) || 0;

        if (ord.orderStatus !== "Cancelled") {
          totalSales += amt;
          totalBalanceDue += bal;
        }

        switch (ord.orderStatus) {
          case "Delivered":
            completedOrders++;
            break;
          case "Processing":
            processingOrders++;
            break;
          case "Ready for Pickup":
            readyOrders++;
            break;
          case "Cancelled":
            cancelledOrders++;
            break;
          default:
            pendingOrders++;
            break;
        }

        // Category breakdown
        const cat = ord.category || "Other";
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
      });

      // Sort recent registrations
      const recentCustomers = [...customers]
        .sort((a, b) => {
          const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return tB - tA;
        })
        .slice(0, 5);

      // Sort recent printing activities
      const recentOrders = [...orders]
        .sort((a, b) => {
          const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return tB - tA;
        })
        .slice(0, 5);

      return {
        totalCustomers: customers.length,
        customersRegisteredToday,
        totalOrders: orders.length,
        ordersToday,
        totalSales,
        totalBalanceDue,
        pendingOrders,
        processingOrders,
        readyOrders,
        completedOrders,
        cancelledOrders,
        categoryCounts,
        recentCustomers,
        recentOrders,
        activityLogs
      };

    } catch (error) {
      console.error("Dashboard Stats Aggregation Error:", error);
      throw error;
    }
  }
}

export const statsService = new StatsService();
