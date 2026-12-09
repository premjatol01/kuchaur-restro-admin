import React, { useState, useMemo, useEffect } from "react";
import {
  Users,
  UserPlus,
  Shield,
  Clock,
  CheckCircle2,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { useStaffStore } from "../../store/staffStore";
import { useSubscriptionPlan } from "../../hooks/useSubscriptionPlan";
import FeatureLockedScreen from "../../components/FeatureLockedScreen";
import Button from "../../components/ui/Button";
import SearchInput from "../../components/ui/SearchInput";
import Select from "../../components/ui/Select";
import EmptyState from "../../components/ui/EmptyState";
import InviteMemberModal from "./components/InviteMemberModal";
import MemberDetailsDrawer from "./components/MemberDetailsDrawer";
import StaffActionsMenu from "./components/StaffActionsMenu";
import RolesMatrixTab from "./components/RolesMatrixTab";

function formatDate(dateStr) {
  if (!dateStr) return "Never";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function StaffPage() {
  const { hasFeature, isInitialLoading } = useSubscriptionPlan();

  const {
    staffMembers,
    roles,
    searchQuery,
    roleFilter,
    statusFilter,
    error,
    setSearchQuery,
    setRoleFilter,
    setStatusFilter,
    fetchStaffMembers,
    resendActivationEmail,
    toggleMemberStatus,
    deleteMember,
  } = useStaffStore();

  const [activeTab, setActiveTab] = useState("members"); // 'members' | 'roles'
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [resendingId, setResendingId] = useState(null);

  useEffect(() => {
    fetchStaffMembers();
  }, [activeTab, fetchStaffMembers]);

  // Compute Stats
  const stats = useMemo(() => {
    const total = staffMembers.length;
    const active = staffMembers.filter((m) => m.status === "active").length;
    const pending = staffMembers.filter((m) => m.status === "pending_activation").length;
    const rolesCount = roles.length;
    return { total, active, pending, rolesCount };
  }, [staffMembers, roles]);

  // Filtered staff members
  const filteredStaff = useMemo(() => {
    return staffMembers.filter((m) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.phone && m.phone.includes(q)) ||
        (m.roleName && m.roleName.toLowerCase().includes(q));

      const matchRole = roleFilter === "all" || m.roleId === roleFilter;
      const matchStatus = statusFilter === "all" || m.status === statusFilter;

      return matchQuery && matchRole && matchStatus;
    });
  }, [staffMembers, searchQuery, roleFilter, statusFilter]);

  const handleResendActivation = async (member) => {
    const memberId = member.id || member._id;
    setResendingId(memberId);
    try {
      await resendActivationEmail(memberId);
      toast.success(`Fresh activation email dispatched to ${member.email}! Link valid for 7 days.`);
    } catch (err) {
      toast.error(err.message || "Failed to resend activation email.");
    } finally {
      setResendingId(null);
    }
  };

  const handleToggleStatus = async (member) => {
    try {
      const next = await toggleMemberStatus(member.id || member._id);
      toast.success(`${member.name}'s account is now ${next}.`);
      if (selectedMember?.id === member.id || selectedMember?._id === member._id) {
        setSelectedMember((prev) => ({ ...prev, status: next }));
      }
    } catch (err) {
      toast.error(err.message || "Cannot change status.");
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Are you sure you want to remove ${member.name} from the staff roster?`)) return;
    try {
      await deleteMember(member.id || member._id);
      toast.success(`${member.name} has been removed.`);
      if (selectedMember?.id === member.id || selectedMember?._id === member._id) setSelectedMember(null);
    } catch (err) {
      toast.error(err.message || "Failed to remove staff member.");
    }
  };

  if (isInitialLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  // Guard check: Multi-Staff & Role Access Control is an Enterprise Plan capability
  if (!hasFeature("multi_staff")) {
    return (
      <FeatureLockedScreen
        featureKey="multi_staff"
        title="Multi-Staff & Role Access Control (RBAC)"
        description="Invite restaurant managers, kitchen chefs, waiters, and cashiers with custom permissions and email-based activation links."
        requiredTier="Enterprise Plan"
      />
    );
  }

  const roleSelectOptions = [
    { value: "all", label: "All Roles" },
    ...roles.map((r) => ({ value: r.id, label: r.name })),
  ];

  const statusSelectOptions = [
    { value: "all", label: "All Statuses" },
    { value: "active", label: "Active" },
    { value: "pending_activation", label: "Activation Pending" },
    { value: "inactive", label: "Suspended" },
  ];

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center justify-between gap-3">
          <span className="font-medium">{error}</span>
          <button
            type="button"
            onClick={() => fetchStaffMembers(true)}
            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-surface rounded-xl border border-theme p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
              <Users size={20} />
            </div>
            <div>
              <p className="text-xs text-secondary font-medium">Total Staff</p>
              <p className="text-xl font-black text-theme">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-theme p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/10 text-green-600 flex items-center justify-center shrink-0">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <p className="text-xs text-secondary font-medium">Active Logins</p>
              <p className="text-xl font-black text-theme">{stats.active}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-theme p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-xs text-secondary font-medium">Pending Activation</p>
              <p className="text-xl font-black text-theme">{stats.pending}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-theme p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
              <Shield size={20} />
            </div>
            <div>
              <p className="text-xs text-secondary font-medium">Defined Roles</p>
              <p className="text-xl font-black text-theme">{stats.rolesCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Header */}
      <div className="flex border-b border-theme bg-surface rounded-t-xl px-2">
        <button
          type="button"
          onClick={() => setActiveTab("members")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "members"
              ? "border-primary text-primary"
              : "border-transparent text-secondary hover:text-theme"
          }`}
        >
          <Users size={16} />
          <span>Team Members ({staffMembers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("roles")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "roles"
              ? "border-primary text-primary"
              : "border-transparent text-secondary hover:text-theme"
          }`}
        >
          <Shield size={16} />
          <span>Roles & RBAC Matrix ({roles.length})</span>
        </button>
      </div>

      {/* Tab 1: Team Members Roster */}
      {activeTab === "members" && (
        <div className="space-y-4">
          {/* Search & Filters Bar */}
          <div className="bg-surface rounded-xl border border-theme p-3.5 flex flex-col sm:flex-row gap-3 shadow-xs">
            <div className="flex-1">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search staff by name, email, phone, or role..."
              />
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Select
                value={roleFilter}
                onChange={setRoleFilter}
                options={roleSelectOptions}
                className="w-56 min-w-[210px]"
              />
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusSelectOptions}
                className="w-48 min-w-[185px]"
              />
              <Button
                variant="primary"
                onClick={() => {
                  setEditingMember(null);
                  setShowInviteModal(true);
                }}
                className="shrink-0"
              >
                <UserPlus size={16} />
                <span>Invite Team Member</span>
              </Button>
            </div>
          </div>

          {/* Members Table */}
          {filteredStaff.length === 0 ? (
            <div className="bg-surface border border-theme rounded-xl p-8">
              <EmptyState
                title="No staff members found"
                description={
                  searchQuery || roleFilter !== "all" || statusFilter !== "all"
                    ? "No members match your selected filters. Try clearing filters to see the full team."
                    : "Invite your kitchen staff, waiters, floor managers, and cashiers to collaborate on KuchAur."
                }
                actionLabel="+ Invite First Team Member"
                onAction={() => {
                  setEditingMember(null);
                  setShowInviteModal(true);
                }}
              />
            </div>
          ) : (
            <div className="bg-surface border border-theme rounded-xl overflow-hidden shadow-xs">
              <div className="w-full overflow-x-auto lg:overflow-x-visible">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-primary-light/25 border-b border-theme sticky top-0 z-10 backdrop-blur-sm bg-surface/95">
                    <tr className="text-secondary font-semibold text-[11px] uppercase tracking-wider">
                      <th className="px-3.5 py-3 whitespace-nowrap">Team Member</th>
                      <th className="px-3 py-3 whitespace-nowrap">Role</th>
                      <th className="px-3 py-3 whitespace-nowrap">Contact Phone</th>
                      <th className="px-3 py-3 whitespace-nowrap">Account Status</th>
                      <th className="px-3 py-3 whitespace-nowrap">Permissions</th>
                      <th className="px-3 py-3 whitespace-nowrap">Last Login</th>
                      <th className="px-3.5 py-3 whitespace-nowrap text-right w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme/60">
                    {filteredStaff.map((member) => {
                      const isPending = member.status === "pending_activation";
                      const isActive = member.status === "active";
                      const roleObj = roles.find((r) => r.id === member.roleId);

                      return (
                        <tr
                          key={member.id || member._id}
                          className="hover:bg-primary-light/10 transition-colors"
                        >
                          {/* 1. Name & Email */}
                          <td className="px-3.5 py-2.5 whitespace-nowrap">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center border border-primary/20 shrink-0">
                                {member.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-theme text-xs truncate">
                                    {member.name}
                                  </span>
                                  {member.isOwner && (
                                    <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-primary text-white">
                                      Owner
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-secondary truncate block">
                                  {member.email}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* 2. Role */}
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border ${
                                roleObj?.badgeColor || "bg-primary-light text-primary border-primary/20"
                              }`}
                            >
                              <Shield size={11} />
                              {member.roleName}
                            </span>
                          </td>

                          {/* 3. Contact Phone */}
                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-secondary font-mono">
                            {member.phone ? `+91 ${member.phone}` : "—"}
                          </td>

                          {/* 4. Account Status (Clean static badge, no popup button) */}
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {isPending ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                <Clock size={11} />
                                <span>Activation Pending</span>
                              </span>
                            ) : isActive ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-green-500/15 text-green-700 dark:text-green-300 border border-green-500/30">
                                <CheckCircle2 size={11} />
                                <span>Active</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-500/15 text-gray-700 dark:text-gray-300 border border-gray-500/30">
                                <span>Suspended</span>
                              </span>
                            )}
                          </td>

                          {/* 5. Permissions */}
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedMember(member)}
                              className="inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline cursor-pointer"
                            >
                              <Layers size={11} />
                              <span>{member.permissions?.length || 0} modules</span>
                            </button>
                          </td>

                          {/* 6. Last Login */}
                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-secondary">
                            {formatDate(member.lastLoginAt)}
                          </td>

                          {/* 7. Actions (Redesigned matching /tables module) */}
                          <td className="px-3.5 py-2.5 whitespace-nowrap text-right w-24">
                            <StaffActionsMenu
                              member={member}
                              isResending={resendingId === (member.id || member._id)}
                              onViewDetails={(m) => setSelectedMember(m)}
                              onEdit={(m) => {
                                setEditingMember(m);
                                setShowInviteModal(true);
                              }}
                              onResendActivation={(m) => handleResendActivation(m)}
                              onToggleStatus={(m) => handleToggleStatus(m)}
                              onDelete={(m) => handleDelete(m)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Roles & Permissions Matrix */}
      {activeTab === "roles" && <RolesMatrixTab />}

      {/* Modals & Slide-over Drawers */}
      <InviteMemberModal
        isOpen={showInviteModal}
        onClose={() => {
          setShowInviteModal(false);
          setEditingMember(null);
        }}
        editingMember={editingMember}
      />

      <MemberDetailsDrawer
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        member={selectedMember}
        isResending={resendingId === (selectedMember?.id || selectedMember?._id)}
        onEdit={(m) => {
          setSelectedMember(null);
          setEditingMember(m);
          setShowInviteModal(true);
        }}
        onResendActivation={(m) => handleResendActivation(m)}
        onToggleStatus={(m) => handleToggleStatus(m)}
        onDelete={(m) => handleDelete(m)}
      />
    </div>
  );
}
