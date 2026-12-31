import { useState } from "react";
import { Clock, CheckCircle, FileText, XCircle, History, Eye, MessageSquare, Plus, CornerDownRight } from "lucide-react";
import Button from "../../../components/ui/Button";
import InvoiceList from "./InvoiceList";

function formatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export default function PlanHistoryAndTickets({ invoices = [], history = [], tickets = [], onPayInvoice, onViewScreenshot, onRaiseTicket }) {
  const [activeTab, setActiveTab] = useState("invoices"); // "invoices" | "history" | "tickets"

  return (
    <div className="space-y-3.5">
      {/* Tabs Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab("invoices")}
            className={`inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "invoices"
                ? "bg-primary text-white border-primary"
                : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
            }`}
          >
            <FileText size={15} className="shrink-0" />
            <span>Invoices ({invoices.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "history"
                ? "bg-primary text-white border-primary"
                : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
            }`}
          >
            <History size={15} className="shrink-0" />
            <span>UPI payments ({history.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tickets")}
            className={`inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "tickets"
                ? "bg-primary text-white border-primary"
                : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
            }`}
          >
            <MessageSquare size={15} className="shrink-0" />
            <span>Tickets ({tickets.length})</span>
          </button>
        </div>

        {activeTab === "tickets" && (
          <Button size="sm" onClick={onRaiseTicket} className="w-full sm:w-auto shrink-0 whitespace-nowrap">
            <Plus size={14} className="shrink-0" />
            <span>Raise ticket</span>
          </Button>
        )}
      </div>

      {/* Content */}
      <div className="bg-surface rounded-2xl border border-theme overflow-hidden">

      {activeTab === "invoices" && <InvoiceList invoices={invoices} onPay={onPayInvoice} />}

      {/* Tab 1: Payment & Plan History */}
      {activeTab === "history" && (
        <div>
          {history.length === 0 ? (
            <div className="text-center py-12 px-4">
              <History size={30} className="mx-auto text-secondary opacity-50 mb-2" />
              <h4 className="text-sm font-medium text-theme">No UPI payments yet</h4>
              <p className="text-xs text-secondary mt-1">Payments you send as a screenshot show here.</p>
            </div>
          ) : (
            <>
              {/* Mobile History Rows */}
              <div className="md:hidden divide-y divide-theme-faded">
                {history.map((req) => {
                  const isPending = req.status === "pending";
                  const isConfirmed = req.status === "confirmed" || req.status === "approved";
                  return (
                    <div key={req._id || req.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-theme text-sm truncate">{req.planName}</p>
                          <p className="text-xs text-secondary">{req.durationDisplay || (req.durationDays ? `${req.durationDays} Days` : "—")}</p>
                        </div>
                        <span className="text-sm font-semibold font-mono-tabular text-theme shrink-0">
                          ₹{Number(req.amount || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                        <span className="text-secondary">{formatDate(req.requestedAt || req.createdAt)}</span>
                        {isPending ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#c27803]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#c27803]" /> Pending
                          </span>
                        ) : isConfirmed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16a34a]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" /> Confirmed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#dc2626]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" /> Rejected
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                        <span className="text-secondary font-mono truncate">{req.transactionRef || "No UTR ref"}</span>
                        {(req.screenshotUrl || req.screenshot?.url || req.screenshot?.dataUrl) && (
                          <Button size="sm" variant="secondary" onClick={() => onViewScreenshot(req)} className="shrink-0 whitespace-nowrap">
                            <Eye size={13} className="shrink-0" />
                            <span>Receipt</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm border-collapse text-left">
                  <thead className="bg-surface-raised border-b border-theme-faded text-[12px] font-medium text-secondary">
                    <tr>
                      <th className="text-left px-5 py-3 whitespace-nowrap">Date</th>
                      <th className="text-left px-4 py-3 whitespace-nowrap">Plan & Duration</th>
                      <th className="text-left px-4 py-3 whitespace-nowrap">Amount</th>
                      <th className="text-left px-4 py-3 whitespace-nowrap">UTR / Ref</th>
                      <th className="text-left px-4 py-3 whitespace-nowrap">Status</th>
                      <th className="text-left px-4 py-3 whitespace-nowrap">Admin Remarks</th>
                      <th className="text-right px-5 py-3 whitespace-nowrap">Screenshot</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-faded">
                    {history.map((req) => {
                      const isPending = req.status === "pending";
                      const isConfirmed = req.status === "confirmed" || req.status === "approved";
                      const isRejected = req.status === "rejected";

                      return (
                        <tr key={req._id || req.id} className="hover:bg-surface-raised/50 transition-colors">
                          <td className="px-5 py-3 text-xs text-theme whitespace-nowrap">{formatDate(req.requestedAt || req.createdAt)}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-medium text-theme text-xs">{req.planName}</p>
                            <p className="text-[11px] text-secondary">{req.durationDisplay || (req.durationDays ? `${req.durationDays} Days` : "—")}</p>
                          </td>
                          <td className="px-4 py-3 text-xs font-medium font-mono-tabular text-theme whitespace-nowrap">
                            ₹{Number(req.amount || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-xs text-secondary font-mono whitespace-nowrap">
                            {req.transactionRef || "—"}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {isPending && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c27803]">
                                <Clock size={12} /> Pending Verification
                              </span>
                            )}
                            {isConfirmed && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16a34a]">
                                <CheckCircle size={12} /> Confirmed & Active
                              </span>
                            )}
                            {isRejected && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#dc2626]">
                                <XCircle size={12} /> Rejected
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-secondary max-w-xs truncate">
                            {isPending ? "We are checking it" : req.reviewNote || ""}
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            {(req.screenshotUrl || req.screenshot?.url || req.screenshot?.dataUrl) ? (
                              <Button size="sm" variant="secondary" onClick={() => onViewScreenshot(req)}>
                                <Eye size={13} className="shrink-0" />
                                <span>View</span>
                              </Button>
                            ) : (
                              <span className="text-xs text-secondary">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 2: Support Tickets & Notes */}
      {activeTab === "tickets" && (
        <div>
          {tickets.length === 0 ? (
            <div className="text-center py-12 px-4">
              <MessageSquare size={30} className="mx-auto text-secondary opacity-50 mb-2" />
              <h4 className="text-sm font-medium text-theme">No tickets or notes yet</h4>
              <p className="text-xs text-secondary mt-1">
                Have a question or need an update on your payment? Click "Raise ticket".
              </p>
            </div>
          ) : (
            <div className="divide-y divide-theme-faded">
              {tickets.map((tkt) => {
                const isOpen = tkt.status === "open";
                const isInProgress = tkt.status === "in_progress";
                const isResolved = tkt.status === "resolved";

                return (
                  <div key={tkt._id || tkt.id} className="p-4 sm:p-6 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-surface-raised text-primary shrink-0">
                          {tkt.ticketNumber}
                        </span>
                        <h4 className="text-sm font-medium text-theme truncate">{tkt.subject}</h4>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-xs text-secondary">{formatDate(tkt.createdAt)}</span>
                        {isOpen && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md font-medium bg-blue-500/10 text-blue-700 dark:text-blue-400">
                            Open
                          </span>
                        )}
                        {isInProgress && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md font-medium bg-amber-500/10 text-[#c27803]">
                            In Progress
                          </span>
                        )}
                        {isResolved && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md font-medium bg-emerald-500/10 text-[#16a34a]">
                            Resolved
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-secondary leading-relaxed">
                      {tkt.message}
                    </p>

                    {/* Admin Reply */}
                    {tkt.adminReply && (
                      <div className="mt-2 border-l-2 border-[#16a34a] pl-3 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#16a34a]">
                          <CornerDownRight size={13} />
                          <span>KuchAur support ({formatDate(tkt.repliedAt)})</span>
                        </div>
                        <p className="text-xs text-theme leading-relaxed">{tkt.adminReply}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
