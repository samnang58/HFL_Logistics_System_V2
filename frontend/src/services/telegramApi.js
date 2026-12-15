import apiClient from "../api/apiClient.js";

const unwrap = (response) => response?.data ?? response;

export const telegramApi = {
  generateAdminLinkCode: async () =>
    unwrap(await apiClient.post("/telegram/admin/link-code", {})),
};
