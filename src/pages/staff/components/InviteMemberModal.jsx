import React, { useState, useEffect } from "react";
import { UserPlus, Mail, Phone, Shield, Check, Info, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import { useStaffStore } from "../../../store/staffStore";
import { PERMISSION_GROUPS, PRESET_ROLES } from "../data/staffData";

export default function InviteMemberModal({ isOpen, onClose, editingMember = null, onSaved }) {
  const { roles, inviteMember, updateMember, loading } = useStaffStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roleId, setRoleId] = useState("manager");
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [touched, setTouched] = useState({ name: false, email: false, phone: false });
  const [phoneWarning, setPhoneWarning] = useState("");
  const [error, setError] = useState("");

  const isEditing = Boolean(editingMember);

  // Sync state when opening or switching member
  useEffect(() => {
    if (isOpen) {
      setError("");
      setPhoneWarning("");
      setTouched({ name: false, email: false, phone: false });
      if (editingMember) {
        setName(editingMember.name || "");
        setEmail(editingMember.email || "");
        setPhone(String(editingMember.phone || "").replace(/\D/g, "").slice(-10));
        setRoleId(editingMember.roleId || "manager");
        setSelectedPermissions(editingMember.permissions || []);
      } else {
        setName("");
        setEmail("");
        setPhone("");
        setRoleId("manager");
        const defaultRole = roles.find((r) => r.id === "manager") || roles[1];
        setSelectedPermissions(defaultRole?.permissions || []);
      }
    }
  }, [isOpen, editingMember, roles]);

  const validateFields = () => {
    const errs = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      errs.name = name.length > 0 ? "Name cannot contain only spaces." : "Full name is required.";
    } else if (trimmedName.length < 2) {
      errs.name = "Full name must be at least 2 characters.";
    } else if (name.length > 100) {
      errs.name = "Full name cannot exceed 100 characters.";
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errs.email = "Email address is required.";
    } else if (trimmedEmail.length > 120) {
      errs.email = "Email address cannot exceed 120 characters.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = "Enter a valid email address (e.g. name@restaurant.com).";
    }

    if (phone) {
      if (phone.length < 10) {
        errs.phone = `Enter a 10-digit mobile number (${phone.length}/10 digits).`;
      } else if (!/^[6-9]\d{9}$/.test(phone)) {
        errs.phone = "Mobile number must start with 6, 7, 8, or 9.";
      }
    } else if (phoneWarning) {
      errs.phone = phoneWarning;
    }

    return errs;
  };

  const liveErrors = validateFields();
  const nameError = touched.name ? liveErrors.name : "";
  const emailError = touched.email ? liveErrors.email : "";
  const phoneError = phone.length > 0 || phoneWarning ? liveErrors.phone : "";

  // When role changes and not editing, update permissions to role default
  const handleRoleChange = (newRoleId) => {
    setRoleId(newRoleId);
    const found = roles.find((r) => r.id === newRoleId);
    if (found) {
      setSelectedPermissions(found.permissions || []);
    }
  };

  const handleTogglePermission = (permId) => {
    setSelectedPermissions((prev) =>
      prev.includes(permId) ? prev.filter((p) => p !== permId) : [...prev, permId]
    );
  };

  const handleToggleGroup = (group) => {
    const groupPermIds = group.permissions.map((p) => p.id);
    const allSelected = groupPermIds.every((id) => selectedPermissions.includes(id));
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((id) => !groupPermIds.includes(id)));
    } else {
      setSelectedPermissions((prev) => Array.from(new Set([...prev, ...groupPermIds])));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, phone: true });
    const errs = validateFields();
    const firstErr = errs.name || errs.email || errs.phone;
    if (firstErr) {
      setError(firstErr);
      return;
    }
    setError("");

    try {
      if (isEditing) {
        await updateMember(editingMember.id || editingMember._id, {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          roleId,
          permissions: selectedPermissions,
        });
        toast.success(`Updated ${name}'s profile and role permissions.`);
      } else {
        const created = await inviteMember({
          name,
          email,
          phone,
          roleId,
          permissions: selectedPermissions,
        });
        toast.success(`Invitation email dispatched to ${created.email}`);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || "Failed to process member.");
    }
  };

  const roleOptions = roles.map((r) => ({
    value: r.id,
    label: r.name,
  }));

  const selectedRoleObj = roles.find((r) => r.id === roleId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Team Member: ${editingMember?.name}` : "Invite New Team Member"}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Basic Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            placeholder="e.g. Ramesh Chandra"
            maxLength={100}
            showCount
            value={name}
            onChange={(e) => {
              setTouched((prev) => ({ ...prev, name: true }));
              setName(e.target.value.slice(0, 100));
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
            error={nameError}
            required
          />

          <Input
            label="Staff Email Address"
            type="email"
            placeholder="e.g. ramesh@restaurant.com"
            maxLength={120}
            showCount
            value={email}
            onChange={(e) => {
              setTouched((prev) => ({ ...prev, email: true }));
              setEmail(e.target.value.slice(0, 120));
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
            hint="Activation invite link will be sent to this email"
            error={emailError}
            required
            disabled={isEditing && editingMember?.isOwner}
          />

          <Input
            label="Mobile Phone (Optional)"
            type="tel"
            inputMode="numeric"
            placeholder="10-digit mobile number"
            maxLength={10}
            showCount
            value={phone}
            onChange={(e) => {
              const raw = e.target.value;
              setTouched((prev) => ({ ...prev, phone: true }));
              const hasNonDigits = /[^\d]/.test(raw);
              setPhoneWarning(hasNonDigits ? "Mobile number can contain digits (0-9) only." : "");
              setPhone(raw.replace(/\D/g, "").slice(0, 10));
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
            error={phoneError}
          />

          <div>
            <label className="text-xs font-medium text-theme block mb-1">
              Assigned Role <span className="text-red-500">*</span>
            </label>
            <Select
              value={roleId}
              onChange={handleRoleChange}
              options={roleOptions}
              disabled={isEditing && editingMember?.isOwner}
            />
          </div>
        </div>

        {/* Role Description Note */}
        {selectedRoleObj && (
          <div className="pt-3 border-t border-theme-faded text-xs flex items-start gap-2.5">
            <Shield size={15} className="text-primary mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-theme">{selectedRoleObj.name}</p>
              <p className="text-secondary mt-0.5">{selectedRoleObj.description}</p>
            </div>
          </div>
        )}

        {/* Email Activation Explainer */}
        {!isEditing && (
          <div className="pt-3 border-t border-theme-faded text-xs flex items-start gap-2.5 text-secondary">
            <Mail size={15} className="text-[#c27803] mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-medium text-theme">Email account activation</p>
              <p className="text-[11px] leading-relaxed">
                An activation email with a one-time link will be sent so the staff member can set their password and sign in.
              </p>
            </div>
          </div>
        )}

        {/* Granular Permissions Matrix */}
        <div className="space-y-3 pt-3 border-t border-theme-faded">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-theme">
              Role permissions ({selectedPermissions.length} enabled)
            </label>
            <span className="text-[11px] text-secondary">Check or uncheck to customize</span>
          </div>

          <div className="border border-theme rounded-xl divide-y divide-theme-faded overflow-hidden">
            {PERMISSION_GROUPS.map((group) => {
              const groupPermIds = group.permissions.map((p) => p.id);
              const groupActiveCount = groupPermIds.filter((id) => selectedPermissions.includes(id)).length;
              const allChecked = groupActiveCount === groupPermIds.length;

              return (
                <div key={group.group} className="p-3.5 space-y-2.5">
                  <div className="flex items-start sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h5 className="text-xs font-medium text-theme">{group.group}</h5>
                      <p className="text-[11px] text-secondary mt-0.5">{group.description}</p>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleToggleGroup(group)}
                      className="shrink-0 whitespace-nowrap"
                    >
                      {allChecked ? "Clear" : "Select all"}
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.permissions.map((perm) => {
                      const isChecked = selectedPermissions.includes(perm.id);
                      return (
                        <label
                          key={perm.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                            isChecked
                              ? "border-primary/50 bg-primary-light/15 text-theme"
                              : "border-theme bg-surface hover:border-primary/30 text-secondary"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleTogglePermission(perm.id)}
                            className="mt-0.5 w-4 h-4 rounded border-theme accent-[var(--color-primary)] shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-medium text-theme block leading-tight">{perm.label}</span>
                            <span className="text-[11px] text-secondary block mt-0.5 leading-snug">{perm.description}</span>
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

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-3 border-t border-theme-faded">
          <Button type="button" variant="secondary" className="w-full sm:flex-1 whitespace-nowrap" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:flex-1 whitespace-nowrap" loading={loading} disabled={loading}>
            {isEditing ? "Save Permissions" : "Send Invite"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
