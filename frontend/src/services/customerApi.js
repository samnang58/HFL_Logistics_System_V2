import apiClient from "../api/apiClient.js";
import { customerPageParams, parseCustomerPage } from './customerPagination.mjs';

function unwrap(response) {
  const payload = response?.data ?? response;
  return payload?.data ?? payload;
}

function customerPayload(input) {
  return {
    full_name: input.fullName?.trim() || "",
    phone: input.phone?.trim() || "",
    telegram: input.telegram?.trim() || "",
    email: input.email?.trim() || "",
    address: input.address?.trim() || "",
    province: input.province?.trim() || "",
    customer_group: input.customerGroup || "General",

    // IMPORTANT:
    // Laravel expects the real users.id
    sales_owner_id: input.salesOwnerId
      ? Number(input.salesOwnerId)
      : null,

    // Do not replace an existing customer's registration date during edit.
    // For new customers the backend supplies today's date when omitted.
    ...(input.registrationDate ? { registration_date: input.registrationDate } : {}),

    status: input.status || "Active",
    notes: input.notes?.trim() || "",
    ...(input.companyName?.trim() ? { company_name: input.companyName.trim() } : {}),
    ...(input.username?.trim() ? { username: input.username.trim() } : {}),
    ...(input.password ? { password: input.password } : {}),
  };
}

export async function listCustomers(filters = {}) {
  const params = {};

  if (filters.search) {
    params.search = filters.search;
  }

  const response = await apiClient.get(
    "/customers",
    params
  );

  const data = unwrap(response);

  return Array.isArray(data) ? data : [];
}

// Only Customer Management opts into the new response shape.
export async function listCustomerPage(filters = {}) {
  const response = await apiClient.get('/customers', customerPageParams(filters));
  return parseCustomerPage(response);
}

export async function getCustomerIdPrefixes() {
  const response = await apiClient.get('/customer-id-prefixes');
  const data = unwrap(response);
  return Array.isArray(data) ? data : [];
}

export async function addCustomerIdPrefix(prefix) {
  const response = await apiClient.post('/customer-id-prefixes', { prefix });
  return unwrap(response);
}

export async function getSalesOwners() {
  const response = await apiClient.get(
    "/users/sales"
  );

  const data = unwrap(response);

  return Array.isArray(data) ? data : [];
}

export async function getCurrentUser() {
  const response = await apiClient.get('/auth/me');
  const payload = response?.data ?? response;
  return payload?.user ?? payload?.data ?? payload;
}

export async function createCustomer(input) {
  const response = await apiClient.post(
    "/customers",
    {
      ...customerPayload(input),
      customer_id: `${input.customerIdPrefix || ''}${input.customerIdNumber || ''}`,
    }
  );

  return unwrap(response);
}

export async function updateCustomer(id, input) {
  const payload = customerPayload(input);
  if (input.changeCustomerId) {
    payload.customer_id = `${input.customerIdPrefix || ''}${input.customerIdNumber || ''}`;
  }

  const response = await apiClient.put(
    `/customers/${encodeURIComponent(id)}`,
    payload
  );

  return unwrap(response);
}

export async function deleteCustomer(id) {
  await apiClient.delete(
    `/customers/${encodeURIComponent(id)}`
  );
}

export async function disableCustomer(id) {
  return updateCustomer(id, {
    ...inputForDisable(),
  });
}

function inputForDisable() {
  return {
    fullName: "",
    companyName: "",
    phone: "",
    telegram: "",
    email: "",
    address: "",
    province: "",
    customerGroup: "General",
    salesOwnerId: null,
    registrationDate: "",
    status: "Inactive",
    notes: "",
  };
}

// Retrieve safe customer change history; no old/new personal values.
export async function getCustomerEditHistory(id) {
  const response = await apiClient.get(
    `/customers/${encodeURIComponent(id)}/history`
  );
  const payload = unwrap(response);
  return Array.isArray(payload?.history) ? payload.history : [];
}
