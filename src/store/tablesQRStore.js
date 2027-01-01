import { create } from "zustand";
import { clear404Cache } from "../api/client";
import { tablesApi } from "../api/tables.api";

// Normalizes MongoDB _id to id
const norm = (doc) => {
  if (!doc) return doc;
  const { _id, __v, ...rest } = doc;
  return { ...rest, id: ((_id?._id ?? _id)?.toString?.() || _id || rest.id) };
};

let fetching = false;
let refetchQueued = false;

export const useTablesQRStore = create((set, get) => ({
  tables: [],
  filteredTables: null,
  totalTables: 0,
  tableFilters: { search: "", status: "" },
  filteringTables: false,
  qrCodes: [],
  qrTemplates: [],
  maxTables: 50,
  planName: "Standard",
  loading: false,
  error: null,
  loaded: false,
  templatesLoaded: false,
  templatesLoading: false,
  templatesError: null,

  fetchData: async (force = false, retry = false) => {
    // A live update that arrives while loading must not be lost
    if (fetching) {
      if (force) refetchQueued = true;
      return;
    }
    if (!retry && !force && get().error) return;
    if (!force && get().loaded) return;
    fetching = true;
    if (retry) {
      clear404Cache("/restaurant/tables");
    }
    set({ loading: !get().loaded, error: null });
    try {
      const [tablesRes, qrsRes] = await Promise.all([
        tablesApi.getTables(),
        tablesApi.getQRCodes()
      ]);
      const mappedTables = (tablesRes.data?.data || []).map(norm);
      set({ 
        tables: mappedTables,
        totalTables: tablesRes.data?.totalTables ?? mappedTables.length,
        qrCodes: (qrsRes.data?.data || []).map(norm),
        maxTables: tablesRes.data?.maxTables || 50,
        planName: tablesRes.data?.planName || "Standard",
        loading: false,
        loaded: true,
        error: null,
      });
    } catch (err) {
      set({
        loading: false,
        error: err?.response?.data?.message || err?.message || "Failed to load tables data",
      });
    } finally {
      fetching = false;
    }
    if (refetchQueued) {
      refetchQueued = false;
      await get().fetchData(true);
    }
  },

  fetchFilteredTables: async ({ search = "", status = "" } = {}) => {
    const cleanSearch = typeof search === "string" ? search.trim() : "";
    const cleanStatus = status || "";
    const filters = { search: cleanSearch, status: cleanStatus };
    set({ tableFilters: filters, filteringTables: true });

    if (!cleanSearch && !cleanStatus) {
      set({ filteredTables: null, filteringTables: false });
      return;
    }

    try {
      const params = {};
      if (cleanSearch) params.search = cleanSearch;
      if (cleanStatus) params.status = cleanStatus;
      const res = await tablesApi.getTables(params);
      const mapped = (res.data?.data || []).map(norm);
      set({
        filteredTables: mapped,
        totalTables: res.data?.totalTables ?? get().totalTables,
        maxTables: res.data?.maxTables || get().maxTables,
        planName: res.data?.planName || get().planName,
        filteringTables: false,
      });
    } catch (err) {
      console.error("Failed to filter tables", err);
      set({ filteringTables: false });
    }
  },

  fetchQRTemplates: async (force = false) => {
    if (get().templatesLoading) return;
    if (!force && (get().templatesLoaded || get().templatesError)) return;
    if (force) {
      clear404Cache("/qr-templates");
    }
    set({ templatesLoading: true, templatesError: null });
    try {
      const res = await tablesApi.getQRTemplates();
      const templates = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      set({ 
        qrTemplates: templates.map(norm),
        templatesLoaded: true,
        templatesLoading: false,
        templatesError: null,
      });
    } catch (err) {
      console.error("Failed to load QR templates", err);
      set({
        templatesLoading: false,
        templatesError: err?.response?.data?.message || err?.message || "Failed to load QR templates",
      });
    }
  },

  addTable: async (tableData) => {
    try {
      const res = await tablesApi.createTable(tableData);
      const newTable = norm(res.data?.data);
      // Refresh all to ensure sync of QR status
      await get().refreshData();
      return { table: newTable };
    } catch (err) {
      throw err;
    }
  },

  createBulkTables: async ({ count, templateId }) => {
    try {
      const payload = {
        count: Number(count),
        templateId: templateId === "normal" || templateId === "plain" ? null : templateId,
      };
      const res = await tablesApi.createTable(payload);
      await get().refreshData();
      return { success: true, data: res.data?.data, created: count };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || "Failed to create tables",
      };
    }
  },

  updateTable: async (id, data) => {
    try {
      await tablesApi.updateTable(id, data);
      await get().refreshData();
    } catch (err) {
      throw err;
    }
  },

  deleteTable: async (id) => {
    try {
      await tablesApi.deleteTable(id);
      set((state) => ({ tables: state.tables.filter((t) => t.id !== id) }));
      await get().refreshData();
    } catch (err) {
      throw err;
    }
  },

  assignQRToTable: async (tableId, qrCodeId) => {
    try {
      // Uses the dedicated /qr/assign endpoint which regenerates the QR image
      // with the correct subdomain-based menu URL for the table
      await tablesApi.assignQRToTable(tableId, qrCodeId);
      await get().refreshData();
      return true;
    } catch (err) {
      throw err;
    }
  },

  unassignQRFromTable: async (tableId) => {
    try {
      await tablesApi.updateTable(tableId, { qrCodeId: null });
      await get().refreshData();
      return true;
    } catch (err) {
      return false;
    }
  },

  assignQR: (qrId, tableId) => get().assignQRToTable(tableId, qrId),
  unassignQR: (qrId) => {
    const qr = get().qrCodes.find((q) => q.id === qrId);
    return qr?.tableId ? get().unassignQRFromTable(qr.tableId) : false;
  },

  generateQRCodes: async (count, templateId) => {
    try {
      const res = await tablesApi.generateQRCodes(count, templateId);
      await get().refreshData();
      return (res.data?.data || []).map(norm);
    } catch (err) {
      throw err;
    }
  },

  regenerateAllQRCodes: async () => {
    try {
      const res = await tablesApi.regenerateAllQRCodes();
      await get().refreshData();
      return res.data?.data?.regenerated || 0;
    } catch (err) {
      throw err;
    }
  },

  deleteQRCode: async (id) => {
    try {
      await tablesApi.deleteQRCode(id);
      await get().refreshData();
    } catch (err) {
      throw err;
    }
  },

  refreshData: async () => {
    try {
      const { tableFilters } = get();
      const hasActiveFilter = Boolean(tableFilters?.search || tableFilters?.status);
      const filterParams = {};
      if (tableFilters?.search) filterParams.search = tableFilters.search;
      if (tableFilters?.status) filterParams.status = tableFilters.status;

      const requests = [
        tablesApi.getTables(),
        tablesApi.getQRCodes(),
        ...(hasActiveFilter ? [tablesApi.getTables(filterParams)] : []),
      ];

      const [tablesRes, qrsRes, filteredRes] = await Promise.all(requests);
      const mappedTables = (tablesRes.data?.data || []).map(norm);
      set({ 
        tables: mappedTables,
        totalTables: tablesRes.data?.totalTables ?? mappedTables.length,
        filteredTables: hasActiveFilter && filteredRes ? (filteredRes.data?.data || []).map(norm) : null,
        qrCodes: (qrsRes.data?.data || []).map(norm),
        maxTables: tablesRes.data?.maxTables || 50,
        planName: tablesRes.data?.planName || "Standard",
      });
    } catch (err) {
      console.error("Failed to refresh data", err);
    }
  }
}));
