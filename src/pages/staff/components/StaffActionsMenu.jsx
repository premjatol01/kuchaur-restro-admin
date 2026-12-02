import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  MoreVertical,
  Eye,
  Pencil,
  RotateCcw,
  ToggleRight,
  Trash2,
  Loader2,
} from "lucide-react";

export default function StaffActionsMenu({
  member,
  onViewDetails,
  onEdit,
  onResendActivation,
  onToggleStatus,
  onDelete,
  isResending = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, right: 0 });
  const triggerRef = useRef(null);

  const isPending = member.status === "pending_activation";
  const isActive = member.status === "active";
  const isOwner = Boolean(member.isOwner);

  const calculatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuHeight = isPending ? 210 : 170;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < menuHeight + 10 && rect.top > menuHeight;

    setPosition({
      top: openUpward ? rect.top - menuHeight - 4 : rect.bottom + 4,
      right: Math.max(12, window.innerWidth - rect.right),
    });
  };

  const handleToggle = (e) => {
    e.stopPropagation();
    if (!isOpen) {
      calculatePosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleScrollOrResize = () => setIsOpen(false);

    const handleClickOutside = (e) => {
      if (triggerRef.current && triggerRef.current.contains(e.target)) {
        return;
      }
      const memberKey = member.id || member._id;
      const menuEl = document.getElementById(`staff-actions-menu-${memberKey}`);
      if (menuEl && !menuEl.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, member.id, member._id]);

  const itemClass =
    "w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium text-theme hover:bg-primary-light/50 transition-colors cursor-pointer text-left whitespace-nowrap";

  const handleAction = (action) => (e) => {
    e?.stopPropagation();
    action?.(member);
    if (action !== onResendActivation) {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative inline-block text-right">
      <button
        ref={triggerRef}
        type="button"
        data-dropdown-trigger="true"
        onClick={handleToggle}
        title="Actions"
        aria-label={`Actions for ${member.name}`}
        disabled={isResending}
        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
          isResending
            ? "text-primary bg-primary-light animate-pulse cursor-wait"
            : isOpen
            ? "text-primary bg-primary-light"
            : "text-secondary hover:text-theme hover:bg-primary-light/40"
        }`}
      >
        {isResending ? (
          <Loader2 size={16} className="animate-spin text-primary" />
        ) : (
          <MoreVertical size={16} />
        )}
      </button>

      {isOpen &&
        createPortal(
          <div
            id={`staff-actions-menu-${member.id || member._id}`}
            style={{
              position: "fixed",
              top: `${position.top}px`,
              right: `${position.right}px`,
              zIndex: 99999,
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-56 bg-surface border border-theme rounded-xl shadow-2xl py-1.5 text-left animate-in fade-in zoom-in-95 duration-100 overflow-hidden"
          >
            {/* Action 1: View Details */}
            <button
              type="button"
              onClick={handleAction(onViewDetails)}
              className={itemClass}
            >
              <Eye size={15} className="text-secondary shrink-0" />
              <span className="truncate">View Profile & Capabilities</span>
            </button>

            {/* Action 2: Edit Role & Permissions */}
            {!isOwner && (
              <button
                type="button"
                onClick={handleAction(onEdit)}
                className={itemClass}
              >
                <Pencil size={15} className="text-secondary shrink-0" />
                <span className="truncate">Edit Role & Permissions</span>
              </button>
            )}

            {/* Action 3: Resend Activation Link (with live loading state) */}
            {isPending && (
              <button
                type="button"
                disabled={isResending}
                onClick={handleAction(onResendActivation)}
                className={`${itemClass} text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 dark:hover:bg-amber-500/15 disabled:opacity-50 disabled:cursor-wait`}
              >
                {isResending ? (
                  <>
                    <Loader2 size={15} className="animate-spin text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      Sending Email...
                    </span>
                  </>
                ) : (
                  <>
                    <RotateCcw size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Resend Activation Link</span>
                  </>
                )}
              </button>
            )}

            {/* Action 4 & 5: Status Toggle & Delete */}
            {!isOwner && (
              <>
                <div className="my-1 border-t border-theme/60" />

                {/* Only active or inactive accounts can be suspended or reactivated; pending activation requires user to set their password */}
                {!isPending && (
                  <button
                    type="button"
                    onClick={handleAction(onToggleStatus)}
                    className={itemClass}
                  >
                    <ToggleRight size={15} className="text-secondary shrink-0" />
                    <span className="truncate">
                      {isActive ? "Suspend Access" : "Reactivate Member"}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAction(onDelete)}
                  className={`${itemClass} text-red-600 hover:bg-red-500/10 dark:hover:bg-red-500/15`}
                >
                  <Trash2 size={15} className="text-red-500 shrink-0" />
                  <span className="truncate">Remove Member</span>
                </button>
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
