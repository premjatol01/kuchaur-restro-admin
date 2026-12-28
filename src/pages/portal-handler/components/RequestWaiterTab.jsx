import React, { useState } from "react";
import { Bell, Plus, Trash2, Clock, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { usePortalHandlerStore } from "../../../store/portalHandlerStore";
import Button from "../../../components/ui/Button";
import FieldCounterLabel from "../../orders/components/FieldCounterLabel";
import { PORTAL_LIMITS, validatePortalText } from "../utils/portalValidation";

export default function RequestWaiterTab() {
  const {
    portalData,
    addWaiterOption,
    removeWaiterOption,
    updateWaiterText,
    updateWaiterTime,
    toggleWaiterMaster,
  } = usePortalHandlerStore();

  const { waiterRequest } = portalData;
  const [newOptionLabel, setNewOptionLabel] = useState("");
  const [optionTouched, setOptionTouched] = useState(false);

  const getOptionError = () => {
    const trimmed = newOptionLabel.trim();
    const baseErr = validatePortalText(newOptionLabel, {
      label: "Option name",
      required: true,
      min: 2,
      max: PORTAL_LIMITS.WAITER_OPTION,
    });
    if (baseErr) return baseErr;
    const isDuplicate = (waiterRequest.options || []).some(
      (opt) => opt.label?.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) return "This option already exists.";
    return "";
  };

  const optionError = optionTouched || newOptionLabel.length > 0 ? getOptionError() : "";
  const instructionsText = waiterRequest.instructionsText || "";
  const instructionsError = validatePortalText(instructionsText, {
    label: "Instruction text",
    min: 3,
    max: PORTAL_LIMITS.WAITER_INSTRUCTIONS,
  });

  const handleAddOption = (e) => {
    e.preventDefault();
    setOptionTouched(true);
    const err = getOptionError();
    if (err) {
      toast.error(err);
      return;
    }
    addWaiterOption(newOptionLabel.trim());
    setNewOptionLabel("");
    setOptionTouched(false);
  };

  return (
    <div className="bg-surface rounded-xl border border-theme p-5 space-y-6">
      {/* Header & Feature Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-theme">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Bell size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-theme">
              Request Waiter Handler
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Configure table assistance options, customer message, and cooldown time.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleWaiterMaster()}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
            waiterRequest.enabled
              ? "bg-green-600 border-green-700 text-white hover:bg-green-700"
              : "bg-surface-soft border-theme text-theme hover:bg-gray-200"
          }`}
        >
          {waiterRequest.enabled ? "Feature Enabled" : "Feature Disabled"}
        </button>
      </div>

      {/* 1. Request Options (Add Options & List Options) */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-theme">
          Service Request Options ({(waiterRequest.options || []).length})
        </h4>

        {/* Add Option Input */}
        <form onSubmit={handleAddOption} className="max-w-lg space-y-1">
          <FieldCounterLabel
            htmlFor="new-waiter-option"
            label="New Option"
            count={newOptionLabel.length}
            max={PORTAL_LIMITS.WAITER_OPTION}
            hasError={Boolean(optionError)}
          />
          <div className="flex gap-2">
            <input
              id="new-waiter-option"
              type="text"
              maxLength={PORTAL_LIMITS.WAITER_OPTION}
              value={newOptionLabel}
              onChange={(e) => {
                setOptionTouched(true);
                setNewOptionLabel(e.target.value.slice(0, PORTAL_LIMITS.WAITER_OPTION));
              }}
              onBlur={() => setOptionTouched(true)}
              placeholder="Type option name (e.g. Water Refill, Extra Cutlery)..."
              className={`flex-1 px-3 py-2 text-xs rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none ${
                optionError
                  ? "border-red-400 focus:border-red-500"
                  : "border-theme focus:border-primary"
              }`}
            />
            <Button variant="primary" size="sm" icon={Plus} type="submit">
              Add Option
            </Button>
          </div>
          {optionError && <p className="text-[11px] text-red-500">{optionError}</p>}
        </form>

        {/* Options List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(waiterRequest.options || []).map((option) => (
            <div
              key={option.id}
              className="p-3 rounded-xl border border-theme bg-surface-soft flex items-center justify-between gap-2 shadow-2xs"
            >
              <span className="text-xs font-semibold text-theme truncate">
                {option.label}
              </span>
              <button
                type="button"
                onClick={() => removeWaiterOption(option.id)}
                title="Remove option"
                className="p-1 rounded text-secondary hover:text-red-500 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Customer Notification Text & 3. Cooldown Time */}
      <div className="pt-4 border-t border-theme grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Customer Text */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="waiter-instructions-text" className="text-xs font-semibold text-theme flex items-center gap-1.5">
              <MessageSquare size={14} className="text-primary" />
              <span>Customer Instruction / Reassurance Text</span>
            </label>
            <span
              className={`text-[11px] font-mono-tabular ${
                instructionsError || instructionsText.length >= PORTAL_LIMITS.WAITER_INSTRUCTIONS
                  ? "text-red-500 font-medium"
                  : instructionsText.length >= Math.floor(PORTAL_LIMITS.WAITER_INSTRUCTIONS * 0.85)
                  ? "text-amber-600 font-medium"
                  : "text-muted"
              }`}
            >
              {instructionsText.length}/{PORTAL_LIMITS.WAITER_INSTRUCTIONS}
            </span>
          </div>
          <input
            id="waiter-instructions-text"
            type="text"
            maxLength={PORTAL_LIMITS.WAITER_INSTRUCTIONS}
            value={instructionsText}
            onChange={(e) => updateWaiterText(e.target.value.slice(0, PORTAL_LIMITS.WAITER_INSTRUCTIONS))}
            placeholder="e.g. A service captain has been notified and is heading to your table."
            className={`w-full px-3 py-2 text-xs rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none ${
              instructionsError
                ? "border-red-400 focus:border-red-500"
                : "border-theme focus:border-primary"
            }`}
          />
          {instructionsError ? (
            <p className="text-[11px] text-red-500">{instructionsError}</p>
          ) : (
            <p className="text-[11px] text-secondary">
              Message displayed to customer after they request assistance.
            </p>
          )}
        </div>

        {/* Cooldown Time */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-theme flex items-center gap-1.5">
            <Clock size={14} className="text-primary" />
            <span>Spam Cooldown Interval</span>
          </label>
          <select
            value={waiterRequest.cooldownMinutes || 2}
            onChange={(e) => updateWaiterTime(Number(e.target.value))}
            className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-theme bg-surface text-theme focus:outline-none focus:border-primary"
          >
            <option value={1}>1 Minute between requests</option>
            <option value={2}>2 Minutes between requests</option>
            <option value={3}>3 Minutes between requests</option>
            <option value={5}>5 Minutes between requests</option>
          </select>
          <p className="text-[11px] text-secondary">
            Minimum waiting period before the same table can call staff again.
          </p>
        </div>
      </div>
    </div>
  );
}
