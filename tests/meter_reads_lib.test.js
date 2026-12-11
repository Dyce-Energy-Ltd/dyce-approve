// The Meter Reads tab's file reading (parts/meter-reads-lib.js): the header row, the columns, and
// each row's MPXN, supply address and email as the page sends them to mr_check. Every value here is
// invented: example.com addresses, made-up meter numbers and "Demo" addresses.
const test = require("node:test");
const assert = require("node:assert/strict");
const XLSX = require("../vendor/xlsx.full.min.js");
const L = require("../parts/meter-reads-lib.js");

const sheet = (aoa) => XLSX.utils.aoa_to_sheet(aoa);

test("findColumns matches the headers trimmed and in any case, and ignores extra columns", () => {
  assert.deepEqual(L.findColumns([" MPAN ", "Site Address", "Email Address", "Notes"]), { mpxn: 0, supply_address: 1, email: 2 });
  assert.deepEqual(L.findColumns(["Notes", "E-mail", "mprn", "ADDRESS"]), { mpxn: 2, supply_address: 3, email: 1 });
  assert.deepEqual(L.findColumns(["Meter Number", "Supply  Address", "email"]), { mpxn: 0, supply_address: 1, email: 2 });
  assert.deepEqual(L.findColumns(["meter", " Address ", " Email Address "]), { mpxn: 0, supply_address: 1, email: 2 });
});

test("findColumns names each missing column", () => {
  assert.deepEqual(L.findColumns(["MPAN", "Address", "Notes"]), { missing: ["email address"], ambiguous: [] });
  assert.deepEqual(L.findColumns(["Notes"]), { missing: ["mpxn", "supply address", "email address"], ambiguous: [] });
  assert.deepEqual(L.findColumns([]), { missing: ["mpxn", "supply address", "email address"], ambiguous: [] });
});

test("findColumns takes each field's highest-priority heading, wherever it stands", () => {
  // A billing Address before the Supply Address: the supply address is taken.
  assert.deepEqual(L.findColumns(["Address", "Supply Address", "Email", "MPAN"]), { mpxn: 3, supply_address: 1, email: 2 });
  // A Meter serial column before the MPAN: the MPAN is taken.
  assert.deepEqual(L.findColumns(["Meter", "MPAN", "Email", "Address"]), { mpxn: 1, supply_address: 3, email: 2 });
  // Site Address over Address; Email Address over Email; Meter Number over Meter.
  assert.deepEqual(L.findColumns(["Address", "Site Address", "Email", "Email Address", "Meter", "Meter Number"]),
    { mpxn: 5, supply_address: 1, email: 3 });
});

test("findColumns names a heading two columns share, for the field it would be taken for", () => {
  assert.deepEqual(L.findColumns(["MPAN", "Address", "Email", " email "]), { missing: [], ambiguous: ["Email"] });
  // Two of a lower alias do not matter when a higher one is there once.
  assert.deepEqual(L.findColumns(["Meter", "MPAN", "meter", "Address", "Email"]), { mpxn: 1, supply_address: 3, email: 4 });
  assert.deepEqual(L.findColumns(["MPAN", "Supply Address", "supply address", "Email"]), { missing: [], ambiguous: ["Supply Address"] });
});

test("a sheet with two columns under one heading gives no rows and names the heading", () => {
  const r = L.rowsFromSheet(sheet([["MPAN", "Address", "Email", "Email"], ["9900000000001", "1 Demo Street", "a@example.com", "b@example.com"]]), XLSX);
  assert.deepEqual(r, { rows: [], missing: [], ambiguous: ["Email"] });
});

test("a sheet missing an email column gives missing: ['email address'] and no rows", () => {
  const r = L.rowsFromSheet(sheet([["MPAN", "Site Address"], ["9900000000001", "1 Demo Street"]]), XLSX);
  assert.deepEqual(r, { rows: [], missing: ["email address"], ambiguous: [] });
});

test("an empty sheet names every column as missing", () => {
  assert.deepEqual(L.rowsFromSheet(sheet([]), XLSX), { rows: [], missing: ["mpxn", "supply address", "email address"], ambiguous: [] });
});

test("a number cell comes back as its full digit string, never its exponent or its shown text", () => {
  const ws = sheet([["MPAN", "Address", "Email"],
    [1012345678901, "1 Demo Street", "a@example.com"],
    [1.012345678901e12, "2 Demo Street", "b@example.com"],
    [9912345678901, "3 Demo Street", "c@example.com"]]);
  // As Excel shows a long number in a General or Scientific cell: the shown text is rounded.
  for (const ref of ["A2", "A3", "A4"]) { ws[ref].z = "0.00E+00"; ws[ref].w = "1.01E+12"; }
  const r = L.rowsFromSheet(ws, XLSX);
  assert.deepEqual(r.missing, []);
  assert.deepEqual(r.rows.map((x) => x.mpxn), ["1012345678901", "1012345678901", "9912345678901"]);
  assert.ok(r.rows.every((x) => !/[eE.]/.test(x.mpxn)));
});

test("a number past 2^53 is not turned into made-up digits: it keeps its exponent form", () => {
  const ws = sheet([["MPAN", "Address", "Email"], [1.23456789012345e20, "1 Demo Street", "a@example.com"]]);
  const r = L.rowsFromSheet(ws, XLSX);
  assert.equal(r.rows[0].mpxn, "1.23456789012345e+20");
  assert.ok(!/^\d+$/.test(r.rows[0].mpxn), "not a digit string the server would accept");
});

test("a multi-line address is joined with a comma and a space", () => {
  const r = L.rowsFromSheet(sheet([["MPAN", "Address", "Email"], ["9900000000001", "1 Test St\nTestville", "a@example.com"],
    ["9900000000002", " 2 Demo Road \r\n\r\n Demo Town \n", "b@example.com"]]), XLSX);
  assert.deepEqual(r.rows.map((x) => x.supply_address), ["1 Test St, Testville", "2 Demo Road, Demo Town"]);
});

test("blank rows are dropped and each row keeps the sheet's row number", () => {
  const r = L.rowsFromSheet(sheet([
    [], // row 1 blank: the header is the first row with anything in it
    ["Notes", " Email Address ", "mprn", "Supply Address"], // row 2
    ["x", "a@example.com", "9900000001", "1 Demo Street"], // row 3
    ["", "", "", ""], // row 4 blank
    ["only a note", null, null, null], // row 5: nothing the email needs
    [null, "b@example.com ", null, "2 Demo Street"], // row 6: no MPXN, kept for the server to say so
  ]), XLSX);
  assert.deepEqual(r, { missing: [], ambiguous: [], rows: [
    { row: 3, mpxn: "9900000001", supply_address: "1 Demo Street", email: "a@example.com" },
    { row: 6, mpxn: "", supply_address: "2 Demo Street", email: "b@example.com" },
  ] });
});

test("non-breaking spaces become spaces before trimming, and two addresses in a cell are passed on as typed", () => {
  const r = L.rowsFromSheet(sheet([["MPAN", "Address", "Email"],
    [" 99 0000 0000 01 ", "1 Demo Street", "a@example.com; b@example.com"],
    ["9900000000002", "2 Demo Street", " Jo@Example.com  "]]), XLSX);
  assert.deepEqual(r.rows.map((x) => [x.mpxn, x.supply_address, x.email]), [
    ["99 0000 0000 01", "1 Demo Street", "a@example.com; b@example.com"],
    ["9900000000002", "2 Demo Street", "Jo@Example.com"],
  ]);
});

test("readFirstSheet reads an .xlsx workbook's first sheet, numbers as numbers", () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet([["MPAN", "Address", "Email"], [1012345678901, "1 Demo Street", "a@example.com"]]), "Upload");
  XLSX.utils.book_append_sheet(wb, sheet([["Other"]]), "Second");
  const bytes = new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
  const r = L.rowsFromSheet(L.readFirstSheet(XLSX, bytes, "upload.XLSX"), XLSX);
  assert.deepEqual(r.rows, [{ row: 2, mpxn: "1012345678901", supply_address: "1 Demo Street", email: "a@example.com" }]);
});

test("readFirstSheet reads a .csv as UTF-8 text, every cell kept as typed", () => {
  const text = "﻿MPAN,Supply address,Email\r\n0099000000001,\"1 Café Street\nDemo Town\",a@example.com\r\n";
  const r = L.rowsFromSheet(L.readFirstSheet(XLSX, new TextEncoder().encode(text), "upload.csv"), XLSX);
  assert.deepEqual(r.rows, [{ row: 2, mpxn: "0099000000001", supply_address: "1 Café Street, Demo Town", email: "a@example.com" }]);
});

test("readFirstSheet reads a Windows-1252 .csv when it is not UTF-8", () => {
  // As Excel saves "CSV" on Windows: \x92 is a right single quote, \xe9 is e-acute, in cp1252.
  const text = "MPAN,Supply address,Email\r\n9900000000001,St Mary\x92s Road,a@example.com\r\n9900000000002,1 Caf\xe9 Street,b@example.com\r\n";
  const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
  const r = L.rowsFromSheet(L.readFirstSheet(XLSX, bytes, "upload.csv"), XLSX);
  assert.deepEqual(r.rows.map((x) => x.supply_address), ["St Mary\u2019s Road", "1 Caf\u00e9 Street"]);
});

test("readFirstSheet gives null for a workbook with no sheet", () => {
  assert.equal(L.readFirstSheet({ read: () => ({ SheetNames: [], Sheets: {} }) }, new Uint8Array(0), "x.xlsx"), null);
});

test("templateWorkbook is one sheet with the three headings, read back by the page's own matching", () => {
  assert.deepEqual(L.TEMPLATE_HEADINGS, ["MPXN", "Supply address", "Email address"]);
  const bytes = L.templateWorkbook(XLSX);
  const s = L.readFirstSheet(XLSX, bytes, "Meter read template.xlsx");
  assert.deepEqual(XLSX.utils.sheet_to_json(s, { header: 1 }), [["MPXN", "Supply address", "Email address"]]);
  const r = L.rowsFromSheet(s, XLSX);
  assert.deepEqual(r.missing, []);
  assert.deepEqual(r.rows, []);
  const styled = XLSX.read(bytes, { type: "array", cellStyles: true });
  assert.deepEqual(styled.SheetNames, ["Meter reads"]);
  assert.equal(styled.Sheets["Meter reads"]["!cols"].length, 3);
});
