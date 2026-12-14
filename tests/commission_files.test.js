// The Commission Engine's downloads (parts/commission-files.js): the Finance file's bytes saved exactly as
// the function sent them, and the commission workbook built with the hub's vendored SheetJS from the
// function's typed rows, read back to the same cells. The rows are invented (tests/fixtures/ce-workbook.json,
// copied from dyce-spine's golden/approve-cases-3.json).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const F = require("../parts/commission-files.js");
const XLSX = require("../vendor/xlsx.full.min.js");

const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "ce-workbook.json"), "utf8")).file;
const SPINE_WORKBOOK_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Two decimal texts name the same number: the read-back double equals the text's own double.
const sameNumber = (text, v) => typeof v === "number" && v === Number(text);

test("the workbook type is the function's exports.ts WORKBOOK_TYPE", () => {
  assert.equal(F.WORKBOOK_TYPE, SPINE_WORKBOOK_TYPE);
  assert.equal(F.CSV_TYPE, "text/csv");
});

test("a workbook built from the golden rows reads back to the same cells", () => {
  const got = F.fileFor(XLSX, "workbook", FIXTURE);
  assert.equal(got.name, "Final_Commission_Jul26.xlsx");
  assert.equal(got.type, SPINE_WORKBOOK_TYPE);
  assert.ok(got.bytes instanceof Uint8Array && got.bytes.length > 0);
  const wb = XLSX.read(got.bytes, { type: "array" });
  assert.deepEqual(wb.SheetNames, ["Jul26"]);
  const ws = wb.Sheets.Jul26;
  const range = XLSX.utils.decode_range(ws["!ref"]);
  assert.equal(range.e.r, FIXTURE.rows.length, "the header and every row, nothing more");
  assert.equal(range.e.c, FIXTURE.header.length - 1);
  FIXTURE.header.forEach((h, c) => {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c })];
    assert.equal(cell.t, "s");
    assert.equal(cell.v, h);
  });
  let numbers = 0, dates = 0, texts = 0, empties = 0;
  FIXTURE.rows.forEach((row, i) => {
    assert.equal(row.length, FIXTURE.header.length);
    row.forEach((want, c) => {
      const at = XLSX.utils.encode_cell({ r: i + 1, c });
      const cell = ws[at];
      if (want === null) { empties++; assert.equal(cell, undefined, at + " is empty"); return; }
      assert.ok(cell, at + " is written");
      if (want.t === "s") { texts++; assert.equal(cell.t, "s", at); assert.equal(cell.v, want.v, at); return; }
      if (want.t === "n") { numbers++; assert.equal(cell.t, "n", at); assert.ok(sameNumber(want.v, cell.v), `${at}: ${want.v} read back as ${cell.v}`); return; }
      dates++;
      assert.equal(cell.t, "n", at);
      assert.equal(cell.w, want.v, at + " shows as YYYY-MM-DD");
      assert.equal(F.serialDay(want.v), cell.v, at);
    });
  });
  assert.ok(numbers > 20 && dates > 5 && texts > 20 && empties > 20, [numbers, dates, texts, empties].join(","));
  // With cellDates the date cells read back as the same days.
  const asDates = XLSX.read(got.bytes, { type: "array", cellDates: true }).Sheets.Jul26;
  assert.equal(asDates.F3.t, "d");
  assert.equal(new Date(asDates.F3.v).toISOString().slice(0, 10), "2025-04-01");
});

test("text that starts with = stays text, never a formula", () => {
  const wb = XLSX.read(F.workbookBytes(XLSX, FIXTURE), { type: "array", cellFormula: true });
  const row = FIXTURE.rows.length;
  const cell = wb.Sheets.Jul26[XLSX.utils.encode_cell({ r: row, c: 2 })];
  assert.equal(cell.t, "s");
  assert.equal(cell.v, "=1+1");
  assert.equal(cell.f, undefined);
});

test("a negative zero, a tiny figure and a long figure are numbers", () => {
  const file = { name: "Final_Commission_Jul26.xlsx", sheet: "Jul26", header: ["A", "B", "C", "D"],
    rows: [[{ t: "n", v: "-0.00" }, { t: "n", v: "0.0000000005" }, { t: "n", v: "12345678.123456789" }, { t: "n", v: "1000.000000" }]] };
  const ws = XLSX.read(F.workbookBytes(XLSX, file), { type: "array" }).Sheets.Jul26;
  assert.equal(ws.A2.v, 0);
  assert.equal(ws.B2.v, 5e-10);
  assert.equal(ws.C2.v, Number("12345678.123456789"));
  assert.equal(ws.D2.v, 1000);
});

test("a workbook answer that is not the function's shape is not saved", () => {
  const w = (over) => ({ ...FIXTURE, ...over });
  const refuses = (file) => assert.throws(() => F.fileFor(XLSX, "workbook", file), /Unexpected file answer/);
  refuses(null);
  refuses(w({ name: "../evil.xlsx" }));
  refuses(w({ name: "Final_Commission_Jul26.csv" }));
  refuses(w({ sheet: "a/b" }));
  refuses(w({ sheet: "" }));
  refuses(w({ header: "Contract ID" }));
  refuses(w({ rows: [[{ t: "n", v: "12,5" }]] }));
  refuses(w({ rows: [[{ t: "n", v: "Infinity" }]] }));
  refuses(w({ rows: [[{ t: "d", v: "2026-02-30" }]] }));
  refuses(w({ rows: [[{ t: "f", v: "=1+1" }]] }));
  refuses(w({ rows: [[{ t: "s", v: 5 }]] }));
  refuses(w({ rows: [["text"]] }));
  assert.throws(() => F.fileFor(XLSX, "other", FIXTURE), /Unexpected file answer/);
});

test("the Finance file's bytes are saved exactly as sent, the BOM kept", async () => {
  // Invented: a header and a row with a quoted comma, a non-ASCII name and a character above U+FFFF.
  const text = "﻿TPI Name,Business Name\r\n\"Example, Ltd\",Café 𝐀\r\n";
  const sent = new Uint8Array(Buffer.from(text, "utf8"));
  const answer = { name: "Commission_To_Pay_Finance_Jul26_approved_20260702.csv", type: "text/csv",
    base64: Buffer.from(sent).toString("base64") };
  const got = F.fileFor(XLSX, "finance", answer);
  assert.equal(got.name, answer.name);
  assert.equal(got.type, "text/csv");
  assert.ok(got.bytes instanceof Uint8Array);
  assert.deepEqual([...got.bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.deepEqual([...got.bytes], [...sent]);
  // A Blob made from them, as the page saves it, holds the same bytes.
  const blob = new Blob([got.bytes], { type: got.type });
  assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())], [...sent]);
  assert.equal(blob.type, "text/csv");
});

test("every byte value survives base64", () => {
  const all = new Uint8Array(256).map((_, i) => i);
  assert.deepEqual([...F.bytesFromBase64(Buffer.from(all).toString("base64"))], [...all]);
  assert.deepEqual([...F.bytesFromBase64("")], []);
});

test("a Finance file answer that is not the function's shape is not saved", () => {
  const ok = { name: "Commission_To_Pay_Finance_Jul26_approved_20260702.csv", type: "text/csv", base64: "77u/" };
  const refuses = (file) => assert.throws(() => F.fileFor(XLSX, "finance", file), /Unexpected file answer/);
  refuses({ ...ok, type: "text/html" });
  refuses({ ...ok, base64: "not base64!" });
  refuses({ ...ok, base64: 12 });
  refuses({ ...ok, name: "a.xlsx" });
  refuses({ ...ok, name: "" });
  assert.deepEqual([...F.fileFor(XLSX, "finance", ok).bytes], [0xef, 0xbb, 0xbf]);
});

// Piece 5: the three invoice downloads (the function's invoice-downloads.ts). Each answer is {name, type, base64}: the
// stored PDF (application/pdf), the stored backing workbook (exports.ts WORKBOOK_TYPE) and the email as .eml
// (message/rfc822), each saved as the bytes sent. The name must be letters, digits, _ or - and one of the three
// extensions, the one of its kind; anything else is not saved. The bytes here are invented.
const INVOICE_ANSWERS = {
  invoice_pdf: { name: "EXAMPLEMar26.pdf", type: "application/pdf", base64: Buffer.from("%PDF-1.7 invented\n").toString("base64") },
  invoice_report: { name: "EXAMPLEMar26.xlsx", type: SPINE_WORKBOOK_TYPE, base64: Buffer.from("PK invented").toString("base64") },
  invoice_eml: { name: "EXAMPLEMar26.eml", type: "message/rfc822", base64: Buffer.from("Subject: invented\r\n\r\nx\r\n").toString("base64") },  // Piece 6: an ad-hoc document's saved PDF (invoice-downloads.ts adhoc_pdf), named <reference>.pdf, its reference
  // AdHoc-<prefix>-<Mon><yy>[-n] (adhoc.ts adhocReference). Invented.
  adhoc_pdf: { name: "AdHoc-EXAMPLE-Nov26-2.pdf", type: "application/pdf", base64: Buffer.from("%PDF-1.7 invented ad-hoc\n").toString("base64") },
};

test("the download name pattern is the ruling's", () => {
  assert.equal(String(F.INVOICE_NAME), String(/^[A-Za-z0-9_-]{1,200}\.(pdf|xlsx|eml)$/));
});

test("each invoice download is saved as the bytes the function sent, under its own name and type", () => {
  for (const [kind, answer] of Object.entries(INVOICE_ANSWERS)) {
    const got = F.fileFor(XLSX, kind, answer);
    assert.equal(got.name, answer.name, kind);
    assert.equal(got.type, answer.type, kind);
    assert.ok(got.bytes instanceof Uint8Array, kind);
    assert.deepEqual([...got.bytes], [...Buffer.from(answer.base64, "base64")], kind);
  }
});

test("an invoice download whose name breaks the pattern is not saved", () => {
  const refuses = (kind, over) => assert.throws(() => F.fileFor(XLSX, kind, { ...INVOICE_ANSWERS[kind], ...over }), /Unexpected file answer/, kind + " " + JSON.stringify(over));
  for (const kind of Object.keys(INVOICE_ANSWERS)) {
    const ext = INVOICE_ANSWERS[kind].name.split(".")[1];
    refuses(kind, { name: "../EXAMPLEMar26." + ext });
    refuses(kind, { name: "EXAMPLE Mar26." + ext });
    refuses(kind, { name: "EXAMPLEMar26." + ext + ".exe" });
    refuses(kind, { name: "." + ext });
    refuses(kind, { name: "a".repeat(201) + "." + ext });
    refuses(kind, { name: "EXAMPLEMar26.csv" });
    refuses(kind, { name: "EXAMPLEMar26.html" });
    refuses(kind, { name: 12 });
    refuses(kind, { type: "text/html" });
    refuses(kind, { base64: "not base64!" });
    assert.equal(F.fileFor(XLSX, kind, { ...INVOICE_ANSWERS[kind], name: "a".repeat(200) + "." + ext }).name.length, 201 + ext.length);
  }
  // Each kind keeps its own extension: a PDF answer named .eml is not saved, and so on.
  refuses("invoice_pdf", { name: "EXAMPLEMar26.eml" });
  refuses("invoice_report", { name: "EXAMPLEMar26.pdf" });
  refuses("invoice_eml", { name: "EXAMPLEMar26.xlsx" });
  refuses("adhoc_pdf", { name: "AdHoc-EXAMPLE-Nov26.eml" });
  refuses("adhoc_pdf", { name: "AdHoc-EXAMPLE-Nov26.xlsx" });
  refuses("adhoc_pdf", { type: "message/rfc822" });
});
