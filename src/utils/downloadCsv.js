const cell = (value) => {
  let text = String(value ?? "");
  // A name that starts like a formula must stay text in Excel
  if (typeof value !== "number" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

/** Saves rows (arrays of values) as a CSV that Excel opens with ₹ and Hindi text intact. */
export function downloadCsv(filename, rows) {
  const csv = `\ufeff${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
