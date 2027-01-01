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
import { useAsyncAction } from "../../utils/useAsyncAction";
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
    loading,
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
  const { isBusy, run } = useAsyncAction();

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

  const handleToggleStatus = (member) => {
    const memberId = member.id || member._id;
    return run(`toggle:${memberId}`, async () => {
      try {
        const next = await toggleMemberStatus(memberId);
        toast.success(`${member.name}'s account is now ${next}.`);
        if (selectedMember?.id === member.id || selectedMember?._id === member._id) {
          setSelectedMember((prev) => ({ ...prev, status: next }));
        }
      } catch (err) {
        toast.error(err.message || "Cannot change status.");
      }
    });
  };

  const handleDelete = (member) => {
    if (!window.confirm(`Are you sure you want to remove ${member.name} from the staff roster?`)) return;
    const memberId = member.id || member._id;
    return run(`delete:${memberId}`, async () => {
      try {
        await deleteMember(memberId);
        toast.success(`${member.name} has been removed.`);
        if (selectedMember?.id === member.id || selectedMember?._id === member._id) setSelectedMember(null);
      } catch (err) {
        toast.error(err.message || "Failed to remove staff member.");
      }
    });
  };

  if (isInitialLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  // Staff accounts are a module; the plan decides
  if (!hasFeature("multi_staff")) {
    return (
      <FeatureLockedScreen
        featureKey="multi_staff"
        title="Multi-Staff & Role Access Control (RBAC)"
        description="Invite restaurant managers, kitchen chefs, waiters, and cashiers with custom permissions and email-based activation links."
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
          <Button
            size="sm"
            variant="danger"
            loading={loading}
            onClick={() => fetchStaffMembers(true)}
            className="shrink-0"
          >
            Retry
          </Button>
        </div>
      )}
      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-surface rounded-2xl border border-theme divide-y lg:divide-y-0 lg:divide-x divide-theme">
        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-secondary font-medium">Total staff</p>
            <p className="text-xl font-medium font-mono-tabular text-theme mt-1">{stats.total}</p>
          </div>
          <Users size={16} strokeWidth={1.5} className="text-muted shrink-0" />
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-secondary font-medium">Active logins</p>
            <p className="text-xl font-medium font-mono-tabular text-[#16a34a] mt-1">{stats.active}</p>
          </div>
          <CheckCircle2 size={16} strokeWidth={1.5} className="text-[#16a34a] shrink-0" />
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-secondary font-medium">Pending activation</p>
            <p className="text-xl font-medium font-mono-tabular text-[#c27803] mt-1">{stats.pending}</p>
          </div>
          <Clock size={16} strokeWidth={1.5} className="text-[#c27803] shrink-0" />
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-secondary font-medium">Defined roles</p>
            <p className="text-xl font-medium font-mono-tabular text-theme mt-1">{stats.rolesCount}</p>
          </div>
          <Shield size={16} strokeWidth={1.5} className="text-muted shrink-0" />
        </div>
      </div>

      {/* Tabs Header */}
      <div className="flex items-center gap-1 p-1 bg-surface-raised border border-theme rounded-xl w-full sm:w-fit max-w-full overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("members")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === "members"
              ? "bg-surface text-theme border border-theme"
              : "text-secondary hover:text-theme"
          }`}
        >
          <Users size={15} strokeWidth={1.5} className="shrink-0" />
          <span>Team members ({staffMembers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("roles")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === "roles"
              ? "bg-surface text-theme border border-theme"
              : "text-secondary hover:text-theme"
          }`}
        >
          <Shield size={15} strokeWidth={1.5} className="shrink-0" />
          <span>Roles & RBAC matrix ({roles.length})</span>
        </button>
      </div>

      {/* Tab 1: Team Members Roster */}
      {activeTab === "members" && (
        <div className="space-y-4">
          {/* Search & Filters Bar */}
          <div className="flex flex-col lg:flex-row lg:items-start gap-2.5">
            <div className="flex-1 w-full min-w-0">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search staff by name, email, phone, or role..."
                maxLength={60}
                showCount
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
              <Select
                value={roleFilter}
                onChange={setRoleFilter}
                options={roleSelectOptions}
                className="w-full sm:w-48"
              />
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusSelectOptions}
                className="w-full sm:w-40"
              />
              <Button
                variant="primary"
                onClick={() => {
                  setEditingMember(null);
                  setShowInviteModal(true);
                }}
                className="w-full sm:w-auto shrink-0 whitespace-nowrap"
              >
                <UserPlus size={16} className="shrink-0" />
                <span>Invite Member</span>
              </Button>
            </div>
          </div>

          {/* Members Table */}
          {filteredStaff.length === 0 ? (
            <div className="bg-surface border border-theme rounded-2xl p-8">
              <EmptyState
                title="No staff members found"
                description={
                  searchQuery || roleFilter !== "all" || statusFilter !== "all"
                    ? "No members match your selected filters. Try clearing filters to see the full team."
                    : "Invite your kitchen staff, waiters, floor managers, and cashiers to collaborate on KuchAur."
                }
                actionLabel="Invite Member"
                onAction={() => {
                  setEditingMember(null);
                  setShowInviteModal(true);
                }}
              />
            </div>
          ) : (
            <div className="bg-surface border border-theme rounded-2xl overflow-hidden">
              {/* Mobile Staff Cards */}
              <div className="md:hidden divide-y divide-theme-faded">
                {filteredStaff.map((member) => {
                  const isPending = member.status === "pending_activation";
                  const isActive = member.status === "active";
                  const roleObj = roles.find((r) => r.id === member.roleId);
                  return (
                    <div key={member.id || member._id} className="p-4 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-lg bg-surface-raised border border-theme text-theme font-medium text-xs flex items-center justify-center shrink-0">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-sm text-theme truncate">{member.name}</span>
                            {member.isOwner && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary-light text-primary">Owner</span>
                            )}
                          </div>
                          <p className="text-xs text-secondary truncate mt-0.5">{member.email}</p>
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium border ${roleObj?.badgeColor || "bg-surface-raised text-theme border-theme"}`}>
                              <Shield size={11} />
                              {member.roleName}
                            </span>
                            <span className={`inline-flex items-center gap-1 text-xs font-medium ${isPending ? "text-[#c27803]" : isActive ? "text-[#16a34a]" : "text-muted"}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${isPending ? "bg-[#c27803]" : isActive ? "bg-[#16a34a]" : "bg-theme-strong"}`} />
                              {isPending ? "Pending" : isActive ? "Active" : "Suspended"}
                            </span>
                          </div>
                        </div>
                      </div>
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
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block w-full overflow-x-auto lg:overflow-x-visible">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-surface-raised border-b border-theme sticky top-0 z-10">
                    <tr className="text-secondary font-medium text-[12px]">
                      <th className="px-4 py-3 whitespace-nowrap">Team member</th>
                      <th className="px-3 py-3 whitespace-nowrap">Role</th>
                      <th className="px-3 py-3 whitespace-nowrap">Contact phone</th>
                      <th className="px-3 py-3 whitespace-nowrap">Status</th>
                      <th className="px-3 py-3 whitespace-nowrap">Permissions</th>
                      <th className="px-3 py-3 whitespace-nowrap">Last login</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-faded">
                    {filteredStaff.map((member) => {
                      const isPending = member.status === "pending_activation";
                      const isActive = member.status === "active";
                      const roleObj = roles.find((r) => r.id === member.roleId);

                      return (
                        <tr
                          key={member.id || member._id}
                          className="hover:bg-surface-raised/60 transition-colors"
                        >
                          {/* 1. Name & Email */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-theme font-medium text-xs flex items-center justify-center shrink-0">
                                {member.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-medium text-theme text-[13px] truncate">
                                    {member.name}
                                  </span>
                                  {member.isOwner && (
                                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary-light text-primary">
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
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium border ${
                                roleObj?.badgeColor || "bg-surface-raised text-theme border-theme"
                              }`}
                            >
                              <Shield size={11} />
                              {member.roleName}
                            </span>
                          </td>

                          {/* 3. Contact Phone */}
                          <td className="px-3 py-3 whitespace-nowrap text-xs text-secondary font-mono-tabular">
                            {member.phone ? `+91 ${member.phone}` : "—"}
                          </td>

                          {/* 4. Account Status (Clean static badge, no popup button) */}
                          <td className="px-3 py-3 whitespace-nowrap">
                            {isPending ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c27803]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#c27803]" />
                                <span>Pending</span>
                              </span>
                            ) : isActive ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16a34a]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                                <span>Active</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                                <span className="w-1.5 h-1.5 rounded-full bg-theme-strong" />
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
        isTogglingStatus={isBusy(`toggle:${selectedMember?.id || selectedMember?._id}`)}
        isDeleting={isBusy(`delete:${selectedMember?.id || selectedMember?._id}`)}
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
