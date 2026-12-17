// A check of Billing Readiness (Flows received and Flows explained) in the preview hub
// (preview/hub.html, with tools/preview-stub.js). It is not part of any page the hub serves.
//
// Two ways to run it:
//   python build.py --preview, then node tools/jf-preview-check.js [preview/hub.html]
//     builds a check page from the preview, opens it in a headless Chromium (DV_BROWSER names
//     another) once for each run below, prints every failed check and exits 1 if any failed.
//   tests/test_build.py does the same, as it does for the other preview checks.
// The stub answers jf_meters with invented demo rows (MPXNs starting 99, businesses "Demo Site N")
// and jf_guide with a short placeholder explainer; nothing here is real.
//
// ?as=admin: the tab and its two menu items; one jf_meters call with no args; the five sub-tabs with
// their counts; the Billable pills; each table's columns, needed and expected flows and lights, the
// registration naming what came, and the MHHS column on the electricity tables only; the search, a
// Billable filter, a flow filter, the MHHS filter matching exactly, the sort and Clear sort and filters; a pill opening its
// sub-tab; Refresh; an answer that arrives after a move is not drawn; Flows explained read once,
// with its search, count, Open all and links that leave the address bar alone; a refusal after the
// tick is taken away empties the tab; sign-out leaves no demo row in the page.
// ?as=admin&jfguide=hostile: the explainer's script, event attributes, image, style element, iframe,
// outside and javascript: links and ids the hub uses are dropped. ?as=admin&jfempty=1: no rows.
// ?as=jfview&jfguide=none: the one tab; the explainer not loaded yet; an ended session shows the
// sign-in. ?as=viewer: no Billing Readiness tab and no jf_ call.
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
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "jf-check-"));
  let page = fs.readFileSync(preview, "utf8");
  const signedIn = "<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
    + " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'billing_readiness', item: 'received'}));</script>";
  const i = page.indexOf("<script");
  page = page.slice(0, i) + signedIn + page.slice(i);
  const j = page.lastIndexOf("</body>");
  const check = fs.readFileSync(__filename, "utf8").split("</").join("<\\/");
  page = page.slice(0, j) + "<script>" + check + "</script>" + page.slice(j);
  const file = path.join(tmp, "check.html");
  fs.writeFileSync(file, page, "utf8");
  const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&");
  let failed = 0, ran = 0;
  for (const query of ["as=admin", "as=admin&jfguide=hostile", "as=admin&jfempty=1", "as=jfview&jfguide=none", "as=viewer"]) {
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
  const as = qs.get("as") || "admin", guideMode = qs.get("jfguide") || "", empty = qs.get("jfempty") === "1";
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
  const type = (input, v) => { input.value = v; input.dispatchEvent(new Event("input", { bubbles: true })); };
  const choose = (sel, v) => { sel.value = v; sel.dispatchEvent(new Event("change", { bubbles: true })); };
  const menu = (id) => $(`#sidemenu button[data-item="${id}"]`);
  const subTab = (cat) => $(`#jf .jf-tab[data-cat="${cat}"]`);
  const bodyRows = () => $$("#jf .jf-table tbody tr");
  const heads = () => $$("#jf .jf-table thead tr:first-child th").map((th) => txt(th.querySelector(".jf-hcode")) + (th.querySelector(".jf-hneed") ? " " + txt(th.querySelector(".jf-hneed")) : ""));
  const countLine = () => txt($("#jf .jf-count-line"));
  // A pill as read: its name and its figure, with the gap the page draws between them.
  const pillText = (p) => (p ? txt(p.querySelector(".jf-pill-name")) + " " + txt(p.querySelector(".jf-pill-fig")) : "none");
  function done() { const pre = document.createElement("pre"); pre.id = "result"; pre.textContent = JSON.stringify({ as: location.search, results }); document.body.append(pre); }
  const has = (col, v) => (["mtd", "registration"].includes(col) ? !!v && v !== "Not received" : v === "Yes");
  const lightKind = (col, v) => (v === "N/A" ? "jf-na" : has(col, v) ? "jf-yes" : "jf-no");
  const CATS = ["Traditional", "Advanced", "Smart", "Gas", "Unknown"];
  const TAB_LABELS = { Traditional: "Non-half-hourly", Advanced: "Half-hourly", Smart: "Smart", Gas: "Gas", Unknown: "Type not known" };
  const BASE = ["MPXN", "Business name", "Meter number", "Contract start", "Contract end", "Billable"];
  const FLOW_HEADS = {
    Traditional: ["Registration needed", "D0150 needed", "D0260 expected", "D0149 expected", "D0311 expected", "D0086 expected", "D0010 expected", "D0019 expected", "IF-021 expected", "IF-040 expected"],
    Advanced: ["Registration needed", "D0268 needed", "D0260 expected", "D0311 expected", "D0086 expected", "D0010 expected", "D0019 expected", "IF-021 expected", "IF-040 expected"],
    Smart: ["Registration needed", "MTD to confirm", "D0260 expected", "D0311 expected", "D0086 expected", "D0010 expected", "D0019 expected", "IF-021 expected", "IF-040 expected", "IF-041 expected"],
    Gas: ["TMC with U06 needed", "ASN expected", "BRR expected"],
    Unknown: ["Registration needed", "D0260 expected", "D0311 expected", "D0086 expected", "D0010 expected", "D0019 expected", "IF-021 expected", "IF-040 expected", "IF-041 expected"],
  };
  const FLOW_COLS = {
    Traditional: ["registration", "f_d0150", "f_d0260", "f_d0149", "f_d0311", "f_d0086", "f_d0010", "f_d0019", "f_if_021", "f_if_040"],
    Advanced: ["registration", "f_d0268", "f_d0260", "f_d0311", "f_d0086", "f_d0010", "f_d0019", "f_if_021", "f_if_040"],
    Smart: ["registration", "mtd", "f_d0260", "f_d0311", "f_d0086", "f_d0010", "f_d0019", "f_if_021", "f_if_040", "f_if_041"],
    Gas: ["f_tmc_u06", "f_asn", "f_brr"],
    Unknown: ["registration", "f_d0260", "f_d0311", "f_d0086", "f_d0010", "f_d0019", "f_if_021", "f_if_040", "f_if_041"],
  };
  const ddmmyyyy = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || "")); return m ? `${m[3]}/${m[2]}/${m[1]}` : "–"; };

  async function received() {
    const tab = await until(() => $('#tabs button[data-tool="billing_readiness"]'));
    check("the Billing Readiness tab shows", tab && txt(tab) === "Billing Readiness", tab ? txt(tab) : "none");
    check("its menu holds Flows received and Flows explained", menu("received") && menu("explained") && txt(menu("received")) === "Flows received" && txt(menu("explained")) === "Flows explained");
    check("the heading is Billing Readiness", txt($("#jf h1")) === "Billing Readiness", txt($("#jf h1")));
    if (!(await until(() => (empty ? $("#jf .jf-count-line") : bodyRows().length)))) { check("the table is drawn", false, txt($("#main")).slice(0, 300)); return null; }
    const mc = calls("jf_meters");
    check("one jf_meters call, with no args", mc.length === 1 && JSON.stringify(mc[0].args) === "{}", JSON.stringify(mc.map((c) => c.args)));
    const rows = mc[0].answer.result.rows;
    check("the read line says Read at DD/MM/YYYY HH:MM", /^Read at \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(txt($("#jfRead"))), txt($("#jfRead")));
    const of = (cat) => rows.filter((r) => r.meter_category === cat);
    // The sub-tabs and their counts.
    check("five sub-tabs, labelled with their counts", CATS.every((c) => subTab(c) && txt(subTab(c)) === `${TAB_LABELS[c]} ${of(c).length}`),
      $$("#jf .jf-tab").map(txt).join(" | "));
    check("Non-half-hourly opens first", subTab("Traditional").getAttribute("aria-selected") === "true");
    // The Billable pills.
    const bill = (list) => list.filter((r) => r.billable === "Yes").length;
    check("All meters shows billable out of every meter", pillText($("#jf .jf-pill-all")) === `All meters ${bill(rows)}/${rows.length}`, pillText($("#jf .jf-pill-all")));
    check("a pill per type with its billable share and a pie", CATS.every((c) => {
      const p = $(`#jf button.jf-pill[data-cat="${c}"]`);
      return p && txt(p.querySelector(".jf-pill-fig")) === `${bill(of(c))}/${of(c).length}` && p.querySelector("svg.jf-pie");
    }), $$("#jf button.jf-pill").map(txt).join(" | "));
    return rows;
  }

  // One sub-tab: its columns, rows, lights and tiles against the answer.
  function table(cat, rows) {
    const list = rows.filter((r) => r.meter_category === cat);
    const mhhs = cat === "Gas" ? [] : ["MHHS"];
    check(`${cat}: the columns`, JSON.stringify(heads()) === JSON.stringify([...BASE, ...FLOW_HEADS[cat], ...mhhs]), heads().join(" | "));
    check(`${cat}: one row per meter`, bodyRows().length === list.length, bodyRows().length + " of " + list.length);
    const cols = ["billable", ...FLOW_COLS[cat]];
    const bad = [];
    for (const tr of bodyRows()) {
      const r = list.find((x) => x.mpxn === tr.dataset.mpxn);
      if (!r) { bad.push("no row " + tr.dataset.mpxn); continue; }
      const tds = [...tr.children];
      if (txt(tds[3]) !== ddmmyyyy(r.contract_start_date) || txt(tds[4]) !== ddmmyyyy(r.contract_end_date)) bad.push("dates " + r.mpxn);
      cols.forEach((c, k) => { const td = tds[5 + k]; if (!td.classList.contains(lightKind(c, r[c])) || txt(td) !== r[c]) bad.push(`${r.mpxn} ${c}=${r[c]} ${td.className}`); });
      if (mhhs.length && txt(tds[5 + cols.length]) !== r.mhhs_state) bad.push(`${r.mpxn} mhhs_state=${r.mhhs_state}`);
      if (tds.length !== 5 + cols.length + mhhs.length) bad.push(`${r.mpxn} ${tds.length} cells`);
      if (cat !== "Gas" && !tds[6].querySelector(".jf-lt")) bad.push(`${r.mpxn} registration not named`);
    }
    check(`${cat}: dates as DD/MM/YYYY, a light for each flow, the registration named, the MHHS state on electricity`, !bad.length, bad.slice(0, 5).join("; "));
    const tiles = $$("#jf .jf-tile");
    check(`${cat}: the Billable tile first, then a tile per flow`, tiles.length === 1 + FLOW_COLS[cat].length && txt(tiles[0].querySelector(".jf-tl")) === "Billable"
      && txt(tiles[0].querySelector(".jf-fig")) === `${list.filter((r) => r.billable === "Yes").length}/${list.length}`, tiles.map(txt).join(" | "));
    const needOk = FLOW_COLS[cat].every((c, k) => {
      const t = tiles[k + 1], need = FLOW_HEADS[cat][k].endsWith(" needed");
      const apply = list.filter((r) => r[c] !== "N/A");
      return t.classList.contains("need") === need && txt(t.querySelector(".jf-fig")) === `${apply.filter((r) => has(c, r[c])).length}/${apply.length}`;
    });
    check(`${cat}: each tile counts its flow received; needed flows have the magenta line`, needOk, tiles.map((t) => t.className + " " + txt(t)).join(" | "));
    check(`${cat}: every row is invented`, list.every((r) => /^99\d{8}(\d{3})?$/.test(r.mpxn) && /^Demo Site \d+$/.test(r.business_name)));
  }

  async function filtersAndSort(rows) {
    const list = rows.filter((r) => r.meter_category === "Traditional");
    check("the count line starts with every meter", countLine() === `Showing all ${list.length} meters.`, countLine());
    type($("#jfSearch"), "Demo Site 3");
    check("the search narrows to the matching meter", bodyRows().length === 1 && txt(bodyRows()[0].children[1]) === "Demo Site 3" && countLine() === `Showing 1 of ${list.length} meters.`, countLine());
    type($("#jfSearch"), "990000000000");
    check("the search matches the MPXN", bodyRows().length === list.length, bodyRows().length);
    type($("#jfSearch"), "");
    choose($('#jf select.jf-fsel[data-col="billable"]'), "No");
    check("the Billable filter keeps the meters that are not billable", bodyRows().length === list.filter((r) => r.billable === "No").length
      && bodyRows().every((tr) => tr.children[5].classList.contains("jf-no")), bodyRows().length);
    check("a meter that is not billable says what is missing", bodyRows().every((tr) => /Missing: /.test(tr.children[5].title)), bodyRows().map((tr) => tr.children[5].title).join(" | "));
    choose($('#jf select.jf-fsel[data-col="billable"]'), "");
    check("the Billable filter offers All, Yes and No", $$('#jf select.jf-fsel[data-col="billable"] option').map(txt).join() === "All,Yes,No");
    const flowSel = $('#jf select.jf-fsel[data-col="f_d0149"]');
    check("a flow filter lists the values present", flowSel && $$("option", flowSel).map(txt).join() === "All," + [...new Set(list.map((r) => r.f_d0149))].sort().join(), flowSel ? $$("option", flowSel).map(txt).join() : "none");
    choose(flowSel, "N/A");
    check("a not applicable flow shows a hollow grey light", bodyRows().length === list.filter((r) => r.f_d0149 === "N/A").length && bodyRows().every((tr) => tr.children[9].classList.contains("jf-na")), bodyRows().length);
    choose($('#jf select.jf-fsel[data-col="f_d0149"]'), "");
    const mSel = () => $('#jf select.jf-fsel[data-col="mhhs_state"]');
    check("the MHHS filter offers All and the three states", mSel() && $$("option", mSel()).map(txt).join() === "All,Migrated,Not migrated,Unknown", mSel() ? $$("option", mSel()).map(txt).join() : "none");
    for (const v of ["Migrated", "Not migrated"]) {
      choose(mSel(), v);
      const want = list.filter((r) => r.mhhs_state === v).length;
      check(`the MHHS filter ${v} matches exactly`, want > 0 && bodyRows().length === want && bodyRows().every((tr) => txt(tr.lastElementChild) === v), `${bodyRows().length} of ${want}`);
    }
    choose(mSel(), "");
    const date = $('#jf input.jf-ftext[data-col="contract_start_date"]');
    type(date, "/03/2026");
    check("a date filter matches the date as shown", bodyRows().length >= 1 && bodyRows().every((tr) => txt(tr.children[3]).endsWith("/03/2026")), bodyRows().map((tr) => txt(tr.children[3])).join());
    type($('#jf input.jf-ftext[data-col="contract_start_date"]'), "");
    const sortBtn = () => $('#jf .jf-sort[data-col="business_name"]');
    sortBtn().click();
    const names = () => bodyRows().map((tr) => txt(tr.children[1]));
    const asc = [...names()].sort((a, b) => a.localeCompare(b, "en-GB", { numeric: true }));
    check("a header sorts ascending, numbers in order", JSON.stringify(names()) === JSON.stringify(asc) && sortBtn().closest("th").getAttribute("aria-sort") === "ascending", names().join());
    sortBtn().click();
    check("again, descending", JSON.stringify(names()) === JSON.stringify([...asc].reverse()) && sortBtn().closest("th").getAttribute("aria-sort") === "descending", names().join());
    $('#jf .jf-sort[data-col="contract_end_date"]').click();
    const ends = bodyRows().map((tr) => txt(tr.children[4]));
    check("a blank sorts last", ends.indexOf("–") === -1 || ends.indexOf("–") === ends.length - 1, ends.join());
    choose($('#jf select.jf-fsel[data-col="billable"]'), "Yes");
    $('#jf [data-jf="clear"]').click();
    check("Clear sort and filters puts every meter back, unsorted", bodyRows().length === list.length && !$("#jf th[aria-sort]") && $('#jf select.jf-fsel[data-col="billable"]').value === "", countLine());
    check("the filters are kept per table", true);
    choose($('#jf select.jf-fsel[data-col="billable"]'), "Yes");
    subTab("Gas").click();
    check("another sub-tab has its own filters", $('#jf select.jf-fsel[data-col="billable"]').value === "");
    subTab("Traditional").click();
    check("coming back keeps this table's filter", $('#jf select.jf-fsel[data-col="billable"]').value === "Yes");
    $('#jf [data-jf="clear"]').click();
  }

  async function admin() {
    const rows = await received();
    if (!rows) return;
    if (empty) {
      check("no rows: the count line says so", countLine() === "No meters of this type.", countLine());
      check("no rows: every pill shows 0/0", $$("#jf button.jf-pill .jf-pill-fig").every((n) => txt(n) === "0/0") && pillText($("#jf .jf-pill-all")) === "All meters 0/0", $$("#jf .jf-pill").map(pillText).join(" | "));
      return;
    }
    table("Traditional", rows);
    check("a flow header names the flow in full", /D0217 .*IF-001/.test($('#jf th[data-col="registration"]').title) && $('#jf th[data-col="f_if_021"]').title === "Half-hourly usage (MHHS)" && $('#jf th[data-col="billable"]').title === "Billable: the meter has the flows needed to bill");
    check("a meter with two meter numbers shows one to a line", bodyRows().some((tr) => tr.children[2].querySelector("br")));
    await filtersAndSort(rows);
    $('#jf button.jf-pill[data-cat="Smart"]').click();
    check("a pill opens its sub-tab", subTab("Smart").getAttribute("aria-selected") === "true" && txt($("#jf .jf-panel h2")) === "Smart meters");
    table("Smart", rows);
    check("Smart: why these are classed as smart, above the table", /^Why these are classed as smart:/.test(txt($("#jf .jf-intro"))) && $("#jf .jf-intro b"));
    check("Smart: the meter technical details show what came", bodyRows().every((tr) => tr.children[7].querySelector(".jf-lt")));
    subTab("Advanced").click();
    table("Advanced", rows);
    check("Half-hourly: the D0268 puts a meter here and the MHHS column shows settlement", /their HH meter details \(D0268\) have arrived\. The MHHS column shows whether each one is settled half-hourly yet\./.test(txt($("#jf .jf-panel"))) && txt($("#jf .jf-panel h2")) === "Half-hourly meters", txt($("#jf .jf-panel h2")));
    subTab("Gas").click();
    table("Gas", rows);
    subTab("Unknown").click();
    table("Unknown", rows);
    // Arrow keys move between the sub-tabs.
    subTab("Unknown").dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    check("Home moves to the first sub-tab", subTab("Traditional").getAttribute("aria-selected") === "true" && document.activeElement === subTab("Traditional"));
    // Refresh reads again.
    $("#jfRefresh").click();
    await until(() => calls("jf_meters").length === 2 && !$("#jfRefresh").disabled);
    check("Refresh calls jf_meters again", calls("jf_meters").length === 2);
    // An answer that arrives after a move is not drawn.
    window.__stub.delay.jf_meters = 1500;
    $("#jfRefresh").click();
    menu("explained").click();
    await until(() => calls("jf_meters").length === 3);
    await sleep(1800);
    check("an answer after a move is not drawn", !$("#jf .jf-table") && $("#jf .jg"), txt($("#main")).slice(0, 200));
    window.__stub.delay.jf_meters = 0;
    await guide();
    menu("received").click();
    await until(() => bodyRows().length);
    check("Flows received again draws from memory, with no new call", calls("jf_meters").length === 3 && bodyRows().length > 0, calls("jf_meters").length);
    menu("explained").click();
    await until(() => $("#jf .jg"));
    check("Flows explained again draws from memory, with no new call", calls("jf_guide").length === 1, calls("jf_guide").length);
    // The tick taken away: Refresh is refused and the rows go.
    menu("received").click();
    await until(() => bodyRows().length);
    window.__stub.untick("jellyfish_meters.view");
    $("#jfRefresh").click();
    await until(() => $("#jf .msg.refused") && !$("#jf .msg").hidden);
    check("a refusal shows the database's sentence", txt($("#jf .msg")) === "You do not have access to this. Ask Phil Brook to add it in DNA Admin.", txt($("#jf .msg")));
    check("a refusal empties the tab", !$("#jf .jf-table") && !/Demo Site/.test(txt($("#main"))));
    // Sign-out leaves nothing.
    $("#signOutBtn").click();
    await until(() => !$("#jf"));
    // The page's own text, not this check's script.
    check("sign-out leaves no demo row in the page", !$("#jf") && !/Demo Site|Demo explainer/.test(txt($("#main")) + txt($(".rail"))));
  }

  async function guide() {
    if (!(await until(() => $("#jf .jg details.card")))) { check("the explainer is drawn", false, txt($("#main")).slice(0, 300)); return; }
    check("one jf_guide call, with no args", calls("jf_guide").length === 1 && JSON.stringify(calls("jf_guide")[0].args) === "{}");
    check("the explainer sits in the tool, with its loaded time", $("#jf .jg") && /^Explainer loaded \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(txt($("#jf .jf-loaded"))), txt($("#jf .jf-loaded")));
    check("the explainer's styles apply (scoped to #jf .jg)", getComputedStyle($("#jf .jg details.card")).borderTopLeftRadius === "14px");
    const box = $("#g-q"), cnt = $("#g-cnt"), all = $("#g-openall");
    check("the count is empty before a search", txt(cnt) === "");
    type(box, "gamma");
    const a = $("#g-demo-a"), b = $("#g-demo-b");
    check("the search keeps the matching card, opened", b.open && !b.classList.contains("hide") && a.classList.contains("hide"), `${a.className} ${b.className} ${b.open}`);
    check("the count says how many match", txt(cnt) === "1 of 2 flows match", txt(cnt));
    type(box, "");
    check("an empty search shows every card again", !a.classList.contains("hide") && txt(cnt) === "");
    a.open = false; b.open = false;
    all.click();
    check("Open all opens every card and offers Close all", a.open && b.open && $(".jg-o", all).hidden && !$(".jg-c", all).hidden);
    all.click();
    check("Close all closes them", !a.open && !b.open && !$(".jg-o", all).hidden);
    const before = location.href;
    $('#jf .jg a[data-go="g-demo-b"]').click();
    check("a link opens its card and leaves the address bar alone", b.open && location.href === before, location.href);
  }

  async function hostile() {
    await until(() => menu("explained"));
    menu("explained").click();
    if (!(await until(() => $("#jf .jg details.card")))) { check("the explainer is drawn", false, txt($("#main")).slice(0, 300)); return; }
    await sleep(300);
    const jg = $("#jf .jg");
    check("no script, image, style element or iframe comes through", !jg.querySelector("script, img, style, iframe"), jg.querySelectorAll("script, img, style, iframe").length);
    check("no event attribute comes through", !$$("*", jg).some((n) => [...n.attributes].some((x) => /^on/i.test(x.name))));
    check("no style but the explainer's own", $$("[style]", jg).every((n) => /^(--n|margin-top)/.test(n.getAttribute("style"))));
    check("only links to the explainer's own cards", $$("a[href]", jg).every((n) => /^#g-/.test(n.getAttribute("href"))), $$("a[href]", jg).map((n) => n.getAttribute("href")).join());
    check("ids the hub uses are dropped", document.querySelectorAll("#tabs").length === 1 && document.querySelectorAll("#main").length === 1 && $$("[id]", jg).every((n) => /^g-/.test(n.id)));
    check("nothing in it ran", window.__jfPwned === undefined);
    check("its text still shows, as text", /Demo hostile paragraph/.test(txt(jg)) && /Demo hostile link/.test(txt(jg)));
  }

  async function jfview() {
    const rows = await received();
    if (!rows) return;
    check("View alone: the one tab", $$("#tabs button[data-tool]").map((b) => b.dataset.tool).join() === "billing_readiness");
    menu("explained").click();
    await until(() => calls("jf_guide").length && $("#jf h1"));
    check("no explainer yet: it says so", txt($("#jf .empty")) === "The explainer has not been loaded yet." && txt($("#jf h1")) === "Flows explained", txt($("#jf")));
    menu("received").click();
    await until(() => bodyRows().length);
    window.__stub.endSession();
    $("#jfRefresh").click();
    await until(() => !$("#jf"));
    check("an ended session shows the sign-in and drops the rows", !$("#jf") && !$("#signin").hidden && !/Demo Site/.test(txt($("#main"))), txt($("#main")).slice(0, 200));
  }

  async function viewer() {
    await until(() => $("#tabs button[data-tool]"));
    await sleep(300);
    check("no tick: no Billing Readiness tab", !$('#tabs button[data-tool="billing_readiness"]'));
    check("no tick: no jf_ call", !window.__stub.calls.some((c) => /^jf_/.test(c.action || "")));
  }

  (async () => {
    try {
      if (as === "viewer") await viewer();
      else if (as === "jfview") await jfview();
      else if (guideMode === "hostile") await hostile();
      else await admin();
    } catch (e) { check("the check ran to the end", false, e && e.stack ? e.stack : e); }
    done();
  })();
})();
