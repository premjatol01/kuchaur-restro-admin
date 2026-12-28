import { create } from "zustand";
import { clear404Cache } from "../api/client";
import { subscriptionApi } from "../api/subscription.api";
import { setCachedSubscription } from "../hooks/useSubscriptionPlan";

const DEFAULT_DURATIONS = [
  { key: "3_months", durationDays: 90, label: "3 Months (90 Days)" },
  { key: "6_months", durationDays: 180, label: "6 Months (180 Days)" },
  { key: "12_months", durationDays: 365, label: "12 Months (1 Year)", badge: "Best Value" },
];

export const useSubscriptionStore = create((set, get) => ({
  subscription: null,
  trialEligibility: null,
  restaurant: null,
  packages: [],
  durations: DEFAULT_DURATIONS,
  paymentConfig: null,
  hasPendingPayment: false,
  pendingPayment: null,
  latestRejectedRequest: null,
  history: [],
  tickets: [],
  status: "idle",
  error: null,
  submitting: false,

  loadSubscription: async (force = false) => {
    if (get().status === "loading") return false;
    if (!force && get().status === "error") return false;
    if (force) {
      clear404Cache("/restaurant/subscription");
    }
    const firstLoad = get().status !== "ready" || force;
    if (firstLoad) set({ status: "loading", error: null });
    try {
      const res = await subscriptionApi.getOverview();
      const payload = res.data || res;
      let catalogPackages = payload.packages || [];
      let catalogDurations = Array.isArray(payload.durations) && payload.durations.length > 0
        ? payload.durations
        : DEFAULT_DURATIONS;

      if (catalogPackages.length === 0) {
        try {
          const catRes = await subscriptionApi.getPackageCatalog();
          const catData = catRes?.data || catRes || {};
          if (Array.isArray(catData.packages)) catalogPackages = catData.packages;
          if (Array.isArray(catData.durations) && catData.durations.length > 0) {
            catalogDurations = catData.durations;
          }
        } catch {}
      }

      if (payload.subscription) {
        setCachedSubscription(payload.subscription);
      }
      set({
        subscription: payload.subscription || null,
        trialEligibility: payload.trialEligibility || null,
        restaurant: payload.restaurant || null,
        packages: catalogPackages,
        durations: catalogDurations,
        paymentConfig: payload.paymentConfig || null,
        hasPendingPayment: Boolean(payload.hasPendingPayment),
        pendingPayment: payload.pendingPayment || null,
        latestRejectedRequest: payload.latestRejectedRequest || null,
        history: payload.history || [],
        tickets: payload.tickets || [],
        status: "ready",
        error: null,
      });
      return true;
    } catch (err) {
      console.error("Failed to load subscription:", err);
      const msg = err.response?.data?.message || err.message || "Failed to load subscription";
      if (firstLoad) set({ status: "error", error: msg });
      return false;
    }
  },

  submitPayment: async (formData) => {
    set({ submitting: true });
    try {
      const res = await subscriptionApi.submitPayment(formData);
      await get().loadSubscription();
      return res;
    } catch (err) {
      throw err;
    } finally {
      set({ submitting: false });
    }
  },

  createTicket: async ({ subject, message, paymentRequestId }) => {
    set({ submitting: true });
    try {
      const res = await subscriptionApi.createTicket({ subject, message, paymentRequestId });
      await get().loadSubscription();
      return res;
    } catch (err) {
      throw err;
    } finally {
      set({ submitting: false });
    }
  },
}));
