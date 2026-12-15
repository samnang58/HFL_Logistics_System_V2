import apiClient from "../api/apiClient.js";

export async function listWarehouses(params = {}) {
  const response = await apiClient.get("/warehouses", params);
  return response?.data?.data ?? response?.data ?? response ?? [];
}

export async function createWarehouse(payload) {
  const response = await apiClient.post("/warehouses", payload);
  return response?.data ?? response;
}

export async function updateWarehouse(id, payload) {
  const response = await apiClient.put(`/warehouses/${id}`, payload);
  return response?.data ?? response;
}

export async function deleteWarehouse(id) {
  return apiClient.delete(`/warehouses/${id}`);
}

// Keep listWarehouses unchanged for existing callers; the settings page needs every page.
export async function listAllWarehouses() {
  const rows = [];
  for (let page = 1; page <= 1000; page += 1) {
    const response = await apiClient.get("/warehouses", { page, per_page: 100 });
    const payload = response?.data ?? response;
    if (Array.isArray(payload) && page === 1) return payload;
    if (!Array.isArray(payload?.data)) throw new Error("Invalid warehouse list response.");
    rows.push(...payload.data);
    const lastPage = Number(payload.last_page);
    if (!Number.isInteger(lastPage) || lastPage < 1) throw new Error("Invalid warehouse pagination.");
    if (page >= lastPage) return rows;
  }
  throw new Error("Warehouse list exceeds the supported page limit.");
}
