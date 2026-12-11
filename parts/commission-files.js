/* The Commission Engine's downloads (piece 4, and the three invoice files of piece 5), as the page makes them from the commission-engine
   function's `file` op. Pure: no DOM, no fetch, no storage. Loaded inline in the hub (build.py's
   COMMISSION_FILES_JS include, as window.CeFiles) and by the Node tests (tests/commission_files.test.js).

   The answer is {name, type: "text/csv", base64} for the Finance file: the exact bytes the laptop
   writes (a UTF-8 byte order mark, CRLF rows), which are decoded here straight into a Uint8Array and
   never pass through a JavaScript string, so the BOM and every byte survive. For the commission
   workbook it is {name, sheet, header, rows}, each cell {t: "s", v: text}, {t: "n", v: decimal text},
   {t: "d", v: "YYYY-MM-DD"} or null (empty); the workbook is made here with the hub's vendored SheetJS
   (PR_XLSX, passed in as XLSX), as Pricing makes its Broker and UD Upload files:
     - a text cell is a string cell: text that starts with "=" stays text (no formula is ever written);
     - a number cell is the decimal text through Number(), as Pricing's num() does, written as a number
       cell (SheetJS puts String(value) in the cell, so 1000.000000 is 1000 and 0.0000000005 is 5e-10);
       a figure with more significant digits than a double holds is rounded to the nearest double;
     - a date cell is the Excel serial day with the number format yyyy-mm-dd (openpyxl's default for a
       date), so Excel shows it as a date;
     - null is no cell.
   Piece 5: the three invoice downloads (invoice-downloads.ts) are {name, type, base64} too, decoded straight into
   bytes as the Finance file is: the invoice's stored PDF (application/pdf), its stored backing workbook (the workbook
   type) and an email as .eml (message/rfc822). The name must match INVOICE_NAME (letters, digits, _ or -, then .pdf,
   .xlsx or .eml), with the extension of its kind, and the type must be its kind's. Piece 6: an ad-hoc document's
   stored PDF (adhoc_pdf, invoice-downloads.ts) is the same, named <reference>.pdf (AdHoc-<prefix>-<Mon><yy>[-n]) as
   application/pdf.
   Anything else in the answer is not saved: the page says the answer was unexpected. */
(function (root) {
  "use strict";
  // exports.ts WORKBOOK_TYPE and FINANCE_TYPE in the commission-engine function. The workbook's type is
  // not in the answer, so it is written here.
  const WORKBOOK_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const CSV_TYPE = "text/csv";
  const DATE_FORMAT = "yyyy-mm-dd";
  const DECIMAL = /^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/;
  const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
  const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
  // The file names the function gives (exports.ts commissionFilename, finalise.ts financeFilename):
  // letters, digits, underscores and one extension.
  const NAMES = { finance: /^[A-Za-z0-9_-]{1,200}\.csv$/, workbook: /^[A-Za-z0-9_-]{1,200}\.xlsx$/ };
  // The invoice downloads' names (invoice-files.ts pdfName and xlsxName, invoice-downloads.ts <invoice_ref>.eml;
  // invoice_ref_prefix is [A-Za-z0-9]{1,20}), and each kind's extension and type (invoicing-writes.ts PDF_TYPE,
  // exports.ts WORKBOOK_TYPE, invoice-downloads.ts EML_TYPE).
  const INVOICE_NAME = /^[A-Za-z0-9_-]{1,200}\.(pdf|xlsx|eml)$/;
  const INVOICE_KINDS = {
    invoice_pdf: { ext: "pdf", type: "application/pdf" },
    invoice_report: { ext: "xlsx", type: WORKBOOK_TYPE },
    invoice_eml: { ext: "eml", type: "message/rfc822" },
    adhoc_pdf: { ext: "pdf", type: "application/pdf" },
  };
  // A sheet name Excel takes: 1 to 31 characters, none of : \ / ? * [ ].
  const SHEET = /^[^:\\/?*[\]]{1,31}$/;
  const EXCEL_EPOCH = Date.UTC(1899, 11, 30);

  function bad(what) { return new Error("Unexpected file answer: " + what); }

  // The bytes of base64 text, each character's code taken as one byte.
  function bytesFromBase64(text) {
    if (typeof text !== "string" || !BASE64.test(text)) throw bad("base64");
    const bin = atob(text);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // 'YYYY-MM-DD' as Excel's serial day (the 1900 date system), or null when it is not a real day.
  function serialDay(v) {
    const m = DAY.exec(v);
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    const t = Date.UTC(y, mo - 1, d);
    const back = new Date(t);
    if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
    return (t - EXCEL_EPOCH) / 86400000;
  }

  // One cell of the answer as a SheetJS cell, or null for an empty one.
  function cellOf(c) {
    if (c === null) return null;
    if (!c || typeof c !== "object" || typeof c.v !== "string") throw bad("cell");
    if (c.t === "s") return { t: "s", v: c.v };
    if (c.t === "n") {
      const n = DECIMAL.test(c.v) ? Number(c.v) : NaN;
      if (!Number.isFinite(n)) throw bad("number " + c.v);
      return { t: "n", v: n };
    }
    if (c.t === "d") {
      const serial = serialDay(c.v);
      if (serial === null) throw bad("date " + c.v);
      return { t: "n", v: serial, z: DATE_FORMAT };
    }
    throw bad("cell type");
  }

  // The workbook's rows as SheetJS takes them: the header, then each row's cells.
  function workbookAoa(file) {
    if (!file || typeof file !== "object") throw bad("file");
    if (!Array.isArray(file.header) || !file.header.every((h) => typeof h === "string")) throw bad("header");
    if (!Array.isArray(file.rows) || !file.rows.every(Array.isArray)) throw bad("rows");
    return [file.header.map((h) => ({ t: "s", v: h })), ...file.rows.map((r) => r.map(cellOf))];
  }

  // The .xlsx bytes of the workbook answer: one sheet, named by the answer's sheet (the month).
  function workbookBytes(XLSX, file) {
    const aoa = workbookAoa(file);
    if (typeof file.sheet !== "string" || !SHEET.test(file.sheet)) throw bad("sheet");
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), file.sheet);
    return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx", compression: true }));
  }

  // What to save for the file op's answer of the given kind: {name, type, bytes}.
  function fileFor(XLSX, kind, file) {
    if (Object.prototype.hasOwnProperty.call(INVOICE_KINDS, kind)) {
      const want = INVOICE_KINDS[kind];
      if (!file || typeof file !== "object" || typeof file.name !== "string") throw bad("name");
      const m = INVOICE_NAME.exec(file.name);
      if (!m || m[1] !== want.ext) throw bad("name");
      if (file.type !== want.type) throw bad("type");
      return { name: file.name, type: want.type, bytes: bytesFromBase64(file.base64) };
    }
    if (!Object.prototype.hasOwnProperty.call(NAMES, kind)) throw bad("kind");
    if (!file || typeof file !== "object" || typeof file.name !== "string" || !NAMES[kind].test(file.name)) throw bad("name");
    if (kind === "finance") {
      if (file.type !== CSV_TYPE) throw bad("type");
      return { name: file.name, type: CSV_TYPE, bytes: bytesFromBase64(file.base64) };
    }
    return { name: file.name, type: WORKBOOK_TYPE, bytes: workbookBytes(XLSX, file) };
  }

  const api = { WORKBOOK_TYPE, CSV_TYPE, DATE_FORMAT, INVOICE_NAME, bytesFromBase64, serialDay, workbookAoa, workbookBytes, fileFor };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CeFiles = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
