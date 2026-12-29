import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { QrCode, Check, ArrowUpRight } from "lucide-react";
import { useTablesQRStore } from "../../../store/tablesQRStore";
import { useProfileStore } from "../../../store/profileStore";
import Drawer from "../../../components/ui/Drawer";
import Input from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import { getImageUrl } from "../../../utils/getImageUrl";

export default function TableForm({ isOpen, onClose, editTable }) {
  const { tables, qrCodes, qrTemplates, fetchQRTemplates, addTable, updateTable, generateQRCodes, maxTables, planName } = useTablesQRStore();
  const profile = useProfileStore((state) => state.profile);

  const defaultSections = useMemo(
    () => ["Main Hall", "AC Dining", "Balcony", "Outdoor", "Rooftop", "Lounge"],
    []
  );

  const availableSections = useMemo(() => {
    const custom = profile?.floorSections;
    const baseList = Array.isArray(custom) && custom.length > 0 ? custom : defaultSections;
    const current = editTable?.section;
    if (current && !baseList.includes(current)) {
      return [...baseList, current];
    }
    return baseList;
  }, [profile?.floorSections, editTable?.section, defaultSections]);

  const [form, setForm] = useState({
    tableId: "",
    capacity: "4",
    section: "Main Hall",
    status: "active",
    selectedTemplateId: null,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({ tableId: false, capacity: false });
  const [tableLimitMsg, setTableLimitMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) fetchQRTemplates();
  }, [isOpen, fetchQRTemplates]);

  const liveEditTable = editTable
    ? tables.find((t) => String(t.id || t._id) === String(editTable.id || editTable._id)) || editTable
    : null;

  // Resolve assigned QR object
  const currentQR = useMemo(() => {
    if (!liveEditTable || !liveEditTable.qrCodeId) return null;
    const qrRef = liveEditTable.qrCodeId;
    if (typeof qrRef === "object" && qrRef !== null) {
      const refId = String(qrRef.id || qrRef._id || "");
      const fromStore = qrCodes.find((q) => String(q.id || q._id) === refId);
      return fromStore || qrRef;
    }
    const qrIdStr = String(qrRef);
    return qrCodes.find((q) => String(q.id || q._id) === qrIdStr) || null;
  }, [liveEditTable, qrCodes]);

  // Determine current template ID ('plain', '<templateId>', or null if unassigned)
  const initialTemplateId = useMemo(() => {
    if (!currentQR) return null;
    const rawTpl = currentQR.templateId;
    if (!rawTpl || currentQR.type === "standard") return "plain";
    if (typeof rawTpl === "object" && rawTpl !== null) {
      return String(rawTpl.id || rawTpl._id || "plain");
    }
    return String(rawTpl);
  }, [currentQR]);

  // Find populated current template for display
  const currentTemplate = useMemo(() => {
    if (!currentQR || !currentQR.templateId || currentQR.type === "standard") return null;
    const tId = typeof currentQR.templateId === "object"
      ? String(currentQR.templateId.id || currentQR.templateId._id || "")
      : String(currentQR.templateId);
    return (
      qrTemplates.find((t) => String(t.id || t._id) === tId) ||
      (typeof currentQR.templateId === "object" ? currentQR.templateId : null)
    );
  }, [currentQR, qrTemplates]);

  const activeTemplates = useMemo(() => {
    return qrTemplates.filter((t) => {
      if (t.status === "active") return true;
      const tId = String(t.id || t._id);
      return initialTemplateId && tId === String(initialTemplateId);
    });
  }, [qrTemplates, initialTemplateId]);

  // Initialize form when drawer opens or editing table changes
  useEffect(() => {
    if (!isOpen) return;
    if (editTable) {
      const rawNum = liveEditTable?.tableNo || liveEditTable?.tableId || editTable.tableNo || editTable.tableId || "";
      const cleanNum = String(rawNum).replace(/^table\s*/i, "").trim();
      setForm({
        tableId: cleanNum,
        capacity: String(liveEditTable?.capacity || editTable?.capacity || 4),
        section: liveEditTable?.section || editTable?.section || "Main Hall",
        status: liveEditTable?.status || editTable.status || "active",
        selectedTemplateId: initialTemplateId,
      });
    } else {
      setForm({
        tableId: "",
        capacity: "4",
        section: "Main Hall",
        status: "active",
        selectedTemplateId: null,
      });
    }
    setErrors({});
    setTouched({ tableId: false, capacity: false });
    setTableLimitMsg("");
  }, [isOpen, editTable?.id, initialTemplateId]);

  const validateFields = (nextForm = form) => {
    const errs = {};
    const tableNo = nextForm.tableId.replace(/^table\s*/i, "").trim();
    if (!tableNo) {
      errs.tableId = "Table number is required";
    } else if (tableNo.length > 40) {
      errs.tableId = "Table number cannot exceed 40 characters";
    } else if (!/^[A-Za-z0-9\s\-_/]+$/.test(tableNo)) {
      errs.tableId = "Use only letters, numbers, spaces, -, _, or /";
    } else if (
      tables.some(
        (t) =>
          (t.tableNo || t.tableId || "").replace(/^table\s*/i, "").trim().toLowerCase() === tableNo.toLowerCase() &&
          String(t.id || t._id) !== String(editTable?.id || editTable?._id)
      )
    ) {
      errs.tableId = "Table number already exists";
    } else if (!editTable && tables.length >= (maxTables || 50)) {
      errs.tableId = `Table limit reached (${maxTables || 50} max for ${planName || "Standard"} plan)`;
    }

    const rawCap = String(nextForm.capacity ?? "").trim();
    const numCap = Number(rawCap);
    if (!rawCap || Number.isNaN(numCap) || !Number.isInteger(numCap) || numCap < 1 || numCap > 200) {
      errs.capacity = "Seats must be between 1 and 200";
    }
    return errs;
  };

  const liveErrors = validateFields(form);
  const tableIdError = (touched.tableId ? liveErrors.tableId : errors.tableId) || tableLimitMsg;
  const capacityError = touched.capacity ? liveErrors.capacity : errors.capacity;

  const validate = () => {
    setTouched({ tableId: true, capacity: true });
    const errs = validateFields(form);
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const tableNo = form.tableId.replace(/^table\s*/i, "").trim();
    setIsSubmitting(true);

    try {
      if (editTable) {
        const hasTemplateChanged = String(form.selectedTemplateId ?? "") !== String(initialTemplateId ?? "");

        if (hasTemplateChanged) {
          if (form.selectedTemplateId === null) {
            // Remove / unassign QR code
            await updateTable(editTable.id, {
              tableNo,
              tableId: editTable.tableId,
              capacity: Number(form.capacity) || 4,
              section: form.section || "Main Hall",
              status: form.status,
              qrCodeId: null,
              templateId: null,
            });
          } else {
            // Update to selected template or 'plain'
            const tplParam = form.selectedTemplateId === "plain" ? "plain" : form.selectedTemplateId;
            await updateTable(editTable.id, {
              tableNo,
              tableId: editTable.tableId,
              capacity: Number(form.capacity) || 4,
              section: form.section || "Main Hall",
              status: form.status,
              templateId: tplParam,
            });
          }
        } else {
          // Template untouched — update table details only
          await updateTable(editTable.id, {
            tableNo,
            tableId: editTable.tableId,
            capacity: Number(form.capacity) || 4,
            section: form.section || "Main Hall",
            status: form.status,
          });
        }
        toast.success("Table updated successfully.");
      } else {
        // Add new table
        let finalQrCodeId = undefined;
        if (form.selectedTemplateId !== null) {
          const tplParam = form.selectedTemplateId === "plain" ? null : form.selectedTemplateId;
          const qrs = await generateQRCodes(1, tplParam);
          if (qrs && qrs.length > 0) {
            finalQrCodeId = qrs[0].id;
          }
        }
        await addTable({ tableNo, capacity: Number(form.capacity) || 4, section: form.section || "Main Hall", status: form.status, qrCodeId: finalQrCodeId });
        toast.success("Table added successfully.");
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save table");
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedStr = form.selectedTemplateId
    ? String(form.selectedTemplateId.id || form.selectedTemplateId._id || form.selectedTemplateId)
    : null;

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={editTable ? "Edit Table" : "Add Table"} size="sm">
      <div className="space-y-6">
        <div className="space-y-4">
          <div className="pb-2 border-b border-theme-faded">
            <h3 className="text-sm font-semibold text-theme">Table Details</h3>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-theme block">
                  Table Number <span className="text-red-500">*</span>
                </label>
                <span
                  className={`text-[11px] font-mono-tabular ${
                    tableIdError || form.tableId.length >= 40
                      ? "text-red-500 font-medium"
                      : form.tableId.length >= 34
                      ? "text-amber-600 font-medium"
                      : "text-muted"
                  }`}
                >
                  {form.tableId.length}/40
                </span>
              </div>
              <div
                className={`relative flex rounded-xl border bg-surface overflow-hidden focus-within:ring-2 transition-all ${
                  tableIdError
                    ? "border-red-400 focus-within:ring-red-200"
                    : "border-theme focus-within:ring-primary focus-within:border-transparent"
                }`}
              >
                <span className="inline-flex items-center px-3.5 bg-primary-light/30 border-r border-theme text-sm font-bold text-primary select-none">
                  Table
                </span>
                <input
                  type="text"
                  placeholder="e.g. 1, 2, 12..."
                  value={form.tableId}
                  onChange={(e) => {
                    let cleaned = e.target.value.replace(/^table\s*/i, "");
                    setTouched((prev) => ({ ...prev, tableId: true }));
                    if (cleaned.length > 40) {
                      cleaned = cleaned.slice(0, 40);
                      setTableLimitMsg("Maximum 40 characters reached.");
                    } else if (cleaned.length === 40) {
                      setTableLimitMsg("Maximum 40 characters reached.");
                    } else {
                      setTableLimitMsg("");
                    }
                    setForm({ ...form, tableId: cleaned });
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, tableId: true }))}
                  className="flex-1 px-3.5 py-2.5 bg-transparent text-sm text-theme outline-none font-medium placeholder:text-secondary/50"
                />
              </div>
              {tableIdError && <p className="text-xs text-red-500 mt-1">{tableIdError}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-theme block">Capacity (Seats)</label>
                <input
                  type="number"
                  min="1"
                  max="200"
                  value={form.capacity}
                  onChange={(e) => {
                    setTouched((prev) => ({ ...prev, capacity: true }));
                    setForm({ ...form, capacity: e.target.value });
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, capacity: true }))}
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-surface text-sm text-theme outline-none focus:ring-2 ${
                    capacityError
                      ? "border-red-400 focus:ring-red-200"
                      : "border-theme focus:ring-primary"
                  }`}
                />
                {capacityError && <p className="text-xs text-red-500 mt-1">{capacityError}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-theme block">Floor / Section</label>
                  <Link
                    to="/settings"
                    target="_blank"
                    className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5"
                    title="Add or configure floor categories in Settings"
                  >
                    <span>+ Add in Settings</span>
                    <ArrowUpRight size={11} />
                  </Link>
                </div>
                <select
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-surface text-sm text-theme outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                >
                  {availableSections.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-secondary">
                  Choose the dining zone or floor area for this table.
                </p>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-theme block mb-2">Status</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    checked={form.status === "active"}
                    onChange={() => setForm({ ...form, status: "active" })}
                    className="w-4 h-4"
                    style={{ accentColor: "var(--color-primary)" }}
                  />
                  <span className="text-sm text-theme">Active</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    checked={form.status === "inactive"}
                    onChange={() => setForm({ ...form, status: "inactive" })}
                    className="w-4 h-4"
                    style={{ accentColor: "var(--color-primary)" }}
                  />
                  <span className="text-sm text-theme">Inactive</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-theme space-y-3">
          <div className="pb-2 border-b border-theme-faded">
            <h3 className="text-sm font-semibold text-theme">QR Assignment</h3>
            <p className="text-xs text-secondary mt-0.5">
              {editTable ? "Select a QR template for this table." : "Generate and assign a QR code now (optional)."}
            </p>
          </div>

          <div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
              {/* None / No QR option */}
              <button
                type="button"
                onClick={() => setForm({ ...form, selectedTemplateId: null })}
                className={`relative border rounded-lg p-2 text-center transition-colors cursor-pointer ${
                  form.selectedTemplateId === null
                    ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]/20"
                    : "border-theme hover:border-[var(--color-primary)]/50"
                }`}
              >
                {form.selectedTemplateId === null && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center text-[10px] font-bold z-10 pointer-events-none">
                    <Check size={10} strokeWidth={3} />
                  </span>
                )}
                <div className="w-full aspect-square bg-surface-raised border border-theme border-dashed rounded mb-1 flex items-center justify-center text-[11px] text-secondary font-medium">
                  {editTable ? (currentQR ? "Remove QR" : "None") : "Skip"}
                </div>
                <p className="text-[11px] font-medium text-theme leading-tight">None</p>
              </button>

              {/* Plain QR option */}
              <button
                type="button"
                onClick={() => setForm({ ...form, selectedTemplateId: "plain" })}
                className={`relative border rounded-lg p-2 text-center transition-colors cursor-pointer ${
                  form.selectedTemplateId === "plain"
                    ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]/20"
                    : "border-theme hover:border-[var(--color-primary)]/50"
                }`}
              >
                {form.selectedTemplateId === "plain" && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center text-[10px] font-bold z-10 pointer-events-none">
                    <Check size={10} strokeWidth={3} />
                  </span>
                )}
                <div className="w-full aspect-square bg-surface-raised rounded mb-1 flex items-center justify-center">
                  <QrCode size={24} className="text-secondary" />
                </div>
                <p className="text-[11px] font-medium text-theme leading-tight">Plain QR</p>
              </button>

              {/* API Templates */}
              {activeTemplates.map((tpl) => {
                const tplIdStr = String(tpl.id || tpl._id);
                const isSelected = selectedStr === tplIdStr;
                return (
                  <button
                    key={tpl.id || tpl._id}
                    type="button"
                    onClick={() => setForm({ ...form, selectedTemplateId: tpl.id || tpl._id })}
                    className={`relative border rounded-lg p-2 text-center transition-colors cursor-pointer ${
                      isSelected
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]/20"
                        : "border-theme hover:border-[var(--color-primary)]/50"
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center text-[10px] font-bold z-10 pointer-events-none">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                    <img
                      src={getImageUrl(tpl.imagePath)}
                      alt={tpl.name}
                      className="w-full aspect-square object-cover rounded mb-1 bg-white"
                    />
                    <p className="text-[11px] font-medium text-theme leading-tight truncate" title={tpl.name}>
                      {tpl.name}
                    </p>
                  </button>
                );
              })}
            </div>

            {editTable && (
              <div className="mt-3 pt-3 border-t border-theme-faded text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-secondary">Assigned QR:</span>
                  <span className="font-semibold text-theme">
                    {currentTemplate
                      ? currentTemplate.name
                      : (!currentQR || !currentQR.templateId || currentQR.type === "standard"
                        ? (currentQR ? "Plain QR" : "None")
                        : currentQR.name || "Assigned")}
                  </span>
                </div>
                {form.selectedTemplateId !== initialTemplateId && (
                  <div className="flex items-center justify-between text-[var(--color-primary)]">
                    <span className="font-medium">Change to:</span>
                    <span className="font-semibold">
                      {form.selectedTemplateId === null
                        ? "Remove QR (None)"
                        : form.selectedTemplateId === "plain"
                        ? "Plain QR"
                        : (qrTemplates.find((t) => String(t.id || t._id) === String(form.selectedTemplateId))?.name || "Selected Template")}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-theme">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={handleSubmit} loading={isSubmitting}>
            {editTable ? "Save Changes" : "Add Table"}
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
