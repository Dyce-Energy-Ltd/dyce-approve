/* Pure helpers for the Meter Reads tab of the DNA Hub: reading an uploaded sheet into the rows the
   page sends to mr_check and mr_send. Loaded inline in the page (window.MeterReadsLib) and by the
   Node tests (tests/meter_reads_lib.test.js). No DOM access here; SheetJS is passed in. */
(function (root) {
  "use strict";
  // The headings each column may have, compared trimmed, with runs of spaces as one, case ignored, in
  // priority order: a field takes the column under the first of its headings the sheet has, wherever
  // that column stands, so a billing "Address" never beats a "Supply Address" and a "Meter" serial
  // column never beats an "MPAN".
  const HEADINGS = {
    mpxn: ["mpxn", "mpan", "mprn", "meter number", "meter"],
    supply_address: ["supply address", "site address", "address"],
    email: ["email address", "email", "e-mail"],
  };
  // How a missing column is named to the person.
  const MISSING_NAME = { mpxn: "mpxn", supply_address: "supply address", email: "email address" };
  const FIELDS = Object.keys(HEADINGS);

  // A non-breaking space (pasted from a web page or an email) counts as an ordinary space.
  const plain = (s) => String(s).replace(/ /g, " ").trim();
  const heading = (h) => plain(h == null ? "" : h).replace(/\s+/g, " ").toLowerCase();

  // {mpxn, supply_address, email}: each column's index in the header row, under the field's
  // highest-priority heading the row has. Or {missing: [names], ambiguous: [headings]} when a field
  // has no column, or two columns share the heading it would be taken from: that heading, as the
  // first of the two is typed, is named for the person to keep one.
  function findColumns(headerRow) {
    const raw = (headerRow || []).map((h) => plain(h == null ? "" : h));
    const names = raw.map(heading);
    const at = {}, missing = [], ambiguous = [];
    for (const f of FIELDS) {
      const alias = HEADINGS[f].find((a) => names.includes(a));
      if (alias === undefined) { missing.push(MISSING_NAME[f]); continue; }
      const i = names.indexOf(alias);
      if (names.indexOf(alias, i + 1) >= 0) ambiguous.push(raw[i]); else at[f] = i;
    }
    return missing.length || ambiguous.length ? { missing, ambiguous } : at;
  }

  // A cell as text. A number is read from its value, not the text Excel shows (a 13-digit MPAN in a
  // General cell shows as 1.01235E+12): a whole number becomes its full digit string.
  function cellText(cell) {
    if (!cell || cell.v == null || cell.t === "e") return "";
    const v = cell.v;
    // Past 2^53 a number's digits are already lost: it keeps its exponent form (1.23456789012345e+20),
    // which the server refuses as not a meter number, rather than becoming digits nobody typed.
    if (typeof v === "number") {
      if (Number.isSafeInteger(v)) return BigInt(v).toString();
      return Number.isInteger(v) ? v.toExponential() : String(v);
    }
    if (v instanceof Date) return plain(cell.w != null ? cell.w : v.toISOString().slice(0, 10));
    return plain(v);
  }
  // An address typed over several lines in one cell becomes one line, its parts joined with ", ".
  const oneLine = (s) => s.split(/\r\n|\r|\n/).map((p) => p.trim()).filter(Boolean).join(", ");

  // {rows: [{row, mpxn, supply_address, email}], missing: [names], ambiguous: [headings]}. The header is the first row with
  // anything in it; row is the row number in the sheet as Excel shows it. A row with none of the
  // three filled is dropped; anything else is passed on for the database to accept or give a reason.
  function rowsFromSheet(sheet, XLSX) {
    const none = { rows: [], missing: FIELDS.map((f) => MISSING_NAME[f]), ambiguous: [] };
    if (!sheet || !sheet["!ref"]) return none;
    const range = XLSX.utils.decode_range(sheet["!ref"]);
    const at = (r, c) => cellText(sheet[XLSX.utils.encode_cell({ r, c })]);
    const line = (r) => { const out = []; for (let c = range.s.c; c <= range.e.c; c++) out.push(at(r, c)); return out; };
    let head = -1;
    for (let r = range.s.r; r <= range.e.r && head < 0; r++) if (line(r).some((t) => t !== "")) head = r;
    if (head < 0) return none;
    const cols = findColumns(line(head));
    if (cols.missing) return { rows: [], missing: cols.missing, ambiguous: cols.ambiguous };
    const rows = [];
    for (let r = head + 1; r <= range.e.r; r++) {
      const get = (f) => at(r, range.s.c + cols[f]);
      const row = { row: r + 1, mpxn: get("mpxn"), supply_address: oneLine(get("supply_address")), email: get("email") };
      if (row.mpxn || row.supply_address || row.email) rows.push(row);
    }
    return { rows, missing: [], ambiguous: [] };
  }

  // The first sheet of an uploaded .xlsx, .xls or .csv, or null when the workbook has none. A .csv is
  // read as text with every cell kept as typed: UTF-8 when its bytes are UTF-8, else Windows-1252 (as
  // Excel on Windows saves "CSV", where a ' or an e-acute is one byte); a workbook from its bytes.
  // Throws when SheetJS cannot read the file.
  function readFirstSheet(XLSX, bytes, fileName) {
    let wb;
    if (/\.csv$/i.test(String(fileName || ""))) {
      let text;
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
      catch { text = new TextDecoder("windows-1252").decode(bytes); }
      text = text.replace(/^﻿/, "");
      wb = XLSX.read(text, { type: "string", raw: true });
    } else {
      wb = XLSX.read(bytes, { type: "array" });
    }
    const name = wb && wb.SheetNames && wb.SheetNames[0];
    return name ? wb.Sheets[name] : null;
  }

  // The template offered on New send: one sheet, the header row only, each heading the first (most
  // specific) one the page matches for its field, so a filled-in template is always read as meant.
  const TEMPLATE_HEADINGS = ["MPXN", "Supply address", "Email address"];
  function templateWorkbook(XLSX) {
    const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADINGS]);
    ws["!cols"] = [{ wch: 24 }, { wch: 60 }, { wch: 36 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Meter reads");
    return XLSX.write(wb, { type: "array", bookType: "xlsx" });
  }

  const api = { findColumns, rowsFromSheet, readFirstSheet, TEMPLATE_HEADINGS, templateWorkbook };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MeterReadsLib = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
