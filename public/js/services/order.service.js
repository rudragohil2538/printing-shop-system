/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/services/order.service.js
 * Purpose: Printing Order Service (Order Dispatch, Atomic Balance Updates & Lifecycle)
 * ==============================================================================
 */

import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  increment,
  addDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../firebase/config.js";
import { generateOrderId } from "../utils/formatters.js";

class OrderService {
  /**
   * Create a new printing order and atomically update customer metrics
   * @param {object} orderData
   * @param {object} employeeUser
   * @returns {Promise<object>} Created order object
   */
  async createOrder(orderData, employeeUser) {
    try {
      const orderId = orderData.orderId || generateOrderId();
      const orderRef = doc(db, "orders", orderId);

      // Financial computations
      const copies = Number(orderData.copies) || 1;
      const quantity = Number(orderData.quantity) || 1;
      const unitPrice = Number(orderData.unitPrice) || 0;
      const discount = Number(orderData.discount) || 0;
      
      const subtotal = copies * quantity * unitPrice;
      const totalAmount = Math.max(0, subtotal - discount);
      const amountPaid = Number(orderData.amountPaid) || 0;
      const balanceDue = Math.max(0, totalAmount - amountPaid);

      // Determine Payment Status
      let paymentStatus = "Unpaid";
      if (amountPaid >= totalAmount && totalAmount > 0) {
        paymentStatus = "Paid";
      } else if (amountPaid > 0 && amountPaid < totalAmount) {
        paymentStatus = "Partially Paid";
      }

      const payload = {
        orderId: orderId,
        customerDocId: orderData.customerDocId || orderData.customerId,
        customerId: orderData.customerId,
        customerName: orderData.customerName,
        customerMobile: orderData.customerMobile || "",
        serviceName: orderData.serviceName.trim(),
        category: orderData.category,
        paperSize: orderData.paperSize,
        paperType: orderData.paperType,
        printType: orderData.printType,
        printSide: orderData.printSide,
        copies: copies,
        quantity: quantity,
        unitPrice: unitPrice,
        subtotal: subtotal,
        discount: discount,
        totalAmount: totalAmount,
        amountPaid: amountPaid,
        balanceDue: balanceDue,
        orderStatus: orderData.orderStatus || "Pending",
        paymentStatus: paymentStatus,
        paymentMethod: orderData.paymentMethod || "Cash",
        specialInstructions: orderData.specialInstructions?.trim() || "",
        expectedDeliveryDate: orderData.expectedDeliveryDate || "",
        createdBy: employeeUser?.uid || "system",
        createdByName: employeeUser?.displayName || employeeUser?.email || "Staff",
        orderDate: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // 1. Write order to 'orders' collection
      await setDoc(orderRef, payload);

      // 2. Atomically update parent customer's cumulative metrics
      if (orderData.customerId) {
        const customerRef = doc(db, "customers", orderData.customerId);
        await updateDoc(customerRef, {
          totalOrders: increment(1),
          totalSpent: increment(totalAmount),
          updatedAt: serverTimestamp()
        }).catch((err) => {
          console.warn("Could not increment customer totals directly:", err.message);
        });
      }

      // 3. Write activity log
      await this.logActivity({
        action: "ORDER_CREATED",
        entityType: "order",
        entityId: orderId,
        performedBy: employeeUser?.uid || "system",
        performedByName: employeeUser?.displayName || employeeUser?.email || "Staff",
        details: `Order ${orderId} placed for ${payload.customerName} (${payload.serviceName} - ₹${totalAmount}).`
      });

      return payload;
    } catch (error) {
      console.error("Order Creation Error:", error);
      throw error;
    }
  }

  /**
   * Fetch all printing orders ordered by creation date
   */
  async getAllOrders() {
    try {
      const ordersRef = collection(db, "orders");
      const q = query(ordersRef, orderBy("createdAt", "desc"));
      const snap = await getDocs(q);

      const orders = [];
      snap.forEach((d) => orders.push({ id: d.id, ...d.data() }));
      return orders;
    } catch (error) {
      console.error("Error fetching all orders:", error);
      throw error;
    }
  }

  /**
   * Fetch single order by ID
   */
  async getOrderById(orderId) {
    try {
      const orderRef = doc(db, "orders", orderId);
      const snap = await getDoc(orderRef);
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() };
      }
      return null;
    } catch (error) {
      console.error("Error getting order:", error);
      throw error;
    }
  }

  /**
   * Update order status (Pending -> Processing -> Ready -> Delivered -> Cancelled)
   * @param {string} orderId
   * @param {string} newStatus
   * @param {object} employeeUser
   */
  async updateOrderStatus(orderId, newStatus, employeeUser) {
    try {
      const orderRef = doc(db, "orders", orderId);
      await updateDoc(orderRef, {
        orderStatus: newStatus,
        updatedAt: serverTimestamp()
      });

      await this.logActivity({
        action: "ORDER_STATUS_UPDATED",
        entityType: "order",
        entityId: orderId,
        performedBy: employeeUser?.uid || "system",
        performedByName: employeeUser?.displayName || employeeUser?.email || "Staff",
        details: `Order ${orderId} status changed to ${newStatus}.`
      });

      return true;
    } catch (error) {
      console.error("Error updating order status:", error);
      throw error;
    }
  }

  /**
   * Record payment addition or settlement for an order
   * @param {string} orderId
   * @param {number} additionalPayment
   * @param {string} paymentMethod
   * @param {object} employeeUser
   */
  async recordPayment(orderId, additionalPayment, paymentMethod, employeeUser) {
    try {
      const currentOrder = await this.getOrderById(orderId);
      if (!currentOrder) throw new Error("Order not found.");

      const prevPaid = Number(currentOrder.amountPaid || 0);
      const totalAmount = Number(currentOrder.totalAmount || 0);
      const newPaid = prevPaid + Number(additionalPayment);
      const newBalance = Math.max(0, totalAmount - newPaid);

      let newPaymentStatus = "Unpaid";
      if (newPaid >= totalAmount) {
        newPaymentStatus = "Paid";
      } else if (newPaid > 0) {
        newPaymentStatus = "Partially Paid";
      }

      const orderRef = doc(db, "orders", orderId);
      await updateDoc(orderRef, {
        amountPaid: newPaid,
        balanceDue: newBalance,
        paymentStatus: newPaymentStatus,
        paymentMethod: paymentMethod || currentOrder.paymentMethod,
        updatedAt: serverTimestamp()
      });

      await this.logActivity({
        action: "PAYMENT_RECORDED",
        entityType: "order",
        entityId: orderId,
        performedBy: employeeUser?.uid || "system",
        performedByName: employeeUser?.displayName || employeeUser?.email || "Staff",
        details: `Recorded ₹${additionalPayment} payment for order ${orderId}. New status: ${newPaymentStatus}.`
      });

      return { amountPaid: newPaid, balanceDue: newBalance, paymentStatus: newPaymentStatus };
    } catch (error) {
      console.error("Error recording payment:", error);
      throw error;
    }
  }

  async logActivity(logData) {
    try {
      const logsRef = collection(db, "activityLogs");
      await addDoc(logsRef, {
        ...logData,
        timestamp: serverTimestamp()
      });
    } catch (err) {
      console.warn("Activity log failed:", err.message);
    }
  }
}

export const orderService = new OrderService();
