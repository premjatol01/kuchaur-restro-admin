import { create } from "zustand";
import { clear404Cache } from "../api/client";
import { PRESET_ROLES } from "../pages/staff/data/staffData";
import { staffApi } from "../api/staff.api";

const STORAGE_KEY = "kuchaur_staff_members_v1";
const ROLES_STORAGE_KEY = "kuchaur_staff_roles_v1";

const loadStoredStaff = () => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    // Clear out any old dummy data containing spicegarden or staff-1
    if (raw.includes("spicegarden") || raw.includes("Malhotra")) {
      localStorage.removeItem(STORAGE_KEY);
      return [];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

const loadStoredRoles = () => {
  if (typeof window === "undefined") return PRESET_ROLES;
  try {
    const raw = localStorage.getItem(ROLES_STORAGE_KEY);
    if (!raw) return PRESET_ROLES;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return PRESET_ROLES;
    return PRESET_ROLES.map((preset) => {
      const match = saved.find((r) => r.id === preset.id);
      return match && !preset.isProtected
        ? { ...preset, permissions: Array.isArray(match.permissions) ? match.permissions : preset.permissions }
        : preset;
    });
  } catch {
    return PRESET_ROLES;
  }
};

export const useStaffStore = create((set, get) => ({
  staffMembers: loadStoredStaff(),
  roles: loadStoredRoles(),
  searchQuery: "",
  roleFilter: "all",
  statusFilter: "all",
  loading: false,
  loaded: false,
  error: null,

  setSearchQuery: (q) => set({ searchQuery: q }),
  setRoleFilter: (r) => set({ roleFilter: r }),
  setStatusFilter: (s) => set({ statusFilter: s }),

  // Save staff array to state and localStorage
  _persist: (newStaff) => {
    set({ staffMembers: newStaff });
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newStaff));
      } catch (e) {
        console.error("Failed to persist staff members", e);
      }
    }
  },

  // Save roles array to state and localStorage
  _persistRoles: (newRoles) => {
    set({ roles: newRoles });
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(newRoles));
      } catch (e) {
        console.error("Failed to persist roles", e);
      }
    }
  },

  // Fetch real staff members from backend API
  fetchStaffMembers: async (force = false) => {
    if (get().loading) return;
    if (!force && (get().loaded || get().error)) return;
    if (force) {
      clear404Cache("/restaurant/staff");
    }
    set({ loading: true, error: null });
    try {
      const res = await staffApi.getStaff();
      if (res.data?.success) {
        const staffList = res.data.data || [];
        get()._persist(staffList);
      }
      set({ loaded: true, error: null });
    } catch (err) {
      console.warn("Could not fetch staff from API, using cached:", err.message);
      set({ error: err?.response?.data?.message || err?.message || "Failed to load staff members." });
    } finally {
      set({ loading: false });
    }
  },

  // Invite new member & dispatch real SMTP email via backend
  inviteMember: async ({ name, email, phone, roleId, permissions = [] }) => {
    set({ loading: true });
    try {
      const role = get().roles.find((r) => r.id === roleId) || PRESET_ROLES[1];
      const finalPermissions = permissions.length > 0 ? permissions : role.permissions;

      const res = await staffApi.inviteStaff({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: (phone || "").replace(/\D/g, ""),
        roleId: role.id,
        permissions: finalPermissions,
      });

      if (res.data?.success && res.data?.data) {
        const newMember = res.data.data;
        const updated = [newMember, ...get().staffMembers];
        get()._persist(updated);
        return newMember;
      } else {
        throw new Error(res.data?.message || "Failed to invite staff member");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to invite staff member";
      throw new Error(msg);
    } finally {
      set({ loading: false });
    }
  },

  // Resend invitation email via backend
  resendActivationEmail: async (memberId) => {
    set({ loading: true });
    try {
      const res = await staffApi.resendActivation(memberId);
      if (res.data?.success && res.data?.data) {
        if (res.data.emailSent === false) {
          throw new Error(res.data.message || "Failed to deliver activation email. Check backend logs.");
        }
        const refreshed = res.data.data;
        const updated = get().staffMembers.map((m) =>
          m.id === memberId || m._id === memberId ? { ...m, ...refreshed } : m
        );
        get()._persist(updated);
        return refreshed;
      } else {
        throw new Error(res.data?.message || "Failed to resend activation link");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to resend activation email";
      throw new Error(msg);
    } finally {
      set({ loading: false });
    }
  },

  // Edit existing member
  updateMember: async (memberId, updates) => {
    set({ loading: true });
    try {
      const res = await staffApi.updateStaff(memberId, updates);
      if (res.data?.success && res.data?.data) {
        const updatedItem = res.data.data;
        const updated = get().staffMembers.map((m) =>
          m.id === memberId || m._id === memberId ? { ...m, ...updatedItem } : m
        );
        get()._persist(updated);
        return updatedItem;
      } else {
        throw new Error(res.data?.message || "Failed to update member");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to update member";
      throw new Error(msg);
    } finally {
      set({ loading: false });
    }
  },

  // Toggle active/suspended status
  toggleMemberStatus: async (memberId) => {
    set({ loading: true });
    try {
      const res = await staffApi.toggleStatus(memberId);
      if (res.data?.success) {
        const nextStatus = res.data.status;
        const updated = get().staffMembers.map((m) => {
          if (m.id === memberId || m._id === memberId) {
            return { ...m, status: nextStatus };
          }
          return m;
        });
        get()._persist(updated);
        return nextStatus;
      } else {
        throw new Error(res.data?.message || "Failed to toggle status");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to toggle status";
      throw new Error(msg);
    } finally {
      set({ loading: false });
    }
  },

  // Delete member from roster
  deleteMember: async (memberId) => {
    set({ loading: true });
    try {
      await staffApi.deleteStaff(memberId);
      const updated = get().staffMembers.filter(
        (m) => m.id !== memberId && m._id !== memberId
      );
      get()._persist(updated);
      return true;
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to remove staff member";
      throw new Error(msg);
    } finally {
      set({ loading: false });
    }
  },

  // Update permissions for a custom role
  updateRolePermissions: (roleId, newPermissions) => {
    const updated = get().roles.map((r) => {
      if (r.id === roleId) {
        return { ...r, permissions: newPermissions };
      }
      return r;
    });
    get()._persistRoles(updated);
  },
}));
