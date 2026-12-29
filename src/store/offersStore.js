import { create } from "zustand";
import { clear404Cache } from "../api/client";
import { offersApi } from "../api/offers.api";

// Normalizes MongoDB _id to id so components consistently use `id`
const norm = (doc) => {
  if (!doc) return doc;
  const { _id, __v, ...rest } = doc;
  return { ...rest, id: ((_id?._id ?? _id)?.toString?.() || _id || rest.id) };
};

const designerContact = {
  phone: "+91 98765 43210",
  email: "design-service@mmseats.com"
};

export const useOffersStore = create((set, get) => ({
  offers: [],
  filteredOffers: null,
  offerFilters: { search: "", type: "", status: "" },
  stats: null,
  loading: false,
  error: null,
  loaded: false,
  designerContact,

  fetchOffers: async (force = false) => {
    if (get().loading) return;
    if (!force && (get().loaded || get().error)) return;
    if (force) {
      clear404Cache("/offers");
    }
    set({ loading: true, error: null });
    try {
      const res = await offersApi.getOffers();
      const serverOffers = (res.data?.data || []).map(norm);
      set({
        offers: serverOffers,
        stats: res.data?.stats || null,
        loading: false,
        loaded: true,
        error: null
      });
    } catch (err) {
      set({
        loading: false,
        error: err.response?.data?.message || err.message || "Failed to load offers from server."
      });
    }
  },

  fetchFilteredOffers: async ({ search = "", type = "", status = "" } = {}) => {
    const cleanSearch = typeof search === "string" ? search.trim() : "";
    const cleanType = type || "";
    const cleanStatus = status || "";
    set({ offerFilters: { search: cleanSearch, type: cleanType, status: cleanStatus } });

    if (!cleanSearch && !cleanType && !cleanStatus) {
      set({ filteredOffers: null });
      return;
    }

    try {
      const params = {};
      if (cleanSearch) params.search = cleanSearch;
      if (cleanType) params.type = cleanType;
      if (cleanStatus) params.status = cleanStatus;
      const res = await offersApi.getOffers(params);
      set({
        filteredOffers: (res.data?.data || []).map(norm),
        stats: res.data?.stats || get().stats,
      });
    } catch (err) {
      console.error("Failed to filter offers", err);
    }
  },

  addOffer: async (offerData) => {
    try {
      const res = await offersApi.createOffer(offerData);
      const newOffer = norm(res.data?.data);
      set((state) => ({ offers: [newOffer, ...state.offers], stats: null }));
      const { offerFilters } = get();
      if (offerFilters.search || offerFilters.type || offerFilters.status) {
        await get().fetchFilteredOffers(offerFilters);
      }
      return newOffer;
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Failed to create offer";
      throw new Error(message);
    }
  },

  updateOffer: async (id, data) => {
    try {
      const res = await offersApi.updateOffer(id, data);
      const updated = norm(res.data?.data);
      set((state) => ({
        offers: state.offers.map((o) => (o.id === id ? { ...o, ...updated } : o)),
        stats: null,
      }));
      const { offerFilters } = get();
      if (offerFilters.search || offerFilters.type || offerFilters.status) {
        await get().fetchFilteredOffers(offerFilters);
      }
      return updated;
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Failed to update offer";
      throw new Error(message);
    }
  },

  updateOfferStatus: async (id, status) => {
    try {
      const res = await offersApi.updateOfferStatus(id, status);
      const updated = norm(res.data?.data);
      set((state) => ({
        offers: state.offers.map((o) => (o.id === id ? { ...o, status: updated?.status || status } : o)),
        stats: null,
      }));
      const { offerFilters } = get();
      if (offerFilters.search || offerFilters.type || offerFilters.status) {
        await get().fetchFilteredOffers(offerFilters);
      }
      return updated;
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Failed to update offer status";
      throw new Error(message);
    }
  },

  deleteOffer: async (id) => {
    try {
      await offersApi.deleteOffer(id);
      set((state) => ({
        offers: state.offers.filter((o) => o.id !== id),
        filteredOffers: Array.isArray(state.filteredOffers)
          ? state.filteredOffers.filter((o) => o.id !== id)
          : null,
        stats: null,
      }));
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Failed to delete offer";
      throw new Error(message);
    }
  },

  getOfferById: (id) => get().offers.find((o) => o.id === id),

  getStats: () => {
    const { offers, stats } = get();
    if (stats) return stats;
    const total = offers.length;
    const active = offers.filter((o) => o.status === "active").length;
    const inactive = offers.filter((o) => o.status === "inactive").length;
    return { total, active, inactive };
  }
}));