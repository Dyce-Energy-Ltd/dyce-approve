// A check of Meter Reads (New send and Recent sends) in the preview hub (preview/hub.html, with
// tools/preview-stub.js). It is not part of any page the hub serves.
//
// Two ways to run it:
//   python build.py --preview, then node tools/meter-reads-preview-check.js [preview/hub.html]
//     builds a check page from the preview, opens it in a headless Chromium (DV_BROWSER names
//     another) once for each run below, prints every failed check and exits 1 if any failed.
//   tests/test_build.py does the same, as it does for the other preview checks.
// The sheets are made here with the page's own SheetJS (PR_XLSX) and handed to the file picker; every
// customer in them is invented (example.com addresses, MPXNs starting 99, Demo addresses).
//
// ?as=admin: the tab and its two menu items; a sheet missing its email column is stopped with a message
// naming it and nothing is checked, and so is a sheet with two columns headed Email; a sheet over 500 rows shows the database's sentence; a sheet with no
// usable row shows the reasons and no Send; then a sheet with the headers in another order and spaced, an
// extra column, a 13-digit MPAN typed as a number (shown as 9.91E+12), a two-address cell, a trailing space,
// a blank row and the same customer in two cases: one mr_check with the full digits and the sheet's row
// numbers, the emails (one for both cases), the rows left out with their reasons, the testing banner and
// the first email in a sandboxed frame; Send asks once, is off from the press, a refusal lets it be
// pressed again with the same client_ref, and after the send it stays off. Recent sends lists the new
// send with its counts, Delivered among them; a row opens mr_batch (Sent Delivered, Sent Bounced) and
// View opens mr_view in a sandboxed frame; sign-out leaves no customer value in the page.
// ?as=admin&mrredirect=off: no banner. ?as=mrsend: the one tab; then a send that fails and one that
// goes while the person is on Recent sends and back on New send: New send shows the outcome when the
// answer comes (Send on again after the failure, the sent line after the send) with the picker on.
// ?as=viewer: no Meter Reads tab and no mr_ call.
if (typeof window === "undefined") {
  // ---------- node: build the check page and run it in a headless Chromium.
  const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), url = require("url");
  const root = path.resolve(__dirname, "..");
  const preview = path.resolve(process.argv[2] || path.join(root, "preview", "hub.html"));
  if (!fs.existsSync(preview)) { console.error("No " + preview + ": run python build.py --preview first."); process.exit(2); }
  const browsers = [process.env.DV_BROWSER || "",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  const browser = browsers.find((b) => b && fs.existsSync(b));
  if (!browser) { console.error("No Chromium browser found (set DV_BROWSER to one)."); process.exit(2); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mr-check-"));
  let page = fs.readFileSync(preview, "utf8");
  const signedIn = "<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
    + " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'meter_reads', item: 'new'}));</script>";
  const i = page.indexOf("<script");
  page = page.slice(0, i) + signedIn + page.slice(i);
  const j = page.lastIndexOf("</body>");
  const check = fs.readFileSync(__filename, "utf8").split("</").join("<\\/");
  page = page.slice(0, j) + "<script>" + check + "</script>" + page.slice(j);
  const file = path.join(tmp, "check.html");
  fs.writeFileSync(file, page, "utf8");
  const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&");
  let failed = 0, ran = 0;
  for (const query of ["as=admin", "as=admin&mrredirect=off", "as=mrsend", "as=viewer"]) {
    const r = cp.spawnSync(browser, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
      "--user-data-dir=" + path.join(tmp, "profile-" + query.replace(/\W/g, "-")),
      "--virtual-time-budget=120000", "--dump-dom", url.pathToFileURL(file).href + "?" + query],
    { encoding: "utf8", timeout: 240000, maxBuffer: 64 * 1024 * 1024 });
    // The pattern is built from parts, so this file's own text in the dumped page does not match it.
    const found = [...String(r.stdout || "").matchAll(new RegExp("<pre id=\"res" + "ult\">([^<]*)<" + "/pre>", "g"))];
    if (!found.length) { console.log(query + ": the check wrote no result. " + String(r.stderr || "").slice(-500)); failed++; continue; }
    const result = JSON.parse(unescape(found[found.length - 1][1]));
    const bad = result.results.filter((c) => !c.ok);
    ran += result.results.length;
    if (!result.results.length) { console.log(query + ": no checks ran"); failed++; }
    for (const c of bad) console.log(query + ": FAILED " + c.name + (c.detail ? " | " + c.detail : ""));
    console.log(query + ": " + (result.results.length - bad.length) + " of " + result.results.length + " passed");
    failed += bad.length;
  }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* left in the temp folder */ }
  console.log(failed ? failed + " failed" : "all " + ran + " passed");
  process.exit(failed ? 1 : 0);
} else (() => {
  // ---------- the browser: the check itself.
  const qs = new URLSearchParams(location.search);
  const as = qs.get("as") || "admin", redirectOff = qs.get("mrredirect") === "off";
  const REDIRECT = "redirect.example@dyce-energy.co.uk";
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail: ok ? "" : String(detail ?? "") });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(f, tries) {
    for (let i = 0; i < (tries || 100); i++) { let v = null; try { v = f(); } catch { v = null; } if (v) return v; await sleep(50); }
    return null;
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const txt = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
  const calls = (action) => window.__stub.calls.filter((c) => c.action === action);
  // A table row as read: each cell's text, a space between cells and between list items.
  const rowText = (tr) => [...tr.children].map(cellText).join(" ");
  const cellText = (td) => (td.querySelector("li") ? $$("li", td).map(txt).join(" ") : txt(td));
  const menu = (id) => $(`#sidemenu button[data-item="${id}"]`);
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function done() { const pre = document.createElement("pre"); pre.id = "result"; pre.textContent = JSON.stringify({ as: location.search, results }); document.body.append(pre); }

  // A workbook made with the page's SheetJS, handed to the file picker as a person choosing it would.
  // numberFormat: cells to give a scientific format, as Excel shows a long number typed in a General cell.
  function pick(aoa, name, numberFormat) {
    const X = PR_XLSX, ws = X.utils.aoa_to_sheet(aoa);
    for (const ref of numberFormat || []) ws[ref].z = "0.00E+00";
    const wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, ws, "Upload");
    const bytes = new Uint8Array(X.write(wb, { type: "array", bookType: name.endsWith(".xls") ? "biff8" : "xlsx" }));
    const input = $("#mrFile"), dt = new DataTransfer();
    dt.items.add(new File([bytes], name));
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  const refusal = () => (!$("#mr > .msg").hidden && $("#mr > .msg").classList.contains("refused") ? txt($("#mr > .msg")) : "");

  // The sheet the main run sends: headers spaced and in another order, an extra column, and the review's cases.
  const SHEET = [
    ["Notes", " Email Address ", "Site Address", " MPAN "], // row 1
    ["", "Jo@Example.com", "1 Demo Street\nDemo Town", 9912345678901], // row 2: a number, shown as 9.91E+12
    ["second meter", "jo@example.com", "2 Demo Street", "9900000000002"], // row 3: same customer, other case
    [null, null, null, null], // row 4 blank: dropped
    ["", "a@example.com; b@example.com", "3 Demo Street", "9900000000003"], // row 5: two addresses
    ["", "b@example.com ", "4 Demo Street", "9900000000004"], // row 6: trailing space
    ["", "c@example.com", "", "9900000000005"], // row 7: no supply address
  ];

  async function newSend() {
    const tab = await until(() => $('#tabs button[data-tool="meter_reads"]'));
    check("the Meter Reads tab shows", tab && txt(tab) === "Meter Reads", tab ? txt(tab) : "none");
    check("its menu holds New send and Recent sends", txt(menu("new")) === "New send" && txt(menu("recent")) === "Recent sends");
    await until(() => $("#mrFile"));
    check("New send offers a sheet picker for .xlsx, .xls and .csv", $("#mrFile") && $("#mrFile").accept === ".xlsx,.xls,.csv");

    // Download template: an .xlsx built in the page, saved under its own name; nothing is asked of the server.
    {
      const clicked = [], real = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { clicked.push({ download: this.download, href: this.href }); };
      try { $("#mrTemplate") && $("#mrTemplate").click(); } finally { HTMLAnchorElement.prototype.click = real; }
      check("New send offers Download template, which saves Meter read template.xlsx",
        $("#mrTemplate") && txt($("#mrTemplate")) === "Download template" && clicked.length === 1
          && clicked[0].download === "Meter read template.xlsx" && clicked[0].href.startsWith("blob:"),
        JSON.stringify(clicked));
    }

    // A missing column stops the upload, names the column and checks nothing.
    pick([["MPAN", "Address", "Notes"], ["9900000000001", "1 Demo Street", ""]], "no-email.xlsx");
    await until(() => refusal());
    check("a sheet with no email column is stopped with a message naming it", refusal() === "The header row needs a column headed email address. Nothing was checked.", refusal());
    check("and nothing is checked", calls("mr_check").length === 0, calls("mr_check").length);

    // Two columns under the heading the email would be taken from: stopped the same way.
    pick([["MPAN", "Address", "Email", " email "], ["9900000000001", "1 Demo Street", "a@example.com", "b@example.com"]], "two-emails.xlsx");
    await until(() => /^Two columns/.test(refusal()));
    check("a sheet with two columns headed Email is stopped with a message naming the heading",
      refusal() === "Two columns are headed Email: keep one and load the file again. Nothing was checked.", refusal());
    check("and nothing is checked for it either", calls("mr_check").length === 0, calls("mr_check").length);

    // Over 500 rows: the database's sentence, as it says it.
    const many = [["MPXN", "Address", "Email"]];
    for (let k = 0; k < 501; k++) many.push(["99" + String(k).padStart(11, "0"), "Demo Street", "x@example.com"]);
    pick(many, "many.xlsx");
    await until(() => refusal());
    check("over 500 rows shows the database's sentence", refusal() === "Up to 500 rows can be sent at once.", refusal());

    // No usable row: the reasons and no Send.
    pick([["MPXN", "Address", "Email"], ["", "1 Demo Street", "a@example.com"], ["9900000000001", "2 Demo Street", "not an address"]], "none.xls");
    await until(() => $("#mrSkippedHead"));
    check("no usable row: none to send", txt($("#mrEmailsHead")) === "0 emails to send", txt($("#mrEmailsHead")));
    check("no usable row: the reasons", $$("#mr .mr-skipped tbody tr").map(rowText).join(" | ") === "2 No MPXN | 3 More than one email address", $$("#mr .mr-skipped tbody tr").map(rowText).join(" | "));
    check("no usable row: no Send and no preview", !$("#mrSend") && !$("#mr iframe"));

    // The main sheet, after a race: an earlier file's check is still on its way when the person goes to
    // Recent sends and back and loads the main sheet, and the earlier answer lands last. Only the newest
    // load's answer may be drawn or kept, so what Send posts is always what is on screen.
    const before = calls("mr_check").length;
    window.__stub.delay.mr_check = 1500;
    pick([["MPXN", "Address", "Email"], ["9900000000099", "9 Demo Street", "race@example.com"]], "earlier.xlsx");
    await until(() => calls("mr_check").length === before + 1);
    menu("recent").click();
    await until(() => $("#mr .mr-recent"));
    menu("new").click();
    await until(() => $("#mrFile") && !$("#mrFile").disabled);
    window.__stub.delay.mr_check = 120;
    window.__stub.delay.mr_send = 800;
    pick(SHEET, "demo upload.xlsx", ["D2"]);
    await until(() => $("#mrSend"));
    await until(() => calls("mr_check").length === before + 2 && performance.now() - calls("mr_check")[before].at > 2200, 200);
    check("the race: the earlier file's late answer is neither drawn nor kept", txt($("#mrEmailsHead")) === "2 emails to send"
      && !/race@example\.com|9900000000099/.test(txt($("#mr"))) && /demo upload\.xlsx/.test(txt($("#mr .mr-loaded"))), txt($("#mr .mr-loaded")) + " | " + txt($("#mrEmailsHead")));
    const mc = calls("mr_check");
    check("two more mr_check calls, the earlier file's first", mc.length === before + 2 && mc[before].args.rows[0].email === "race@example.com", mc.length - before);
    const sent = mc[mc.length - 1].args.rows;
    check("the rows sent: full digits from the number cell, row numbers from the sheet, the blank row dropped",
      JSON.stringify(sent) === JSON.stringify([
        { row: 2, mpxn: "9912345678901", supply_address: "1 Demo Street, Demo Town", email: "Jo@Example.com" },
        { row: 3, mpxn: "9900000000002", supply_address: "2 Demo Street", email: "jo@example.com" },
        { row: 5, mpxn: "9900000000003", supply_address: "3 Demo Street", email: "a@example.com; b@example.com" },
        { row: 6, mpxn: "9900000000004", supply_address: "4 Demo Street", email: "b@example.com" },
        { row: 7, mpxn: "9900000000005", supply_address: "", email: "c@example.com" }]), JSON.stringify(sent));
    check("the count of emails", txt($("#mrEmailsHead")) === "2 emails to send", txt($("#mrEmailsHead")));
    const er = $$("#mr .mr-emails tbody tr").map((tr) => [...tr.children].map(cellText));
    check("one email for Jo in either case, listing both meters", er[0] && er[0][0] === "jo@example.com"
      && er[0][1] === "9912345678901 1 Demo Street, Demo Town 9900000000002 2 Demo Street" && er[0][2] === "Meter Read Required - 2 meters", JSON.stringify(er[0]));
    check("the trimmed address is accepted, with its one meter in the subject", er[1] && er[1][0] === "b@example.com" && er[1][2] === "Meter Read Required - 9900000000004", JSON.stringify(er[1]));
    check("the rows left out, with the row and the reason", txt($("#mrSkippedHead")) === "2 rows left out"
      && $$("#mr .mr-skipped tbody tr").map(rowText).join(" | ") === "5 More than one email address | 7 No supply address", $$("#mr .mr-skipped tbody tr").map(rowText).join(" | "));
    if (redirectOff) check("redirect lifted: no testing banner", !$("#mrBanner"));
    else check("the testing banner names the redirect", txt($("#mrBanner")) === `Testing: every email goes to ${REDIRECT} only.`, txt($("#mrBanner")));
    const fr = $("#mr iframe");
    check("the first email in a sandboxed frame", fr && fr.getAttribute("sandbox") === "" && /Demo email/.test(fr.srcdoc) && /9912345678901/.test(fr.srcdoc), fr ? fr.outerHTML.slice(0, 200) : "none");
    check("its logo is the page's, not the cid", fr && !fr.srcdoc.includes("cid:dyce-logo") && fr.srcdoc.includes("data:image/png;base64,"));

    // Send: asks once; a refusal leaves it to press again with the same reference.
    const send = $("#mrSend");
    check("the button says how many", txt(send) === "Send 2 emails", txt(send));
    send.click();
    check("Send asks first", !$("#mrConfirm").hidden && txt($("#mrConfirmText")).startsWith("Send 2 emails now?") && calls("mr_send").length === 0, txt($("#mrConfirmText")));
    window.__stub.mrFailNext = true;
    $("#mrYes").click();
    check("Send is off from the press", send.disabled && $("#mrConfirm").hidden);
    send.click();
    check("a second press while sending asks nothing", $("#mrConfirm").hidden);
    await until(() => !send.disabled);
    check("a failure says so and lets Send be pressed again", /^Demo failure: the server did not answer\. Pressing Send again cannot send the same emails twice\.$/.test(txt($("#mrProgress"))), txt($("#mrProgress")));
    send.click(); $("#mrYes").click();
    check("off again from the second press", send.disabled);
    await until(() => /^Queued/.test(txt($("#mrProgress"))));
    const ms = calls("mr_send");
    check("two mr_send calls, the same client_ref, a uuid", ms.length === 2 && UUID.test(ms[0].args.client_ref) && ms[0].args.client_ref === ms[1].args.client_ref, JSON.stringify(ms.map((c) => c.args.client_ref)));
    check("the rows sent are the rows checked", ms.length && JSON.stringify(ms[1].args.rows) === JSON.stringify(sent));
    check("queued, and the testing line while testing", txt($("#mrProgress")) === "Queued 2 emails. Recent sends shows how each one goes." + (redirectOff ? "" : ` While testing, every one goes to ${REDIRECT} only.`), txt($("#mrProgress")));
    send.click();
    check("Send stays off after the send", send.disabled && $("#mrConfirm").hidden && calls("mr_send").length === 2);
    // Back to New send: the same check from memory, still sent.
    menu("recent").click();
    await until(() => $("#mr .mr-recent"));
    return ms[1].answer.result;
  }

  async function recentSends(sentAnswer) {
    const rc = calls("mr_recent");
    check("Recent sends: read again after the send", rc.length === 2, rc.length);
    const rows = $$("#mr .mr-recent tbody tr");
    check("the new send first, then the earlier one", rows.length === 2, rows.length);
    const first = rows[0] ? [...rows[0].children].map(txt) : [];
    check("the counts' headings, Delivered among them", $$("#mr .mr-recent thead th").map(txt).slice(2).join(",") === "Emails,Meters,Rows left out,Sent,Delivered,Queued,Failed,Bounced",
      $$("#mr .mr-recent thead th").map(txt).join(","));
    check("its date as DD/MM/YYYY HH:MM, who sent it and its counts", /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(first[0]) && first[1] === "Admin Example"
      && first.slice(2).join(",") === "2,3,2,0,0,2,0,0", JSON.stringify(first));
    const earlier = rows[1] ? [...rows[1].children].map(txt) : [];
    check("the earlier send's counts: two sent, one of them delivered, one failed, one bounced", earlier.slice(2).join(",") === "3,4,1,2,1,0,1,1", JSON.stringify(earlier));
    check("the earlier send, in London time", rows[1] && txt(rows[1].children[0]) === "10/12/2026 09:15", rows[1] ? txt(rows[1].children[0]) : "none");
    rows[1].children[3].click();
    await until(() => $("#mr .mr-batch tbody tr"));
    check("a row opens mr_batch", calls("mr_batch").length === 1 && String(calls("mr_batch")[0].args.batch_id) === String(rc[1].answer.result[1].batch_id), JSON.stringify(calls("mr_batch").map((c) => c.args)));
    const br = $$("#mr .mr-batch tbody tr").map((tr) => [...tr.children].map(txt));
    check("each email: to, meters, subject, status and when", br.length === 3 && br[1][3].startsWith("Failed") && /Demo error/.test(br[1][3]) && br[2][3] === "Sent Bounced" && br[1][4] === "–", JSON.stringify(br));
    check("a delivered email says so, in words", br[0] && br[0][3] === "Sent Delivered", JSON.stringify(br[0]));
    check("where it went, while testing", redirectOff ? !$("#mr .mr-went") : $$("#mr .mr-went").length === 3 && txt($("#mr .mr-went")) === `went to ${REDIRECT}`, txt($("#mr .mr-went")));
    $$("#mr .mr-batch button[data-message]")[0].click();
    await until(() => $("#mrView iframe"));
    const fr = $("#mrView iframe");
    check("View opens mr_view in a sandboxed frame", calls("mr_view").length === 1 && fr.getAttribute("sandbox") === "" && /9900000000101/.test(fr.srcdoc), calls("mr_view").length);
    // The new send opens too.
    $$("#mr .mr-recent tbody tr")[0].querySelector("button.mr-link").click();
    await until(() => calls("mr_batch").length === 2 && $("#mr .mr-batch tbody tr"));
    check("the new send's emails are queued", String(calls("mr_batch")[1].args.batch_id) === String(sentAnswer.batch_id)
      && $$("#mr .mr-batch tbody tr").map((tr) => txt(tr.children[3])).join() === "Queued,Queued", $$("#mr .mr-batch tbody tr").map((tr) => txt(tr.children[3])).join());
    // Back to New send: drawn from memory, Send still off.
    menu("new").click();
    await until(() => $("#mrSend"));
    check("New send again shows the sent file from memory", calls("mr_check").length === 4 && $("#mrSend").disabled && /^Queued 2 emails/.test(txt($("#mrProgress"))), calls("mr_check").length);
    // Sign-out leaves nothing.
    $("#signOutBtn").click();
    await until(() => !$("#mr"));
    check("sign-out leaves no customer value in the page", !$("#mr") && !/example\.com|Demo Street|99000000/.test(txt($("#main"))));
  }

  async function oneTab() {
    await until(() => $("#mrFile"));
    check("Send alone: the one tab", $$("#tabs button[data-tool]").map((b) => b.dataset.tool).join() === "meter_reads", $$("#tabs button[data-tool]").map((b) => b.dataset.tool).join());

    // Away and back while mr_send is on its way: New send is drawn again when the answer comes.
    const away = async () => {
      menu("recent").click();
      await until(() => $("#mr .mr-recent"));
      menu("new").click();
      await until(() => $("#mrSend"));
    };
    window.__stub.delay.mr_send = 1500;
    pick([["MPXN", "Address", "Email"], ["9900000000201", "1 Demo Road", "mia.customer@example.com"]], "away.xlsx");
    await until(() => $("#mrSend"));
    window.__stub.mrFailNext = true;
    $("#mrSend").click(); $("#mrYes").click();
    await away();
    check("back on New send while sending: Send and the picker are off", $("#mrSend").disabled && $("#mrFile").disabled);
    await until(() => !$("#mrSend").disabled, 200);
    check("after the failure, Send is on again and the picker too", !$("#mrSend").disabled && !$("#mrFile").disabled,
      `send ${$("#mrSend").disabled}, file ${$("#mrFile").disabled}`);
    $("#mrSend").click(); $("#mrYes").click();
    await away();
    await until(() => /^Queued/.test(txt($("#mrProgress"))), 200);
    check("after the send, New send shows the sent line with Send off and the picker on",
      /^Queued 1 email\./.test(txt($("#mrProgress"))) && $("#mrSend").disabled && !$("#mrFile").disabled,
      `${txt($("#mrProgress"))} | send ${$("#mrSend").disabled}, file ${$("#mrFile").disabled}`);
    check("one reference for both presses", calls("mr_send").length === 2 && calls("mr_send")[0].args.client_ref === calls("mr_send")[1].args.client_ref,
      calls("mr_send").length);
  }

  async function viewer() {
    await until(() => $("#tabs button[data-tool]"));
    await sleep(300);
    check("no tick: no Meter Reads tab", !$('#tabs button[data-tool="meter_reads"]'));
    check("no tick: no mr_ call", !window.__stub.calls.some((c) => /^mr_/.test(c.action || "")));
  }

  (async () => {
    try {
      if (as === "viewer") await viewer();
      else if (as === "mrsend") await oneTab();
      else await recentSends(await newSend());
    } catch (e) { check("the check ran to the end", false, e && e.stack ? e.stack : e); }
    done();
  })();
})();
