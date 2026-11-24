/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: public/js/utils/export-csv.js
 * Purpose: Client-Side CSV Generator & File Downloader
 * ==============================================================================
 */

/**
 * Converts an array of objects into a formatted CSV string and triggers browser download
 * @param {Array<object>} dataRows - The data array
 * @param {Array<{key: string, label: string, formatter?: Function}>} columns - Column mapping
 * @param {string} filename - Output filename (e.g. "customers-export.csv")
 */
export function exportToCSV(dataRows, columns, filename = "export.csv") {
  if (!Array.isArray(dataRows) || dataRows.length === 0) {
    throw new Error("No data available to export.");
  }

  // 1. Build Header Row
  const headers = columns.map((col) => escapeCSVCell(col.label));
  const csvLines = [headers.join(",")];

  // 2. Build Data Rows
  dataRows.forEach((row) => {
    const rowValues = columns.map((col) => {
      let val = getNestedValue(row, col.key);
      if (typeof col.formatter === "function") {
        val = col.formatter(val, row);
      }
      return escapeCSVCell(val);
    });
    csvLines.push(rowValues.join(","));
  });

  // 3. Assemble CSV Content
  const csvString = csvLines.join("\r\n");
  const blob = new Blob(["\uFEFF" + csvString], { type: "text/csv;charset=utf-8;" });

  // 4. Trigger Download
  const link = document.createElement("a");
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

/**
 * Escapes characters for CSV RFC 4180 compatibility
 */
function escapeCSVCell(cellValue) {
  if (cellValue === null || cellValue === undefined) {
    return '""';
  }
  const stringVal = String(cellValue);
  // If the cell contains quotes, commas, or newlines, enclose in double quotes and escape internal quotes
  if (stringVal.includes('"') || stringVal.includes(",") || stringVal.includes("\n") || stringVal.includes("\r")) {
    return `"${stringVal.replace(/"/g, '""')}"`;
  }
  return `"${stringVal}"`;
}

/**
 * Safely access nested property (e.g. "address.city")
 */
function getNestedValue(obj, path) {
  if (!obj || !path) return "";
  return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : ""), obj);
}
