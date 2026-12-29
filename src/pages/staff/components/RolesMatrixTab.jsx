import React, { useState } from "react";
import { Shield, Save } from "lucide-react";
import { toast } from "sonner";
import { useStaffStore } from "../../../store/staffStore";
import { ADMIN_ONLY_MODULES, PERMISSION_GROUPS } from "../data/staffData";
import Button from "../../../components/ui/Button";

export default function RolesMatrixTab() {
  const { roles, staffMembers, updateRolePermissions } = useStaffStore();
  const [selectedRoleId, setSelectedRoleId] = useState("manager");

  const currentRole = roles.find((r) => r.id === selectedRoleId) || roles[0];
  const [rolePermissions, setRolePermissions] = useState(currentRole.permissions || []);
  const [isDirty, setIsDirty] = useState(false);

  const handleSelectRole = (rId) => {
    setSelectedRoleId(rId);
    const r = roles.find((x) => x.id === rId);
    if (r) {
      setRolePermissions(r.permissions || []);
      setIsDirty(false);
    }
  };

  const handleToggle = (permId) => {
    if (currentRole.isProtected) {
      toast.info("Restaurant Admin role has permanent full access to all capabilities.");
      return;
    }

    setRolePermissions((prev) => {
      const next = prev.includes(permId)
        ? prev.filter((p) => p !== permId)
        : [...prev, permId];
      setIsDirty(true);
      return next;
    });
  };

  const handleToggleGroup = (group) => {
    if (currentRole.isProtected) return;

    const groupIds = group.permissions.map((p) => p.id);
    const allActive = groupIds.every((id) => rolePermissions.includes(id));

    setRolePermissions((prev) => {
      const next = allActive
        ? prev.filter((id) => !groupIds.includes(id))
        : Array.from(new Set([...prev, ...groupIds]));
      setIsDirty(true);
      return next;
    });
  };

  const handleSave = () => {
    updateRolePermissions(selectedRoleId, rolePermissions);
    setIsDirty(false);
    toast.success(`Permissions for "${currentRole.name}" saved.`);
  };

  const countStaffWithRole = (rId) => staffMembers.filter((m) => m.roleId === rId).length;

  return (
    <div className="space-y-5">
      {/* Role Picker Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-medium text-theme">System role profiles</h3>
            <p className="text-xs text-secondary mt-0.5">
              Select a role to view or customize its default module access
            </p>
          </div>
          <span className="text-xs text-secondary shrink-0 whitespace-nowrap font-mono-tabular">
            {roles.length} roles
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {roles.map((r) => {
            const isSelected = selectedRoleId === r.id;
            const staffCount = countStaffWithRole(r.id);

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRole(r.id)}
                className={`p-3 rounded-xl border text-left transition-colors active:scale-[0.98] cursor-pointer ${
                  isSelected
                    ? "bg-primary text-white border-primary"
                    : "bg-surface border-theme hover:border-primary/40 text-theme"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <Shield size={15} strokeWidth={1.5} className={isSelected ? "text-white shrink-0" : "text-primary shrink-0"} />
                  <span
                    className={`text-[11px] font-medium px-1.5 py-0.5 rounded-md whitespace-nowrap ${
                      isSelected ? "bg-white/20 text-white" : "bg-surface-raised text-secondary"
                    }`}
                  >
                    {staffCount} staff
                  </span>
                </div>
                <p className="text-xs font-medium truncate">{r.name}</p>
                <p className={`text-[11px] mt-0.5 truncate ${isSelected ? "text-white/80" : "text-secondary"}`}>
                  {r.permissions?.length || 0} modules
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Role Details & Permission Matrix Card */}
      <div className="bg-surface rounded-2xl border border-theme overflow-hidden divide-y divide-theme-faded">
        {/* Selected Role Header */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-medium text-theme">{currentRole.name}</h4>
              <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md border whitespace-nowrap ${currentRole.badgeColor}`}>
                {currentRole.isProtected ? "Full access" : `${rolePermissions.length} selected`}
              </span>
            </div>
            <p className="text-xs text-secondary max-w-2xl leading-relaxed">
              {currentRole.description}
            </p>
            {!currentRole.isProtected && (
              <p className="text-[11px] text-muted pt-0.5">
                Owner-only modules ({ADMIN_ONLY_MODULES.join(", ")}) stay restricted to Restaurant Admin.
              </p>
            )}
          </div>

          <Button
            variant="primary"
            onClick={handleSave}
            disabled={!isDirty || currentRole.isProtected}
            className="w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <Save size={14} className="shrink-0" />
            <span>{isDirty ? "Save Role Changes" : "Saved"}</span>
          </Button>
        </div>

        {/* Permission Groups separated cleanly by hairline dividers */}
        {PERMISSION_GROUPS.map((group) => {
          const groupPermIds = group.permissions.map((p) => p.id);
          const activeCount = groupPermIds.filter((id) => rolePermissions.includes(id)).length;
          const allActive = activeCount === groupPermIds.length;

          return (
            <div key={group.group} className="p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h5 className="text-sm font-medium text-theme">{group.group}</h5>
                    <span className="text-xs font-mono-tabular text-secondary">
                      ({activeCount}/{group.permissions.length})
                    </span>
                  </div>
                  <p className="text-xs text-secondary mt-0.5">{group.description}</p>
                </div>

                {!currentRole.isProtected && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleToggleGroup(group)}
                    className="self-start sm:self-center shrink-0 whitespace-nowrap"
                  >
                    {allActive ? "Clear all" : "Select all"}
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {group.permissions.map((perm) => {
                  const isChecked = rolePermissions.includes(perm.id);

                  return (
                    <label
                      key={perm.id}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs transition-colors ${
                        isChecked
                          ? "border-primary/50 bg-primary-light/15 text-theme"
                          : "border-theme bg-surface hover:border-primary/30 text-secondary"
                      } ${currentRole.isProtected ? "opacity-80 cursor-default" : "cursor-pointer"}`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={currentRole.isProtected}
                        onChange={() => handleToggle(perm.id)}
                        className="mt-0.5 w-4 h-4 rounded border-theme accent-[var(--color-primary)] shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-medium text-theme block leading-snug">{perm.label}</span>
                        <span className="text-[11px] text-secondary block mt-1 leading-snug">{perm.description}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
