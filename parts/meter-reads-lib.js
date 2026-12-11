/* Pure helpers for the Meter Reads tab of the DNA Hub: reading an uploaded sheet into the rows the
   page sends to mr_check and mr_send. Loaded inline in the page (window.MeterReadsLib) and by the
   Node tests (tests/meter_reads_lib.test.js). No DOM access here; SheetJS is passed in. */
(function (root) {
  "use strict";
  // The headings each column may have, compared trimmed, with runs of spaces as one, case ignored.
  const HEADINGS = {
    mpxn: ["mpxn", "mpan", "mprn", "meter", "meter number"],
    supply_address: ["supply address", "address", "site address"],
    email: ["email", "email address", "e-mail"],
  };
  // How a missing column is named to the person.
  const MISSING_NAME = { mpxn: "mpxn", supply_address: "supply address", email: "email address" };
  const FIELDS = Object.keys(HEADINGS);

  // A non-breaking space (pasted from a web page or an email) counts as an ordinary space.
  const plain = (s) => String(s).replace(/ /g, " ").trim();
  const heading = (h) => plain(h == null ? "" : h).replace(/\s+/g, " ").toLowerCase();

  // {mpxn, supply_address, email}: each column's index in the header row, the first match where two
  // would do; or {missing: [names]} when any is not there.
  function findColumns(headerRow) {
    const names = (headerRow || []).map(heading);
    const at = {}, missing = [];
    for (const f of FIELDS) {
      const i = names.findIndex((n) => HEADINGS[f].includes(n));
      if (i < 0) missing.push(MISSING_NAME[f]); else at[f] = i;
    }
    return missing.length ? { missing } : at;
  }

  // A cell as text. A number is read from its value, not the text Excel shows (a 13-digit MPAN in a
  // General cell shows as 1.01235E+12): a whole number becomes its full digit string.
  function cellText(cell) {
    if (!cell || cell.v == null || cell.t === "e") return "";
    const v = cell.v;
    if (typeof v === "number") return Number.isInteger(v) ? BigInt(v).toString() : String(v);
    if (v instanceof Date) return plain(cell.w != null ? cell.w : v.toISOString().slice(0, 10));
    return plain(v);
  }
  // An address typed over several lines in one cell becomes one line, its parts joined with ", ".
  const oneLine = (s) => s.split(/\r\n|\r|\n/).map((p) => p.trim()).filter(Boolean).join(", ");

  // {rows: [{row, mpxn, supply_address, email}], missing: [names]}. The header is the first row with
  // anything in it; row is the row number in the sheet as Excel shows it. A row with none of the
  // three filled is dropped; anything else is passed on for the database to accept or give a reason.
  function rowsFromSheet(sheet, XLSX) {
    const none = { rows: [], missing: FIELDS.map((f) => MISSING_NAME[f]) };
    if (!sheet || !sheet["!ref"]) return none;
    const range = XLSX.utils.decode_range(sheet["!ref"]);
    const at = (r, c) => cellText(sheet[XLSX.utils.encode_cell({ r, c })]);
    const line = (r) => { const out = []; for (let c = range.s.c; c <= range.e.c; c++) out.push(at(r, c)); return out; };
    let head = -1;
    for (let r = range.s.r; r <= range.e.r && head < 0; r++) if (line(r).some((t) => t !== "")) head = r;
    if (head < 0) return none;
    const cols = findColumns(line(head));
    if (cols.missing) return { rows: [], missing: cols.missing };
    const rows = [];
    for (let r = head + 1; r <= range.e.r; r++) {
      const get = (f) => at(r, range.s.c + cols[f]);
      const row = { row: r + 1, mpxn: get("mpxn"), supply_address: oneLine(get("supply_address")), email: get("email") };
      if (row.mpxn || row.supply_address || row.email) rows.push(row);
    }
    return { rows, missing: [] };
  }

  // The first sheet of an uploaded .xlsx, .xls or .csv, or null when the workbook has none. A .csv is
  // read as UTF-8 text with every cell kept as typed; a workbook from its bytes. Throws when SheetJS
  // cannot read the file.
  function readFirstSheet(XLSX, bytes, fileName) {
    let wb;
    if (/\.csv$/i.test(String(fileName || ""))) {
      const text = new TextDecoder("utf-8").decode(bytes).replace(/^﻿/, "");
      wb = XLSX.read(text, { type: "string", raw: true });
    } else {
      wb = XLSX.read(bytes, { type: "array" });
    }
    const name = wb && wb.SheetNames && wb.SheetNames[0];
    return name ? wb.Sheets[name] : null;
  }

  const api = { findColumns, rowsFromSheet, readFirstSheet };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MeterReadsLib = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
