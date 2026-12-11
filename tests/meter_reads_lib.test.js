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
  assert.deepEqual(L.findColumns(["MPAN", "Address", "Notes"]), { missing: ["email address"] });
  assert.deepEqual(L.findColumns(["Notes"]), { missing: ["mpxn", "supply address", "email address"] });
  assert.deepEqual(L.findColumns([]), { missing: ["mpxn", "supply address", "email address"] });
});

test("a sheet missing an email column gives missing: ['email address'] and no rows", () => {
  const r = L.rowsFromSheet(sheet([["MPAN", "Site Address"], ["9900000000001", "1 Demo Street"]]), XLSX);
  assert.deepEqual(r, { rows: [], missing: ["email address"] });
});

test("an empty sheet names every column as missing", () => {
  assert.deepEqual(L.rowsFromSheet(sheet([]), XLSX), { rows: [], missing: ["mpxn", "supply address", "email address"] });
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
  assert.deepEqual(r, { missing: [], rows: [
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

test("readFirstSheet gives null for a workbook with no sheet", () => {
  assert.equal(L.readFirstSheet({ read: () => ({ SheetNames: [], Sheets: {} }) }, new Uint8Array(0), "x.xlsx"), null);
});
