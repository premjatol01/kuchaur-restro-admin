import { formatCurrency } from "../utils/orderUtils";
import { methodLabel, round2 } from "../utils/billing";

// The slip carries its own styles because it is also printed on its own, without the app's CSS.
const S = {
  slip: { width: "100%", maxWidth: 320, margin: "0 auto", padding: 12, background: "#fff", color: "#111", fontFamily: "Arial, Helvetica, sans-serif", fontSize: 12, lineHeight: 1.45, boxSizing: "border-box" },
  center: { textAlign: "center" },
  row: { display: "flex", justifyContent: "space-between", gap: 8 },
  rule: { borderTop: "1px dashed #555", margin: "8px 0" },
  num: { textAlign: "right", whiteSpace: "nowrap", padding: "2px 0 2px 6px", verticalAlign: "top" },
  small: { fontSize: 11, color: "#333" },
};

const Row = ({ label, value, bold }) => (
  <div style={{ ...S.row, ...(bold ? { fontWeight: 700, fontSize: 15 } : null) }}>
    <span>{label}</span>
    <span style={{ whiteSpace: "nowrap" }}>{value}</span>
  </div>
);

const when = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });

export default function BillSlip({ bill, slipRef }) {
  const { seller = {}, customer = {} } = bill;
  const half = bill.rate ? ` ${round2(bill.rate / 2)}%` : "";
  const refunded = round2(bill.refunds.reduce((sum, r) => sum + r.amount, 0));

  return (
    <div ref={slipRef} style={S.slip}>
      <div style={S.center}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{seller.name}</div>
        {seller.address && <div style={S.small}>{seller.address}</div>}
        {seller.phone && <div style={S.small}>Phone: {seller.phone}</div>}
        {seller.gstin && <div style={S.small}>GSTIN: {seller.gstin}</div>}
        <div style={{ fontWeight: 700, marginTop: 6, textTransform: "uppercase" }}>{bill.title}</div>
        {bill.estimate && <div style={S.small}>Not a tax invoice</div>}
      </div>

      <div style={S.rule} />
      {bill.number && <Row label="Bill no." value={bill.number} />}
      <Row label="Date" value={when(bill.issuedAt)} />
      <Row label="Table" value={bill.tableName || "—"} />
      <Row label="Session" value={bill.sessionNumber} />
      {customer?.name && <Row label="Customer" value={customer.name} />}
      {customer?.mobile && <Row label="Mobile" value={customer.mobile} />}
      {bill.seller?.state && bill.type === "tax_invoice" && <Row label="Place of supply" value={bill.seller.state} />}

      <div style={S.rule} />
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #999" }}>
            <th style={{ textAlign: "left", padding: "2px 0" }}>Item</th>
            <th style={S.num}>Qty</th>
            <th style={S.num}>Rate</th>
            <th style={S.num}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {bill.lines.map((line, i) => (
            <tr key={i}>
              <td style={{ padding: "2px 0", verticalAlign: "top" }}>{line.name}</td>
              <td style={S.num}>{line.quantity}</td>
              <td style={S.num}>{formatCurrency(line.price)}</td>
              <td style={S.num}>{formatCurrency(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={S.rule} />
      <Row label="Subtotal" value={formatCurrency(bill.subtotal)} />
      {bill.discount > 0 && (
        <Row label={bill.offerName ? `Offer: ${bill.offerName}` : "Discount"} value={`-${formatCurrency(bill.discount)}`} />
      )}
      {bill.gst > 0 && (
        <>
          {bill.taxableValue != null && <Row label="Taxable value" value={formatCurrency(bill.taxableValue)} />}
          <Row label={`CGST${half}`} value={formatCurrency(bill.cgst)} />
          <Row label={`SGST${half}`} value={formatCurrency(bill.sgst)} />
        </>
      )}
      {Boolean(bill.roundOff) && <Row label="Round off" value={formatCurrency(bill.roundOff)} />}
      <div style={S.rule} />
      <Row label="Total" value={formatCurrency(bill.total)} bold />
      {bill.gst > 0 && bill.chargeType === "inclusive" && <div style={S.small}>Prices include GST.</div>}

      {bill.payments.length > 0 && (
        <>
          <div style={S.rule} />
          {bill.payments.map((p, i) => (
            <Row key={i} label={`Paid by ${methodLabel(p.method)}${p.ref ? ` (${p.ref})` : ""}`} value={formatCurrency(p.amount)} />
          ))}
          {bill.refunds.map((r, i) => (
            <div key={i}>
              <Row label={`Refund by ${methodLabel(r.method)}`} value={`-${formatCurrency(r.amount)}`} />
              {r.creditNote && <div style={S.small}>Credit note {r.creditNote}, {when(r.at)}</div>}
            </div>
          ))}
          {refunded > 0 && <Row label="Net paid" value={formatCurrency(bill.total - refunded)} />}
        </>
      )}

      <div style={S.rule} />
      <div style={{ ...S.center, ...S.small }}>
        {bill.sac && <div>SAC {bill.sac}: restaurant service</div>}
        {bill.note && <div>{bill.note}</div>}
        {bill.cashier && <div>Billed by {bill.cashier}</div>}
        <div style={{ marginTop: 4 }}>{bill.estimate ? "Please pay at the counter." : "Thank you. Please visit again."}</div>
      </div>
    </div>
  );
}
