import { apiClient } from "./client";

export const staffApi = {
  getStaff: () => apiClient.get("/restaurant/staff"),
  inviteStaff: (data) => apiClient.post("/restaurant/staff", data),
  resendActivation: (id) => apiClient.post(`/restaurant/staff/${id}/resend`),
  updateStaff: (id, data) => apiClient.put(`/restaurant/staff/${id}`, data),
  toggleStatus: (id) => apiClient.patch(`/restaurant/staff/${id}/status`),
  deleteStaff: (id) => apiClient.delete(`/restaurant/staff/${id}`),
};
