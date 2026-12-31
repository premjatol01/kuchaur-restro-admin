import { apiClient } from "./client";

export const subscriptionApi = {
  getOverview: async () => {
    const res = await apiClient.get("/restaurant/subscription");
    return res.data;
  },

  getPackageCatalog: async () => {
    const res = await apiClient.get("/packages/catalog", { params: { status: "active" } });
    return res.data;
  },

  submitPayment: async (formData) => {
    const res = await apiClient.post("/restaurant/subscription/payment", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  getQuote: async (body) => (await apiClient.post("/restaurant/subscription/quote", body)).data,

  checkout: async (body) => (await apiClient.post("/restaurant/subscription/checkout", body)).data,

  payInvoice: async (id) => (await apiClient.post(`/restaurant/subscription/invoices/${id}/pay`)).data,

  verifyInvoice: async (id) => (await apiClient.post(`/restaurant/subscription/invoices/${id}/verify`)).data,

  createTicket: async (ticketData) => {
    const res = await apiClient.post("/restaurant/subscription/ticket", ticketData);
    return res.data;
  },

  getTickets: async () => {
    const res = await apiClient.get("/restaurant/subscription/tickets");
    return res.data;
  },
};
