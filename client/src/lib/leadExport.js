import { jsPDF } from "jspdf";
import { STAGE_MAP, formatDateTime, requirementLabel } from "@/lib/crmConstants";
import { getLeadGradeSnapshot } from "@/lib/leadScoring";

// Everything the three exporters share: one column list, one value per cell.
const COLUMNS = [
  { label: "Contact", get: (l) => l.name },
  { label: "Company", get: (l) => l.company },
  { label: "Mobile", get: (l) => l.phone },
  { label: "Alt Mobile", get: (l) => l.alt_phone },
  { label: "Email", get: (l) => l.email },
  { label: "Stage", get: (l) => STAGE_MAP[l.stage]?.label || l.stage || "" },
  { label: "Deal Value", get: (l) => Number(l.value) || 0 },
  { label: "Assigned Rep", get: (l) => l.assigned_to },
  { label: "Lead Grade", get: (l) => getLeadGradeSnapshot(l).gradeInfo.label },
  { label: "Lead Score", get: (l) => getLeadGradeSnapshot(l).score },
  { label: "Next Follow-Up", get: (l) => formatDateTime(l.next_follow_up) },
  { label: "Last Contact", get: (l) => l.last_contact_date },
  { label: "Requirements", get: (l) => requirementLabel(l) },
  { label: "Remarks", get: (l) => l.remarks },
];

const NUMERIC = new Set(["Deal Value", "Lead Score"]);

const stamp = () => new Date().toISOString().slice(0, 10);

function download(content, type, extension) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `vais-leads-${stamp()}.${extension}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ----------------------------------- CSV ---------------------------------- */

const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export function exportLeadsCsv(leads) {
  const header = COLUMNS.map((c) => csvCell(c.label)).join(",");
  const rows = leads.map((lead) => COLUMNS.map((c) => csvCell(c.get(lead))).join(","));
  // The BOM keeps ₹ and non-English names readable when opened in Excel.
  download(`\ufeff${[header, ...rows].join("\r\n")}`, "text/csv;charset=utf-8;", "csv");
}

/* ---------------------------------- Excel --------------------------------- */

const xmlCell = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const excelCell = (column, lead) => {
  const value = column.get(lead);
  if (NUMERIC.has(column.label) && value !== "" && value !== null && !isNaN(Number(value))) {
    return `<Cell><Data ss:Type="Number">${Number(value)}</Data></Cell>`;
  }
  return `<Cell><Data ss:Type="String">${xmlCell(value)}</Data></Cell>`;
};

export function exportLeadsExcel(leads) {
  const widths = [140, 140, 100, 100, 160, 100, 90, 120, 80, 75, 110, 90, 200, 240];
  const columns = widths.map((w) => `<Column ss:Width="${w}"/>`).join("");
  const header = `<Row ss:Height="20">${COLUMNS.map(
    (c) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${xmlCell(c.label)}</Data></Cell>`
  ).join("")}</Row>`;
  const rows = leads
    .map((lead) => `<Row>${COLUMNS.map((c) => excelCell(c, lead)).join("")}</Row>`)
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Leads">
  <Table>
   ${columns}
   ${header}
   ${rows}
  </Table>
 </Worksheet>
</Workbook>`;

  download(xml, "application/vnd.ms-excel", "xls");
}

/* ----------------------------------- PDF ---------------------------------- */

const rupees = (value) => `Rs. ${(Number(value) || 0).toLocaleString("en-IN")}`;

export function exportLeadsPdf(leads) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const tableWidth = pageWidth - margin * 2;

  const columns = [
    { label: "Contact", width: 95, get: (l) => l.name },
    { label: "Company", width: 95, get: (l) => l.company },
    { label: "Mobile", width: 78, get: (l) => l.phone },
    { label: "Grade", width: 62, get: (l) => { const s = getLeadGradeSnapshot(l); return `${s.gradeInfo.label} (${s.score})`; } },
    { label: "Stage", width: 72, get: (l) => STAGE_MAP[l.stage]?.label || l.stage },
    { label: "Deal Value", width: 68, get: (l) => rupees(l.value) },
    { label: "Assigned Rep", width: 84, get: (l) => l.assigned_to },
    { label: "Next Follow-Up", width: 86, get: (l) => formatDateTime(l.next_follow_up) },
    { label: "Remarks", width: tableWidth - 640, get: (l) => l.remarks },
  ];

  // Trims a value until it fits its column, so no text bleeds into the next one.
  const fit = (text, width) => {
    let value = String(text ?? "").replace(/\s+/g, " ").trim();
    if (doc.getTextWidth(value) <= width - 10) return value;
    while (value.length > 1 && doc.getTextWidth(`${value}…`) > width - 10) value = value.slice(0, -1);
    return `${value}…`;
  };

  const rowHeight = 17;
  let y = margin;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text("Vais CRM — Leads", margin, y + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${leads.length} lead${leads.length === 1 ? "" : "s"} · exported ${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}`,
    margin,
    y + 28
  );
  y += 44;

  const drawHeader = () => {
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, y, tableWidth, 20, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    let x = margin + 5;
    columns.forEach((column) => {
      doc.text(fit(column.label.toUpperCase(), column.width), x, y + 13.5);
      x += column.width;
    });
    y += 20;
  };

  drawHeader();

  leads.forEach((lead, index) => {
    if (y + rowHeight > pageHeight - margin - 18) {
      doc.addPage();
      y = margin;
      drawHeader();
    }
    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, tableWidth, rowHeight, "F");
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    let x = margin + 5;
    columns.forEach((column) => {
      doc.text(fit(column.get(lead), column.width), x, y + 11.5);
      x += column.width;
    });
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + rowHeight, margin + tableWidth, y + rowHeight);
    y += rowHeight;
  });

  const pages = doc.internal.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 18, { align: "right" });
  }

  doc.save(`vais-leads-${stamp()}.pdf`);
}