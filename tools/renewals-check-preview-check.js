// A check of Broker Emails > Renewals > Exceptions and Brokers in the preview hub (preview/hub.html,
// with tools/preview-stub.js). It is not part of any page the hub serves.
//
// Two ways to run it:
//   python build.py --preview, then node tools/renewals-check-preview-check.js [preview/hub.html]
//     builds a check page from the preview, opens it in a headless Chromium (DV_BROWSER names
//     another) once for each person below, prints every failed check and exits 1 if any failed.
//   tests/test_build.py does the same, as it does for the other preview checks.
// In the page, it answers the four actions itself (renewals_exceptions, renewals_broker_overview,
// renewals_fix, renewals_fix_state), shaped as renewals.web_action gives them, over the stub's
// answers; every other call goes to the stub. Every name, address and id is made up.
//
// Every person with Renewals opens on Next 10 days: that makes no renewals_exceptions or
// renewals_broker_overview call; opening Exceptions makes one renewals_exceptions call and opening
// Brokers one renewals_broker_overview call (each tab is read when its own item is first shown).
// ?as=admin (every tick, fixing on, may_fix true): both items under Renewals; one Exceptions row
// per problem with the exact titles and fix state lines; the database's why under a row that has
// one, with no box; a fix box only where the record and field are known, the fix may be made and
// no fix is on its way or waiting; Save sends the row's kind, object,
// record_id (every digit of an id over 2^53), field and the typed value (with broker_id or
// replaces where the kind needs it), shows a refusal as it comes, polls renewals_fix_state and
// reloads the tab; Brokers lists every broker, filters on name, id and address, shows "none" and
// the fix box for the one with no address, and why and no box for the one whose Primary Email is
// not usable; restarting a broker reads both tabs again.
// ?as=renewalsonly (Renewals only, fixing not switched on): links only, no input anywhere and no
// line saying fixing is off. ?as=requester (Request and Renewals, fixing on, no Fix in
// HubSpot tick): no input. ?as=requestonly (no Renewals tick): neither item, no call.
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
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "renewals-check-"));
  let page = fs.readFileSync(preview, "utf8");
  const signedIn = "<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
    + " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'broker_emails', item: 'next'}));</script>";
  const i = page.indexOf("<script");
  page = page.slice(0, i) + signedIn + page.slice(i);
  const j = page.lastIndexOf("</body>");
  const check = fs.readFileSync(__filename, "utf8").split("</").join("<\\/");
  page = page.slice(0, j) + "<script>" + check + "</script>" + page.slice(j);
  const file = path.join(tmp, "check.html");
  fs.writeFileSync(file, page, "utf8");
  const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&");
  let failed = 0, ran = 0;
  for (const query of ["as=admin", "as=renewalsonly", "as=requester", "as=requestonly"]) {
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
  const q = new URLSearchParams(location.search);
  const as = q.get("as") || "admin";
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail: ok ? "" : String(detail ?? "") });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(f, tries) {
    for (let i = 0; i < (tries || 100); i++) { let v = null; try { v = f(); } catch { v = null; } if (v) return v; await sleep(50); }
    return null;
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const txt = (n) => (n ? n.textContent : "");
  const calls = (action) => window.__stub.calls.filter((c) => c.action === action);
  const last = (action) => { const c = calls(action); return c.length ? c[c.length - 1] : null; };
  const type = (input, v) => { input.value = v; input.dispatchEvent(new Event("input", { bubbles: true })); };
  function done() { const pre = document.createElement("pre"); pre.id = "result"; pre.textContent = JSON.stringify({ as, results }); document.body.append(pre); }

  // ---------- the four actions, answered here as renewals.web_action gives them.
  const FIX_ON = as !== "renewalsonly";
  const MAY_FIX = as === "admin";
  const BIG = "90071992547409931"; // a deal id over 2^53: Number() would lose its last digits
  const link = (kind, id) => ({ label: "Open in HubSpot", url: `https://hubspot.example.test/record/${kind}/${id}` });
  const company = (id) => ({ label: `Company ${id}`, url: `https://hubspot.example.test/record/0-2/${id}` });
  const mail = (send_day, days_before, audience, n, effect) => ({ send_day, days_before, audience, contract_id: `99000${n}`, mpxn: `19000000${n}`, fuel: "Electricity", contract_end_date: "2027-03-02", effect });
  const PAT = "pat.example@dyce-energy.co.uk";
  // The database's why for a row a write cannot clear (renewals.problems_ahead, broker_overview).
  const WHY_WON = "The deal is not at a won stage in HubSpot, so renewals has no customer address for it.";
  const WHY_PRIMARY = "The company's Primary Email is not one usable email address. Correct it in HubSpot.";
  const problems = [
    { kind: "broker_no_address", object: "company", record_id: "80001", field: "primary_email", links: [link("0-2", "80001")],
      broker_id: 99801, broker_name: "Example Brokers One", customer_name: null, current_value: null, first_day: "2026-12-14", company_ids: ["80001"],
      emails: [mail("2026-12-14", 90, "broker", 8101, "broker email not sent"), mail("2026-12-15", 60, "customer", 8102, "customer notice without the broker's copy")], fix: null },
    { kind: "deal_no_broker", object: "deal", record_id: BIG, field: "broker_id", links: [link("0-3", BIG)],
      broker_id: null, broker_name: null, customer_name: "Example Customer Two", current_value: null, first_day: "2026-12-15", company_ids: [],
      emails: [mail("2026-12-15", 90, "broker", 8114, "broker email not sent")], fix: null },
    { kind: "customer_no_email", object: "deal", record_id: "880000107", field: "contact_email", links: [link("0-3", "880000107")],
      broker_id: 99802, broker_name: "Example Brokers Two", customer_name: "Example Customer Three", current_value: null, first_day: "2026-12-16", company_ids: [],
      emails: [mail("2026-12-16", 30, "customer", 8107, "customer notice not sent")],
      fix: { fix_id: 3, status: "done", by: PAT, at: "2026-12-03T14:00:00+00:00", message: null, state: "waiting_for_load" } },
    { kind: "broker_bounced", object: "company", record_id: "80003", field: "primary_email", links: [link("0-2", "80003")],
      broker_id: 99803, broker_name: "Example Brokers Three", customer_name: "Example Customer Four", current_value: "bounce@broker.example.test", first_day: "2026-12-17", company_ids: ["80003"],
      emails: [mail("2026-12-17", 90, "broker", 8109, "broker email to an address that bounced")],
      fix: { fix_id: 4, status: "done", by: PAT, at: "2026-12-02T10:00:00+00:00", message: null, state: "came_back_empty" } },
    { kind: "no_rate", object: null, record_id: null, field: null, links: [],
      broker_id: 99802, broker_name: "Example Brokers Two", customer_name: "Example Customer Five", current_value: null, first_day: "2026-12-18", company_ids: [],
      emails: [mail("2026-12-18", 60, "customer", 8108, "customer notice held: no out-of-contract rate")], fix: null },
    { kind: "broker_record_unclear", object: null, record_id: null, field: null, links: [company("80004"), company("80005")],
      broker_id: 800, broker_name: "Example Brokers Many", customer_name: "Example Customer Six", current_value: null, first_day: "2026-12-21", company_ids: ["80004", "80005"],
      emails: [mail("2026-12-21", 90, "broker", 8110, "broker email sent")], fix: null },
    { kind: "broker_record_unclear", object: null, record_id: null, field: null, links: [{ label: "Deal 880000111", url: "https://hubspot.example.test/record/0-3/880000111" }],
      broker_id: 99807, broker_name: null, customer_name: "Example Customer Seven", current_value: null, first_day: "2026-12-22", company_ids: [],
      emails: [mail("2026-12-22", 90, "broker", 8111, "broker email not sent")], fix: null },
    { kind: "deal_no_broker", object: "deal", record_id: "880000112", field: "broker_id", links: [link("0-3", "880000112")],
      broker_id: null, broker_name: null, customer_name: "Example Customer Eight", current_value: null, first_day: "2026-12-23", company_ids: [],
      emails: [mail("2026-12-23", 90, "broker", 8112, "broker email not sent")],
      fix: { fix_id: 6, status: "pending", by: PAT, at: "2026-12-03T16:00:00+00:00", message: null, state: "on_its_way" } },
    { kind: "customer_no_email", object: "deal", record_id: "880000113", field: "contact_email", links: [link("0-3", "880000113")],
      broker_id: 99802, broker_name: "Example Brokers Two", customer_name: "Example Customer Nine", current_value: null, first_day: "2026-12-24", company_ids: [],
      emails: [mail("2026-12-24", 30, "customer", 8113, "customer notice not sent")],
      fix: { fix_id: 7, status: "refused", by: PAT, at: "2026-12-03T15:01:00+00:00", message: "HubSpot already holds a different value, so nothing was changed. Check the record in HubSpot.", state: "refused" } },
    { kind: "customer_no_email", object: "deal", record_id: "880000115", field: "contact_email", links: [link("0-3", "880000115")],
      broker_id: 99802, broker_name: "Example Brokers Two", customer_name: "Example Customer Ten", current_value: null, first_day: "2026-12-28", company_ids: [],
      emails: [mail("2026-12-28", 30, "customer", 8115, "customer notice not sent")],
      fix: { fix_id: 8, status: "done", by: PAT, at: "2026-12-01T09:00:00+00:00", message: null, state: "came_back_empty" } },
    { kind: "customer_no_email", object: "deal", record_id: "880000116", field: null, links: [link("0-3", "880000116")],
      why: WHY_WON,
      broker_id: 99802, broker_name: "Example Brokers Two", customer_name: "Example Customer Eleven", current_value: null, first_day: "2026-12-29", company_ids: [],
      emails: [mail("2026-12-29", 30, "customer", 8116, "customer notice not sent")], fix: null },
  ];
  const brokers = [
    { broker_id: 99801, broker_name: "Example Brokers One", email_address: null, in_broker_list: true, stopped: false, broker_emails: 2, copies: 1, company_ids: ["80001"], links: [link("0-2", "80001")], fix: null },
    { broker_id: 800, broker_name: "Example Brokers Many", email_address: "many@broker.example.test", in_broker_list: false, stopped: false, broker_emails: 1, copies: 0,
      company_ids: ["80004", "80005"], links: [company("80004"), company("80005")], fix: null },
    { broker_id: 99806, broker_name: "Example Brokers Six", email_address: "six@broker.example.test", in_broker_list: true, stopped: true, broker_emails: 0, copies: 0, company_ids: ["80006"], links: [link("0-2", "80006")], fix: null },
    { broker_id: 99808, broker_name: "Example Brokers Eight", email_address: null, in_broker_list: true, stopped: false, broker_emails: 0, copies: 0, company_ids: ["80008"],
      links: [link("0-2", "80008")], why: WHY_PRIMARY, fix: null },
  ];
  let nextFix = 101, polls = 0;
  const fixes = {};
  const now = () => new Date(Math.floor(Date.now() / 1000) * 1000).toISOString().replace(".000Z", "+00:00");
  const refuse = (sentence) => { throw { sentence }; };
  function act(action, args) {
    if (action === "renewals_exceptions") return { window_to: "2027-01-03", fix_on: FIX_ON, problems: JSON.parse(JSON.stringify(problems)), may_fix: MAY_FIX };
    if (action === "renewals_broker_overview") return { window_to: "2027-01-03", brokers: JSON.parse(JSON.stringify(brokers)), fix_on: FIX_ON, may_fix: MAY_FIX };
    if (action === "renewals_fix") {
      if (!MAY_FIX) refuse("You do not have access to this. Ask a DNA Admin to add it.");
      if (args.value === "not an address") refuse("That is not an email address.");
      const id = nextFix++;
      fixes[id] = { args, polls: 0 };
      return { fix_id: id };
    }
    if (action === "renewals_fix_state") {
      polls++;
      return (args.fix_ids || []).filter((id) => fixes[id]).map((id) => {
        const f = fixes[id]; f.polls++;
        const status = f.polls < 2 ? "pending" : "done";
        if (status === "done") {
          // The next load of the tab shows it as waiting, as the database would.
          const fix = { fix_id: id, status: "done", by: "admin.example@dyce-energy.co.uk", at: now(), message: null, state: "waiting_for_load" };
          const p = problems.find((x) => x.kind === f.args.kind && x.record_id === f.args.record_id);
          if (p) p.fix = fix;
          const b = brokers.find((x) => f.args.kind === "broker_no_address" && x.broker_id === f.args.broker_id);
          if (b) b.fix = fix;
        }
        return { fix_id: id, status, message: null, finished_at: status === "done" ? now() : null };
      });
    }
    return undefined;
  }
  const FOUR = ["renewals_exceptions", "renewals_broker_overview", "renewals_fix", "renewals_fix_state"];
  const stubFetch = window.fetch;
  window.fetch = function (u, init) {
    let body = {};
    try { body = JSON.parse((init && init.body) || "{}"); } catch { body = {}; }
    if (body.op !== "call" || !FOUR.includes(body.action)) return stubFetch(u, init);
    let res;
    try { res = [200, { ok: true, result: act(body.action, body.args || {}) }]; }
    catch (e) { if (e && e.sentence) res = [400, { ok: false, error: e.sentence }]; else throw e; }
    window.__stub.calls.push({ op: body.op, action: body.action, args: JSON.parse(JSON.stringify(body.args || {})), status: res[0], answer: JSON.parse(JSON.stringify(res[1])) });
    return new Promise((resolve) => setTimeout(() => resolve(new Response(JSON.stringify(res[1]), { status: res[0], headers: { "Content-Type": "application/json" } })), 120));
  };

  // ---------- what the page shows
  const TITLE = {
    one: "Broker 99801 (Example Brokers One) has no email address. In HubSpot, open their company and fill in Primary Email.",
    deal: "This deal has no broker. In HubSpot, open the deal and fill in Broker ID.",
    cust: "Example Customer Three has no email address. In HubSpot, open the deal and fill in Contact Email.",
    bounce: "Emails to bounce@broker.example.test have bounced. In HubSpot, open Example Brokers Three's company and correct Primary Email.",
    rate: "No out-of-contract rate for this meter's region. Tell Phil Brook.",
    many: "Broker 800 is on 2 companies in HubSpot, so the hub cannot tell which to fix. Open them in HubSpot and sort it out there.",
    none: "Broker 99807 is on no company in HubSpot, so the hub cannot tell which to fix. Open them in HubSpot and sort it out there.",
  };
  const exRows = () => $$("#rcEx .row");
  const exRow = (record) => exRows().find((r) => r.dataset.record === record);
  const exTitles = () => exRows().map((r) => txt($(".t", r)));
  const menuSeq = () => $$("#sidemenu > *").map((n) => n.textContent).join("|");
  const inputs = (r) => $$("input", r);
  const fixLine = (r) => txt($(".rc-state", r));

  const item = (name) => $$("#sidemenu button[data-item]").find((b) => b.dataset.item === name);
  async function exceptions() {
    item("exceptions").click();
    if (!(await until(() => $("#rcEx") && !/Loading/.test(txt($("#rcEx")))))) {
      check("the Exceptions rows are drawn", false, txt($("#rcEx")).slice(0, 300)); return false;
    }
    check("opening Exceptions reads it once, and not Brokers", calls("renewals_exceptions").length === 1 && !calls("renewals_broker_overview").length,
      calls("renewals_exceptions").length + " / " + calls("renewals_broker_overview").length);
    check("the heading", txt($("#rcExTitle")) === "What will go wrong in the next 30 days", txt($("#rcExTitle")));
    check("only the Exceptions section shows", !$("#rcExTitle").closest("section").hidden && $("#rcBrTitle").closest("section").hidden);
    check("one row per problem", exRows().length === problems.length, exRows().length);
    const titles = exTitles();
    for (const [k, t] of Object.entries(TITLE)) check(`title: ${k}`, titles.includes(t), titles.join(" || "));
    check("title: the second customer by name", titles.includes("Example Customer Nine has no email address. In HubSpot, open the deal and fill in Contact Email."), titles.join(" || "));
    const one = exRow("80001");
    const d = txt($(".d", one));
    check("the detail line: broker, the count and the first day", /Broker 99801 \(Example Brokers One\)/.test(d) && /Affects 2 emails, the first on Monday 14\/12\/2026/.test(d), d);
    check("the detail line: the customer", /Customer: Example Customer Two/.test(txt($(".d", exRow(BIG)))), txt($(".d", exRow(BIG))));
    check("a customer with no email is not named twice", !/Customer:/.test(txt($(".d", exRow("880000107")))) && /Example Customer Three/.test(txt($(".t", exRow("880000107")))), txt($(".d", exRow("880000107"))));
    const lis = $$(".rw-contracts li", one).map(txt);
    check("the emails it affects, listed", lis.length === 2 && /^Broker email not sent: Monday 14\/12\/2026/.test(lis[0]) && /190000008101/.test(lis[0]) && /ends 02\/03\/2027/.test(lis[0]) && /^Customer notice without the broker's copy/.test(lis[1]), lis.join(" || "));
    const a = $(".rc-links a", one);
    check("Open in HubSpot opens a new tab, with no opener or referrer", a && txt(a) === "Open in HubSpot" && a.target === "_blank" && a.rel === "noopener noreferrer" && a.href === "https://hubspot.example.test/record/0-2/80001", a && a.outerHTML);
    check("the unclear broker links to each company", $$(".rc-links a", exRows().find((r) => txt($(".t", r)) === TITLE.many)).map(txt).join(",") === "Company 80004,Company 80005");
    const rate = exRows().find((r) => txt($(".t", r)) === TITLE.rate);
    check("no link and no box for no rate", rate && !$("a", rate) && !inputs(rate).length);
    check("an id over 2^53 shows with every digit", txt(exRow(BIG)).includes("HubSpot deal " + BIG) && $(".rc-links a", exRow(BIG)).href.endsWith(BIG), txt($(".d", exRow(BIG))));
    // Fix state lines.
    check("waiting for the load", fixLine(exRow("880000107")) === "Fixed in HubSpot by pat.example@dyce-energy.co.uk on 03/12/2026, waiting for the next HubSpot load (daily, about 11:00 UTC).", fixLine(exRow("880000107")));
    check("on its way", fixLine(exRow("880000112")) === "Sent to HubSpot by pat.example@dyce-energy.co.uk, 16:00 on 03/12/2026.", fixLine(exRow("880000112")));
    check("refused shows the message", fixLine(exRow("880000113")) === "HubSpot already holds a different value, so nothing was changed. Check the record in HubSpot.", fixLine(exRow("880000113")));
    check("came back empty", fixLine(exRow("880000115")) === "Fixed in HubSpot by pat.example@dyce-energy.co.uk on 01/12/2026, but the next load still had it empty. Check the record in HubSpot.", fixLine(exRow("880000115")));
    check("a bounce that came back", fixLine(exRow("80003")) === "Fixed in HubSpot by pat.example@dyce-energy.co.uk on 02/12/2026, but the next load still had the bounced address. Check the record in HubSpot.", fixLine(exRow("80003")));
    check("no fix line where there is no fix", !$(".rc-state", one));
    // A row a write cannot clear: the database's why, as text, under it; the link is still there.
    const whyRow = exRow("880000116");
    check("a row with why shows it, with its link", whyRow && txt($(".rc-why", whyRow)) === WHY_WON && $(".rc-links a", whyRow) && !$(".rc-why", whyRow).children.length, whyRow && txt(whyRow).slice(0, 300));
    check("no why line on a row that has none", !$(".rc-why", one) && !$(".rc-why", exRow("880000113")));
    check("a row with why has no input", whyRow && !inputs(whyRow).length);
    check("no line saying fixing is off", !/not switched on/.test(txt($("#rcExTitle").closest("section"))), txt($("#rcExTitle").closest("section")).slice(0, 300));
    if (!MAY_FIX) {
      check("no input anywhere when may_fix is false", !$$("#rcEx input").length && !$$("#rcEx button").some((b) => txt(b) === "Save"), $$("#rcEx input").length);
      return true;
    }
    // Where a box is offered.
    check("a box where the record is known and nothing is on its way", inputs(one).length === 1 && inputs(exRow(BIG)).length === 1 && inputs(exRow("80003")).length === 1 && inputs(exRow("880000113")).length === 1 && inputs(exRow("880000115")).length === 1);
    check("no box while waiting or on its way, or with no record", !inputs(exRow("880000107")).length && !inputs(exRow("880000112")).length && !inputs(exRows().find((r) => txt($(".t", r)) === TITLE.many)).length);
    check("a row with a field still shows the box, one with why does not", inputs(exRow("880000115")).length === 1 && !inputs(exRow("880000116")).length);
    const lab = (r) => { const i = inputs(r)[0]; return i && i.labels && i.labels[0] ? txt(i.labels[0]) : ""; };
    check("each box is labelled with its field", lab(one) === "Primary Email" && lab(exRow(BIG)) === "Broker ID" && lab(exRow("880000113")) === "Contact Email" && lab(exRow("80003")) === "New Primary Email", [lab(one), lab(exRow(BIG)), lab(exRow("880000113")), lab(exRow("80003"))].join(","));
    // A refusal is shown as it comes.
    type(inputs(exRow("880000113"))[0], "not an address");
    $$("button", exRow("880000113")).find((b) => txt(b) === "Save").click();
    await until(() => /That is not an email address\./.test(txt($(".rc-fix .msg", exRow("880000113")))));
    check("a refusal is shown as it comes", txt($(".rc-fix .msg", exRow("880000113"))) === "That is not an email address.", txt($(".rc-fix .msg", exRow("880000113"))));
    // The bounce and the broker with no address send replaces and broker_id.
    type(inputs(exRow("80003"))[0], " fixed@broker.example.test ");
    $$("button", exRow("80003")).find((b) => txt(b) === "Save").click();
    await until(() => last("renewals_fix") && last("renewals_fix").args.kind === "broker_bounced");
    const bf = last("renewals_fix");
    check("a bounce fix sends the address it replaces", bf && JSON.stringify(bf.args) === JSON.stringify({ kind: "broker_bounced", object: "company", record_id: "80003", field: "primary_email", value: "fixed@broker.example.test", replaces: "bounce@broker.example.test" }), JSON.stringify(bf && bf.args));
    // The deal with the big id: Save, poll, reload.
    const before = calls("renewals_exceptions").length;
    type(inputs(exRow(BIG))[0], "99802");
    const save = $$("button", exRow(BIG)).find((b) => txt(b) === "Save");
    save.click();
    check("Save waits while the fix is sent", save.disabled);
    await until(() => last("renewals_fix") && last("renewals_fix").args.kind === "deal_no_broker");
    const f = last("renewals_fix");
    check("Save sends the row's kind, object, record_id, field and the typed value", f && JSON.stringify(f.args) === JSON.stringify({ kind: "deal_no_broker", object: "deal", record_id: BIG, field: "broker_id", value: "99802" }), JSON.stringify(f && f.args));
    check("the record id goes as text, every digit", f && typeof f.args.record_id === "string" && f.args.record_id === BIG);
    const asked = () => calls("renewals_fix_state").some((c) => JSON.stringify(c.args) === JSON.stringify({ fix_ids: [f.answer.result.fix_id] }));
    check("it asks after the fix it was given", await until(asked, 200), JSON.stringify(calls("renewals_fix_state").map((c) => c.args)));
    await until(() => calls("renewals_exceptions").length > before && exRow(BIG) && fixLine(exRow(BIG)).startsWith("Fixed in HubSpot by admin.example"), 600);
    check("once HubSpot has it, the tab loads again and shows it waiting", calls("renewals_exceptions").length > before && /^Fixed in HubSpot by admin\.example@dyce-energy\.co\.uk on \d{2}\/\d{2}\/\d{4}, waiting for the next HubSpot load \(daily, about 11:00 UTC\)\.$/.test(fixLine(exRow(BIG))), fixLine(exRow(BIG)));
    check("no box once it is waiting", exRow(BIG) && !inputs(exRow(BIG)).length);
    // The broker with no address sends its broker_id.
    type(inputs(exRow("80001"))[0], "one@broker.example.test");
    $$("button", exRow("80001")).find((b) => txt(b) === "Save").click();
    await until(() => last("renewals_fix") && last("renewals_fix").args.kind === "broker_no_address");
    const nf = last("renewals_fix");
    check("a no-address fix sends the broker id as a number", nf && JSON.stringify(nf.args) === JSON.stringify({ kind: "broker_no_address", object: "company", record_id: "80001", field: "primary_email", value: "one@broker.example.test", broker_id: 99801 }), JSON.stringify(nf && nf.args));
    return true;
  }

  const brRows = () => $$("#rcBr tbody tr").filter((r) => !r.hidden);
  const brRow = (id) => $$("#rcBr tbody tr").find((r) => r.dataset.broker === id);
  async function brokersTab() {
    item("brokers").click();
    if (!(await until(() => $$("#rcBr tbody tr").length))) { check("the Brokers table is drawn", false, txt($("#rcBr")).slice(0, 300)); return; }
    check("opening Brokers reads it once", calls("renewals_broker_overview").length === 1, calls("renewals_broker_overview").length);
    check("Brokers: no line saying fixing is off", !/not switched on/.test(txt($("#rcBrTitle").closest("section"))), txt($("#rcBrTitle").closest("section")).slice(0, 300));
    check("the Brokers heading, and only its section shows", txt($("#rcBrTitle")) === "Brokers" && !$("#rcBrTitle").closest("section").hidden && $("#rcExTitle").closest("section").hidden);
    const heads = $$("#rcBr thead th .rc-sort-label").map(txt).join("|");
    check("the columns", heads === "Broker ID|Broker|Address renewals uses|Broker emails (30 days)|CC on customer notices (30 days)", heads);
    check("every broker is listed, in broker id order", brRows().map((r) => r.dataset.broker).join(",") === "800,99801,99806,99808", brRows().map((r) => r.dataset.broker).join(","));
    const sortState = () => $$("#rcBr thead th").map((th) => th.dataset.sort + ":" + th.getAttribute("aria-sort") + ":" + txt($(".rc-sort-arrow", th))).join(" ");
    check("Broker ID is marked as the sort, lowest first", sortState() === "id:ascending:▲ name:none:↕ address:none:↕ emails:none:↕ copies:none:↕", sortState());
    check("each heading is a button", $$("#rcBr thead th button.rc-sort").length === 5 && $$("#rcBr thead th button").every((b) => b.type === "button"));
    const cells = (id) => $$("td", brRow(id)).map(txt);
    check("ids from the values given", cells("99801")[0] === "99801" && cells("99808")[0] === "99808", cells("99808").join("|"));
    check("a broker whose Primary Email is not usable shows why and its link", txt($(".rc-why", brRow("99808"))) === WHY_PRIMARY && $("a", brRow("99808")), txt(brRow("99808")));
    check("no why line on a broker that has none", !$(".rc-why", brRow("99801")));
    check("no address shows none", /^none/.test(cells("99801")[2]), cells("99801")[2]);
    check("the counts", cells("99801")[3] === "2" && cells("99801")[4] === "1", cells("99801").join("|"));
    check("Stopped and Not in the broker list", /Stopped/.test(cells("99806")[1]) && /Not in the broker list/.test(cells("800")[1]) && !/Stopped|Not in the broker list/.test(cells("99801")[1]), cells("99806")[1] + " | " + cells("800")[1]);
    const a = $("a", brRow("99801"));
    check("no address: Open in HubSpot", a && txt(a) === "Open in HubSpot" && a.target === "_blank" && a.rel === "noopener noreferrer", a && a.outerHTML);
    check("an address: no link and no box", !$("a", brRow("99806")) && !$("input", brRow("99806")) && !$("input", brRow("800")));
    if (MAY_FIX) check("the fix box for the one with no address", $$("input", brRow("99801")).length === 1 && $("input", brRow("99801")).labels[0].textContent === "Primary Email");
    else check("no input when may_fix is false", !$$("#rcBr input:not([type=search])").length, $$("#rcBr input").length);
    check("no box for the broker with why", !$("input", brRow("99808")));
    // The search.
    const s = $("#rcBrSearch");
    type(s, "six"); check("search by name", brRows().map((r) => r.dataset.broker).join(",") === "99806", brRows().map((r) => r.dataset.broker).join(","));
    type(s, "800"); check("search by id", brRows().map((r) => r.dataset.broker).join(",") === "800", brRows().map((r) => r.dataset.broker).join(","));
    type(s, "MANY@broker"); check("search by address, any case", brRows().map((r) => r.dataset.broker).join(",") === "800", brRows().map((r) => r.dataset.broker).join(","));
    type(s, "nobody at all"); check("no match says so", !brRows().length && /No broker matches that search\./.test(txt($("#rcBr"))), txt($("#rcBr")).slice(0, 200));
    type(s, ""); check("clearing the search shows them all", brRows().length === 4);
    // Sorting by a heading.
    const order = () => brRows().map((r) => r.dataset.broker).join(",");
    const sortBy = (key) => $(`#rcBr thead th[data-sort="${key}"] button`).click();
    sortBy("id"); check("Broker ID again: highest first", order() === "99808,99806,99801,800" && /^id:descending:▼/.test(sortState()), order() + " | " + sortState());
    sortBy("emails"); check("Broker emails: most first, ties in broker id order", order() === "99801,800,99806,99808" && /emails:descending:▼/.test(sortState()) && /^id:none/.test(sortState()), order() + " | " + sortState());
    sortBy("emails"); check("Broker emails again: fewest first", order() === "99806,99808,800,99801" && /emails:ascending/.test(sortState()), order());
    sortBy("copies"); check("Copies: most first", order() === "99801,800,99806,99808" && /copies:descending/.test(sortState()), order());
    sortBy("name"); check("Broker: A to Z", order() === "99808,800,99801,99806" && /name:ascending/.test(sortState()), order());
    sortBy("address"); check("Address: A to Z, no address last", order() === "800,99806,99801,99808" && /address:ascending/.test(sortState()), order());
    sortBy("address"); check("Address again: no address first, ties still in broker id order", order() === "99801,99808,99806,800", order());
    type(s, "example brokers o"); check("a search keeps the sort", order() === "99801", order());
    type(s, "");
    sortBy("id"); check("back to Broker ID, lowest first", order() === "800,99801,99806,99808" && /^id:ascending/.test(sortState()), order());
    if (!MAY_FIX) return;
    type($("input", brRow("99801")), "one.b@broker.example.test");
    type(s, "six"); type(s, "");
    check("a typed value survives a search", $("input", brRow("99801")).value === "one.b@broker.example.test", $("input", brRow("99801")).value);
    sortBy("name"); check("and a sort", $("input", brRow("99801")).value === "one.b@broker.example.test" && order() === "99808,800,99801,99806", order());
    const before = calls("renewals_broker_overview").length;
    $$("button", brRow("99801")).find((b) => txt(b) === "Save").click();
    await until(() => last("renewals_fix") && last("renewals_fix").args.value === "one.b@broker.example.test");
    const f = last("renewals_fix");
    check("Brokers Save sends broker_no_address with the company and the broker id", f && JSON.stringify(f.args) === JSON.stringify({ kind: "broker_no_address", object: "company", record_id: "80001", field: "primary_email", value: "one.b@broker.example.test", broker_id: 99801 }), JSON.stringify(f && f.args));
    await until(() => calls("renewals_broker_overview").length > before && brRow("99801") && /waiting for the next HubSpot load/.test(txt(brRow("99801"))), 600);
    check("the sort is kept when the tab is read again", /name:ascending/.test(sortState()) && order() === "99808,800,99801,99806", order() + " | " + sortState());
    check("then the Brokers tab loads again and shows it waiting", calls("renewals_broker_overview").length > before && /Fixed in HubSpot by admin\.example@dyce-energy\.co\.uk on \d{2}\/\d{2}\/\d{4}, waiting for the next HubSpot load/.test(txt(brRow("99801"))) && !$("input", brRow("99801")), txt(brRow("99801")));
  }

  // A broker restarted from Stopped brokers changes what both tabs show, so both are read again.
  async function restartReloads() {
    item("stopped").click();
    const restart = await until(() => $$("#rwStopped button").find((b) => txt(b) === "Restart"));
    if (!restart) { check("a stopped broker to restart", false, txt($("#rwStopped")).slice(0, 200)); return; }
    const ex = calls("renewals_exceptions").length, br = calls("renewals_broker_overview").length;
    restart.click();
    const ta = await until(() => $("#rwStopped .rw-ask textarea"));
    ta.value = "PREVIEW check";
    $$("#rwStopped .rw-ask button").find((b) => txt(b) === "Yes, restart this broker").click();
    await until(() => calls("renewals_exceptions").length > ex && calls("renewals_broker_overview").length > br, 200);
    check("restarting a broker reads Exceptions and Brokers again", calls("renewals_exceptions").length === ex + 1 && calls("renewals_broker_overview").length === br + 1,
      (calls("renewals_exceptions").length - ex) + " / " + (calls("renewals_broker_overview").length - br));
  }

  async function run() {
    if (as === "requestonly") {
      await until(() => $$("#sidemenu button[data-item]").length);
      await sleep(1500);
      check("no Exceptions or Brokers item without Renewals", !/Exceptions|Brokers\b/.test(menuSeq()), menuSeq());
      check("no renewals check call", !calls("renewals_exceptions").length && !calls("renewals_broker_overview").length);
      return;
    }
    if (!(await until(() => /Exceptions/.test(menuSeq())))) { check("the menu is drawn", false, menuSeq()); return; }
    const seq = menuSeq();
    check("both items under Renewals, after Stopped brokers", /Renewals\|Next 10 days\|Recently sent\|Stopped brokers\|Exceptions\|Brokers$/.test(seq), seq);
    await until(() => calls("renewals_upcoming").length && calls("renewals_stopped").length && calls("renewals_brokers").length);
    await sleep(1500);
    check("opening Next 10 days reads neither Exceptions nor Brokers", calls("renewals_upcoming").length && !calls("renewals_exceptions").length && !calls("renewals_broker_overview").length,
      calls("renewals_upcoming").length + " / " + calls("renewals_exceptions").length + " / " + calls("renewals_broker_overview").length);
    if (await exceptions()) await brokersTab();
    if (as === "admin") await restartReloads();
  }
  run().catch((e) => check("the check ran without an error", false, (e && e.stack) || e)).finally(done);
})();
