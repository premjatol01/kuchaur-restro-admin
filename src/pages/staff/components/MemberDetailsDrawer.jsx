import React from "react";
import {
  X,
  Mail,
  Phone,
  Shield,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Pencil,
  Power,
  Trash2,
  Calendar,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import Drawer from "../../../components/ui/Drawer";
import Button from "../../../components/ui/Button";
import { PERMISSION_GROUPS } from "../data/staffData";

function formatDate(dateStr) {
  if (!dateStr) return "Never";
  try {
    return new Date(dateStr).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export default function MemberDetailsDrawer({
  isOpen,
  onClose,
  member,
  onEdit,
  onResendActivation,
  onToggleStatus,
  onDelete,
  isResending = false,
  isTogglingStatus = false,
  isDeleting = false,
}) {
  if (!isOpen || !member) return null;

  const isPending = member.status === "pending_activation";
  const isActive = member.status === "active";

  const memberPermissions = member.permissions || [];

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Team Member Profile" size="md">
      <div className="space-y-5 p-4 sm:p-6">
        {/* Header Profile Summary */}
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-surface-raised border border-theme text-primary font-semibold text-lg flex items-center justify-center shrink-0">
            {member.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-theme truncate">{member.name}</h3>
              {member.isOwner && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-primary-light text-primary whitespace-nowrap">
                  Account Owner
                </span>
              )}
            </div>
            <p className="text-xs text-secondary font-medium mt-0.5">{member.roleName}</p>

            <div className="mt-2 flex items-center gap-2.5 flex-wrap">
              {isPending ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c27803]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c27803]" />
                  Activation Pending
                </span>
              ) : isActive ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16a34a]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                  Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                  <span className="w-1.5 h-1.5 rounded-full bg-theme-strong" />
                  Suspended
                </span>
              )}

              <span className="text-xs text-secondary">
                &middot; {memberPermissions.length} permissions assigned
              </span>
            </div>
          </div>
        </div>

        {/* Pending Activation Notice */}
        {isPending && (
          <div className="pt-4 border-t border-theme-faded space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={16} className="text-[#c27803] mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h4 className="text-xs font-medium text-theme">Awaiting Email Activation</h4>
                <p className="text-xs text-secondary leading-relaxed">
                  An invitation email with a one-time activation token was dispatched to <strong>{member.email}</strong>.
                </p>
              </div>
            </div>

            <Button
              size="sm"
              loading={isResending}
              onClick={() => onResendActivation?.(member)}
              className="w-full whitespace-nowrap"
            >
              {!isResending && <RotateCcw size={13} className="shrink-0" />}
              <span>{isResending ? "Sending Link..." : "Resend Activation Link"}</span>
            </Button>
          </div>
        )}

        {/* Contact Information */}
        <div className="pt-4 border-t border-theme-faded space-y-3">
          <h4 className="text-xs font-medium text-secondary">Contact & credentials</h4>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-secondary flex items-center gap-1.5 shrink-0">
                <Mail size={13} className="text-primary" /> Email
              </span>
              <span className="font-medium text-theme select-all truncate">{member.email}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-secondary flex items-center gap-1.5 shrink-0">
                <Phone size={13} className="text-primary" /> Phone
              </span>
              <span className="font-medium font-mono-tabular text-theme">{member.phone || "—"}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-secondary flex items-center gap-1.5 shrink-0">
                <Calendar size={13} className="text-primary" /> Invited
              </span>
              <span className="text-secondary">{formatDate(member.invitedAt)}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-secondary flex items-center gap-1.5 shrink-0">
                <Clock size={13} className="text-primary" /> Last Login
              </span>
              <span className="text-secondary">{formatDate(member.lastLoginAt)}</span>
            </div>
          </div>
        </div>

        {/* Granular Permissions Breakdown (No inner scrollbar) */}
        <div className="pt-4 border-t border-theme-faded space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-medium text-secondary">
              Assigned capabilities ({memberPermissions.length})
            </h4>
            <span className="text-[11px] text-secondary shrink-0">{member.roleName}</span>
          </div>

          <div className="divide-y divide-theme-faded">
            {PERMISSION_GROUPS.map((group) => {
              const activeInGroup = group.permissions.filter((p) => memberPermissions.includes(p.id));
              if (activeInGroup.length === 0) return null;

              return (
                <div key={group.group} className="py-3 first:pt-0 last:pb-0 text-xs space-y-2">
                  <div className="flex items-center justify-between font-medium text-theme">
                    <span className="flex items-center gap-1.5">
                      <Layers size={13} className="text-primary" />
                      {group.group}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-secondary">{activeInGroup.length}/{group.permissions.length}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {activeInGroup.map((p) => (
                      <span
                        key={p.id}
                        className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-surface-raised text-theme border border-theme"
                      >
                        <CheckCircle2 size={10} className="text-primary shrink-0" />
                        {p.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions (Buttons with single line text) */}
        <div className="pt-4 border-t border-theme-faded space-y-2.5">
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              className="flex-1 whitespace-nowrap"
              disabled={isDeleting || isTogglingStatus}
              onClick={() => onEdit?.(member)}
            >
              <Pencil size={14} className="shrink-0" />
              <span>Edit Permissions</span>
            </Button>

            {!member.isOwner && (
              <Button
                variant="secondary"
                loading={isDeleting}
                disabled={isTogglingStatus}
                onClick={() => onDelete?.(member)}
                title="Delete Member"
                aria-label="Delete Member"
                className="px-3 text-secondary hover:text-red-500 shrink-0"
              >
                {!isDeleting && <Trash2 size={15} />}
              </Button>
            )}
          </div>

          {!member.isOwner && !isPending && (
            <Button
              variant="secondary"
              className="w-full whitespace-nowrap"
              loading={isTogglingStatus}
              disabled={isDeleting}
              onClick={() => onToggleStatus?.(member)}
            >
              {!isTogglingStatus && <Power size={14} className={`${isActive ? "text-amber-500" : "text-green-500"} shrink-0`} />}
              <span>{isActive ? "Suspend Access" : "Reactivate Member"}</span>
            </Button>
          )}
        </div>
      </div>
    </Drawer>
  );
}
