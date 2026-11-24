/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/services/customer.service.js
 * Purpose: Customer Data Service (Registration, Duplicate Checks, CRUD, and Logs)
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
  addDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../firebase/config.js";
import { generateCustomerId, sanitizePhone } from "../utils/formatters.js";

class CustomerService {
  /**
   * Check if a customer with the given phone or email already exists in Firestore
   * @param {string} phone
   * @param {string} email
   * @param {string|null} excludeCustomerId - Used during updates to ignore current customer
   * @returns {Promise<{isDuplicate: boolean, field: string|null, existingCustomer: object|null}>}
   */
  async checkDuplicate(phone, email, excludeCustomerId = null) {
    try {
      const customersRef = collection(db, "customers");
      const cleanPhone = sanitizePhone(phone);
      const cleanEmail = email ? email.trim().toLowerCase() : "";

      // 1. Check duplicate mobile number
      if (cleanPhone) {
        const phoneQuery = query(customersRef, where("mobile", "==", cleanPhone));
        const phoneSnap = await getDocs(phoneQuery);

        for (const docSnap of phoneSnap.docs) {
          if (!excludeCustomerId || docSnap.id !== excludeCustomerId) {
            return {
              isDuplicate: true,
              field: "mobile",
              existingCustomer: { id: docSnap.id, ...docSnap.data() }
            };
          }
        }
      }

      // 2. Check duplicate email
      if (cleanEmail) {
        const emailQuery = query(customersRef, where("email", "==", cleanEmail));
        const emailSnap = await getDocs(emailQuery);

        for (const docSnap of emailSnap.docs) {
          if (!excludeCustomerId || docSnap.id !== excludeCustomerId) {
            return {
              isDuplicate: true,
              field: "email",
              existingCustomer: { id: docSnap.id, ...docSnap.data() }
            };
          }
        }
      }

      return { isDuplicate: false, field: null, existingCustomer: null };
    } catch (error) {
      console.error("Duplicate check error:", error);
      throw error;
    }
  }

  /**
   * Register a new printing shop customer
   * @param {object} customerData
   * @param {object} employeeUser - Logged in employee user/profile
   * @returns {Promise<object>} Created customer data with generated ID
   */
  async registerCustomer(customerData, employeeUser) {
    try {
      // 1. Pre-validation duplicate check
      const duplicateResult = await this.checkDuplicate(customerData.mobile, customerData.email);
      if (duplicateResult.isDuplicate) {
        throw new Error(
          `A customer is already registered with this ${duplicateResult.field}: ${
            duplicateResult.field === "mobile" ? customerData.mobile : customerData.email
          }`
        );
      }

      // 2. Determine unique Customer ID
      const customerId = customerData.customerId || generateCustomerId();
      const customerRef = doc(db, "customers", customerId);

      // 3. Assemble document payload
      const payload = {
        customerId: customerId,
        fullName: customerData.fullName.trim(),
        mobile: sanitizePhone(customerData.mobile),
        email: customerData.email.trim().toLowerCase(),
        gender: customerData.gender || "",
        dob: customerData.dob || "",
        address: {
          houseNumber: customerData.houseNumber?.trim() || "",
          street: customerData.street?.trim() || "",
          city: customerData.city?.trim() || "",
          state: customerData.state?.trim() || "",
          postalCode: customerData.postalCode?.trim() || ""
        },
        notes: customerData.notes?.trim() || "",
        totalOrders: 0,
        totalSpent: 0,
        createdBy: employeeUser?.uid || "system",
        createdByName: employeeUser?.displayName || employeeUser?.email || "Staff",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // 4. Save to Firestore
      await setDoc(customerRef, payload);

      // 5. Write audit log
      await this.logActivity({
        action: "CUSTOMER_REGISTERED",
        entityType: "customer",
        entityId: customerId,
        performedBy: employeeUser?.uid || "system",
        performedByName: employeeUser?.displayName || employeeUser?.email || "Staff",
        details: `Customer ${payload.fullName} (${customerId}) registered successfully.`
      });

      return payload;
    } catch (error) {
      console.error("Customer Registration Error:", error);
      throw error;
    }
  }

  /**
   * Record an activity in the Firestore 'activityLogs' collection
   * @param {object} logData
   */
  async logActivity(logData) {
    try {
      const logsRef = collection(db, "activityLogs");
      await addDoc(logsRef, {
        ...logData,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      // Non-blocking error for logging
      console.warn("Could not write activity log:", error);
    }
  }

  /**
   * Fetch customer record by ID
   * @param {string} customerId
   */
  async getCustomerById(customerId) {
    try {
      const customerRef = doc(db, "customers", customerId);
      const snapshot = await getDoc(customerRef);
      if (snapshot.exists()) {
        return { id: snapshot.id, ...snapshot.data() };
      }
      return null;
    } catch (error) {
      console.error("Error fetching customer:", error);
      throw error;
    }
  }

  /**
   * Update existing customer details
   * @param {string} customerId
   * @param {object} updatedData
   * @param {object} employeeUser
   */
  async updateCustomer(customerId, updatedData, employeeUser) {
    try {
      // Check duplicate on email/phone excluding this customer
      const duplicateResult = await this.checkDuplicate(
        updatedData.mobile,
        updatedData.email,
        customerId
      );

      if (duplicateResult.isDuplicate) {
        throw new Error(
          `Another customer is already using this ${duplicateResult.field}: ${
            duplicateResult.field === "mobile" ? updatedData.mobile : updatedData.email
          }`
        );
      }

      const customerRef = doc(db, "customers", customerId);
      const payload = {
        fullName: updatedData.fullName.trim(),
        mobile: sanitizePhone(updatedData.mobile),
        email: updatedData.email.trim().toLowerCase(),
        gender: updatedData.gender || "",
        dob: updatedData.dob || "",
        address: {
          houseNumber: updatedData.houseNumber?.trim() || "",
          street: updatedData.street?.trim() || "",
          city: updatedData.city?.trim() || "",
          state: updatedData.state?.trim() || "",
          postalCode: updatedData.postalCode?.trim() || ""
        },
        notes: updatedData.notes?.trim() || "",
        updatedAt: serverTimestamp()
      };

      await updateDoc(customerRef, payload);

      await this.logActivity({
        action: "CUSTOMER_UPDATED",
        entityType: "customer",
        entityId: customerId,
        performedBy: employeeUser?.uid || "system",
        performedByName: employeeUser?.displayName || employeeUser?.email || "Staff",
        details: `Customer ${payload.fullName} (${customerId}) was updated.`
      });

      return true;
    } catch (error) {
      console.error("Error updating customer:", error);
      throw error;
    }
  }

  /**
   * Delete customer record
   * Restricted to Admin role
   * @param {string} customerId
   * @param {object} employeeUser
   */
  async deleteCustomer(customerId, employeeUser) {
    try {
      const customerRef = doc(db, "customers", customerId);
      await deleteDoc(customerRef);

      await this.logActivity({
        action: "CUSTOMER_DELETED",
        entityType: "customer",
        entityId: customerId,
        performedBy: employeeUser?.uid || "system",
        performedByName: employeeUser?.displayName || employeeUser?.email || "Staff",
        details: `Customer ${customerId} was deleted.`
      });

      return true;
    } catch (error) {
      console.error("Error deleting customer:", error);
      throw error;
    }
  }

  /**
   * Fetch all customers with optional sort order
   */
  async getAllCustomers() {
    try {
      const customersRef = collection(db, "customers");
      const q = query(customersRef, orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      
      const customers = [];
      snapshot.forEach((docSnap) => {
        customers.push({ id: docSnap.id, ...docSnap.data() });
      });
      return customers;
    } catch (error) {
      console.error("Error getting all customers:", error);
      throw error;
    }
  }
}

export const customerService = new CustomerService();
