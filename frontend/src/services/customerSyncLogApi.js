import apiClient from "../api/apiClient.js";

const unwrap = (response) => response?.data ?? response;

export const customerSyncLogApi = {
  logs: async (params = {}) =>
    unwrap(await apiClient.get("/china-customer-sync/logs", params)),
};
