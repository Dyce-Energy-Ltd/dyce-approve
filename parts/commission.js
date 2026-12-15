  // The Commission Engine's pages come from the commission-engine function as HTML it has already
  // escaped: {title, html}, with links as href="/<path>?<query>" and filter forms as
  // <form action="/<path>" method="get"> (ruling R6). The page shows that HTML only after
  // dvSanitise(), the DNA Viewer's allowlist sanitiser, and turns its links and forms into page
  // calls to the function: nothing navigates the hub away and no form is submitted by the browser
  // (form-action 'none'). Only the function's pages are followed (PAGES, compared exactly);
  // DNA Viewer's own paths are not widened. Every parameter may repeat (?outcome=Yes&outcome=Maybe),
  // so a query is sent as {name: [values]}. Nothing from these pages goes into storage or the
  // address bar: the hub keeps only the tool and menu item (dyce.hub.where). ceGen is bumped on
  // sign-out (reset) and on every move inside the tab, so an answer that arrives after either is
  // dropped rather than drawn; g, the hub's gen, drops one after a move to another tool or item.
  //
  // Piece 2 (deciding). A form with method="post" is sent as the function's act op,
  // {action, fields}, the action named by the form's path (ACT) and every field kept with its
  // repeats; the Lines grid's Decision dropdown saves Yes picked with the mouse or touch on change,
  // and waits for Save (or Enter) after No or a change from the keyboard. The function answers {go, message}:
  // the page goes to go and shows message, as text in the message line. When go is the page already
  // shown, it is drawn again where it was, and focus goes back to the row whose dropdown saved. A
  // refusal shows its sentence and draws the page shown again, in place. While a call is on its way
  // every control on the page is disabled by the DOM (the sanitiser drops a disabled attribute).
  //
  // Piece 3 (building). Availability's Build and Load buttons, and Exceptions' Rebuild, are post forms
  // (/build, /load) sent as the build and load actions; the answer's go is the job's page
  // (/build-job?id=, /load-job?id=). While that page carries the function's data-poll marker (the job
  // is live) it is asked for again, every 3 seconds for a build and every 10 for a load (POLL: the
  // hub's intervals, never the page's), one ask at a time: the next is timed from the answer to the
  // last, as a GitHub call behind a load's page can take 20 seconds. Each ask is silent (no Loading
  // line, no busy mark) and redraws the page where it was, focus kept in place. The asks stop when the
  // marker has gone (the job has finished), when the person moves anywhere (ceGen), on sign-out
  // (reset), or after 15 minutes, which the message line then says once. Places outside the hub (a
  // SharePoint folder, a GitHub run) come as data-external-href, since the sanitiser follows only page
  // paths: they open in a new tab with no opener, for https on github.com (Dyce-Energy-Ltd) or the Dyce
  // SharePoint host only; anything else does nothing.
  //
  // Piece 4 (approving). Finance checks (/finance, and a line's form /finance-check) and Finalise
  // (/finalise) are pages. The line check form posts to /finance-check (finance_check), Re-check now to
  // /check-billing (check_billing) and the approve to /finalise (finalise); Review and finalise is a get
  // form (/finalise?run=&confirm=1), so it asks for the confirm panel as a page and writes nothing. A
  // refusal of any act (a check refused as stale, ruling R12, or an approve whose counts moved) shows its
  // sentence and asks the function for the page shown again: the form is drawn anew, so its hidden pins
  // (the line's decision, the counts) are the ones the function holds now, and the next press is not
  // stale too. Lines for a run, for a holder of the Finance file tick, carries Commission workbook and
  // Finance file (the laptop's object tools, with its note): each asks the function's file op for the
  // run's file through call(), the one fetch, and saves the answer through a Blob link as Pricing saves
  // its files (no window.open): the Finance file's base64 decoded straight into bytes (the byte order
  // mark kept), the workbook made from its typed rows with the hub's SheetJS (CeFiles, from
  // parts/commission-files.js). Hiding the buttons is tidiness: the function checks the tick and the
  // approving switch on every call.
  //
  // Not paid (its own piece, plan 2026-12-09-commission-not-paid). Not paid (/not-paid) and its record form page (/not-paid-record) are pages under
  // the menu item not_paid, which opens with View or the Not paid tick. /not-paid is also a post path
  // (not_paid: record or replace a decision not to pay a broker or lines on an approved run) and
  // /not-paid-withdraw a post path only (not_paid_withdraw), as /finalise and /check-billing are for
  // piece 4. It writes a record only: nothing is paid or unpaid by it. The function checks the tick and
  // the piece's sign-off switch on every call.
  //
  // Piece 5 (Invoices and sending, plan 2026-12-10-commission-piece-5). Invoices (/invoices), Generate invoices
  // (/invoice-generate, with ?confirm=1 its confirm panel, a get form as Finalise's), Schedule send (/send-schedule,
  // whose Check is a get form carrying the datetime-local send_at) and Reopen on a Finance query (/run-reopen, a
  // textarea named query_text) are pages under the menu item invoices, which opens with the Invoices tick. Their forms
  // post /invoice-generate (generate), /invoice-files (invoice_files), /send-schedule (schedule), /send-cancel
  // (send_cancel), /run-reopen (reopen), /send-retry (send_retry) and /send-mark (send_mark). The Invoices page's
  // PDF, Workbook and Download buttons (data-ce-file invoice_pdf, invoice_report and invoice_eml, with data-run, the
  // month, and data-invoice or data-message) are downloads through the same file op and Blob save as the workbook's.
  // Generate writes no file: the Invoices page draws a form marked data-ce-continue (Save the remaining files) while
  // any invoice still lacks its files, and this page submits it once more, through act() and call() as any form,
  // CONTINUE_AFTER after a page carrying it draws (pre-flight ruling F10). It stops when the page drawn has no such
  // form, when the round was refused or did not answer (any answer that is not a success, a 409 included: the page
  // drawn again after a refusal may still carry the form, and is not pressed), when the page shows an error, when
  // the person moves (ceGen) or signs out, and after CONTINUE_MAX rounds since the page was opened, which the message
  // line then says. Every email goes to Phil only: nothing here sends one or changes who it goes to; the function
  // checks the tick and the invoicing switch on every call.
  //
  // Piece 6 (ad-hoc invoices and credits, plan 2026-12-11-commission-piece-6). Ad-hoc (/adhoc, the list with its
  // filters and New ad-hoc invoice), one document (/adhoc-invoice, with ?confirm=1 its Make ready panel, a get form),
  // Pick lines from Not paid (/adhoc-not-paid) and Schedule send (/adhoc-schedule, its Check a get form carrying the
  // datetime-local send_at) are pages under the menu item adhoc, which opens with the Ad-hoc tick. Their forms post
  // the fourteen ad-hoc actions, each at /adhoc-<name> but adhoc_lines_add, which posts to /adhoc-not-paid; /adhoc-not-paid
  // and /adhoc-schedule are pages and post paths both. A ready document's Download the PDF (data-ce-file adhoc_pdf,
  // with data-adhoc, the document, and no data-run) goes through the same file op and Blob save. While a draft's meter
  // line has no suggestion the page draws Work out suggestions marked data-ce-continue, pressed by keepSaving as Save
  // the remaining files is, one month a round. Every email goes to Phil only; the function checks the tick and the
  // adhoc switch on every call.
  //
  // Piece 7 (Brokers, plan 2026-12-15-commission-piece-7). Billing records (/billing, with /billing-record, /billing-missing and
  // /billing-add under it), Billing changes (/billing-changes), Contracts (/contracts) and No-pay list (/no-pay, with
  // /no-pay-entry under it) are the four menu items of the Brokers group, each opening with View or the Brokers tick. Their
  // forms post the five broker actions: /billing-edit, /billing-create, /no-pay-add, /no-pay-change and /no-pay-remove, which
  // are post paths only. A refused broker form is answered with refused: true and page, the form drawn again with what was
  // typed and the sentences: act() draws that page, through the same sanitiser, and shows the message as the refused sentence,
  // in place of going to the answer's address (Phil's call 8). The function checks the tick and the brokers switch on every call.
  //
  // Piece 8 (Home and Audit, plan 2026-12-15-commission-piece-8). Home (/home) is the first menu item and the one the tab opens
  // on, for any commission tick: For you, the current run at a glance and two charts by month, drawn by the function as SVG
  // (rect, line, text and title only, which the sanitiser keeps) with ce-chart-* classes and no colour of their own; the
  // tab's CSS colours them from tokens. By meter (/audit, with /audit-meter, one meter's page, under it) is the Audit group's
  // one item, opening with View. Nothing here writes, so there is no new action; an item with no page of its own opens Home.
  // The function checks the ticks and the home switch on every call.
  // Inlined into hub.html's script by build.py (the COMMISSION_JS include), so it uses the hub's token, me,
  // gen, where, TOOLS, ticks, el, $, say, explain, showSignIn, setCrumb, keepWhere, dvSanitise, CE_FINANCE_FILE,
  // PR_XLSX and CeFiles.
  const CE = (() => {
    const CE_ENDPOINT = "https://rlpnbwjppylhcpybpqim.supabase.co/functions/v1/commission-engine";
    // The function's pages (core.ts PAGE_PIECE). A link or form to any other address is not followed.
    const PAGES = new Set(["/runs", "/run", "/lines", "/line", "/exceptions", "/decisions", "/decision", "/decide", "/set-broker", "/choose-broker", "/resolve", "/availability", "/availability-month", "/build-job", "/load-job", "/finance", "/finance-check", "/finalise", "/not-paid", "/not-paid-record",
      "/invoices", "/invoice-generate", "/send-schedule", "/run-reopen",
      "/adhoc", "/adhoc-invoice", "/adhoc-not-paid", "/adhoc-schedule",
      "/billing", "/billing-record", "/billing-missing", "/billing-add", "/billing-changes", "/contracts", "/no-pay", "/no-pay-entry",
      "/home", "/audit", "/audit-meter"]);
    // A form that posts is an act call; its path names the action. /uplift, /check-billing, /not-paid-withdraw,
    // /invoice-files, /send-cancel, /send-retry, /send-mark, the ad-hoc paths but /adhoc-not-paid and /adhoc-schedule, and the
    // five broker paths are form actions only, never pages.
    const ACT = { "/decide": "decide", "/uplift": "enter_uplift", "/set-broker": "set_broker", "/choose-broker": "choose_broker", "/resolve": "resolve", "/build": "build", "/load": "load", "/finance-check": "finance_check", "/check-billing": "check_billing", "/finalise": "finalise",
      "/not-paid": "not_paid", "/not-paid-withdraw": "not_paid_withdraw",
      "/invoice-generate": "generate", "/invoice-files": "invoice_files", "/send-schedule": "schedule", "/send-cancel": "send_cancel", "/run-reopen": "reopen", "/send-retry": "send_retry", "/send-mark": "send_mark",
      "/adhoc-create": "adhoc_create", "/adhoc-not-paid": "adhoc_lines_add", "/adhoc-meter-add": "adhoc_meter_add", "/adhoc-line-set": "adhoc_line_set", "/adhoc-line-remove": "adhoc_line_remove", "/adhoc-suggest": "adhoc_suggest", "/adhoc-delete": "adhoc_delete", "/adhoc-ready": "adhoc_ready", "/adhoc-pdf": "adhoc_pdf", "/adhoc-schedule": "adhoc_schedule", "/adhoc-send-cancel": "adhoc_send_cancel", "/adhoc-send-retry": "adhoc_send_retry", "/adhoc-send-mark": "adhoc_send_mark", "/adhoc-withdraw": "adhoc_withdraw",
      "/billing-edit": "billing_edit", "/billing-create": "billing_create", "/no-pay-add": "no_pay_add", "/no-pay-change": "no_pay_change", "/no-pay-remove": "no_pay_remove" };
    // The side menu item each page sits under, and the page each item opens.
    const ITEM = { "/runs": "runs", "/run": "runs", "/lines": "lines", "/line": "lines", "/exceptions": "exceptions",
      "/decisions": "decisions", "/decision": "decisions", "/decide": "lines", "/set-broker": "exceptions",
      "/choose-broker": "exceptions", "/resolve": "exceptions", "/availability": "availability", "/availability-month": "availability",
      "/build-job": "availability", "/load-job": "availability", "/finance": "finance", "/finance-check": "finance", "/finalise": "finalise",
      "/not-paid": "not_paid", "/not-paid-record": "not_paid",
      "/invoices": "invoices", "/invoice-generate": "invoices", "/send-schedule": "invoices", "/run-reopen": "invoices",
      "/adhoc": "adhoc", "/adhoc-invoice": "adhoc", "/adhoc-not-paid": "adhoc", "/adhoc-schedule": "adhoc",
      "/billing": "billing", "/billing-record": "billing", "/billing-missing": "billing", "/billing-add": "billing", "/billing-changes": "billing_changes", "/contracts": "contracts", "/no-pay": "no_pay", "/no-pay-entry": "no_pay",
      "/home": "home", "/audit": "audit", "/audit-meter": "audit" };
    const START = { lines: "/lines", exceptions: "/exceptions", decisions: "/decisions", runs: "/runs", availability: "/availability", finance: "/finance", finalise: "/finalise", not_paid: "/not-paid", invoices: "/invoices", adhoc: "/adhoc",
      billing: "/billing", billing_changes: "/billing-changes", contracts: "/contracts", no_pay: "/no-pay",
      home: "/home", audit: "/audit" };
    // What the function counts as blank in a reason (pystr.ts BLANK_CHARACTERS, the laptop's
    // decisions.BLANK_CHARACTERS), and the laptop's sentence for a No without one (deciding.ts).
    const BLANK = " \u00a0\t\r\n";
    const NO_REASON = "Withholding payment needs a stated reason. This is the row that stops a broker being paid, and a blank reason is the one decision nobody can review later.";
    let ceGen = 0, hubGen = -1, root = null, parts = null, shown = null;
    // Piece 5: the rounds of Save the remaining files sent by this page since the page was opened, and whether the
    // submit on its way is one of them.
    let rounds = 0, pressing = false;
    // Piece 5: the downloads on their way. A round of Save the remaining files waits while one is, since its move
    // would drop the download's answer (still(n)) after "Preparing the file…" was shown.
    let fetching = 0;

    // ---------- the function. A signedOut answer ends the session as api() does.
    async function call(op, fields) {
      const t = token;
      let res, j;
      try {
        res = await fetch(CE_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op, token: t, ...fields }), signal: AbortSignal.timeout(30000) });
        j = await res.json();
      } catch { throw { message: "The server did not answer. Check your connection and try again.", unanswered: true }; }
      if (!j || typeof j !== "object") throw { message: "Unexpected answer from the server." };
      if (res.status === 401 && j.signedOut) { if (t && token === t) showSignIn("Your session has ended. Sign in again."); throw { signedOut: true, message: "Your session has ended. Sign in again." }; }
      if (!res.ok || !j.ok) throw { message: j.error || "Something went wrong." };
      return j;
    }
    const still = (n) => n === ceGen && hubGen === gen && !!me && !!root && root.isConnected;
    // A list of values under each name. No prototype, so a parameter called __proto__ is just a name.
    function addTo(query, k, v) { if (!query[k]) query[k] = []; query[k].push(v); }
    // A page address as the function takes it: one of PAGES, and every value of every parameter.
    function target(href) {
      let u;
      try { u = new URL(href, "https://ce.invalid"); } catch { return null; }
      if (u.origin !== "https://ce.invalid" || !PAGES.has(u.pathname)) return null;
      const query = Object.create(null);
      for (const [k, v] of u.searchParams) addTo(query, k, v);
      return { path: u.pathname, query };
    }
    // The act action a form's path names, or null: a bare path, compared exactly.
    function actionOf(href) {
      let u;
      try { u = new URL(href, "https://ce.invalid"); } catch { return null; }
      if (u.origin !== "https://ce.invalid" || u.search || u.hash || !Object.hasOwn(ACT, u.pathname)) return null;
      return ACT[u.pathname];
    }
    // A page as an address the function reads back (the dropdown's next), and as a key that is the
    // same however the parameters are ordered (is go the page shown?).
    function hrefOf(t) {
      const p = new URLSearchParams();
      for (const k of Object.keys(t.query)) for (const v of t.query[k]) p.append(k, v);
      const q = p.toString();
      return q ? t.path + "?" + q : t.path;
    }
    function keyOf(t) {
      const p = new URLSearchParams();
      for (const k of Object.keys(t.query).sort()) for (const v of t.query[k]) p.append(k, v);
      return t.path + "?" + p.toString();
    }
    // Blank as the function counts it: nothing left once the five characters are taken off both ends.
    function blank(v) {
      let a = 0, b = v.length;
      while (a < b && BLANK.includes(v[a])) a++;
      while (b > a && BLANK.includes(v[b - 1])) b--;
      return a === b;
    }

    // ---------- the tab: the heading, a message line, the page, the footer
    function build() {
      const msg = el("div", { class: "msg", role: "status", "aria-live": "polite", hidden: true });
      const body = el("section", { class: "ce-body" });
      const r = el("div", { id: "ce" }, el("h1", {}, "Commission ", el("em", { text: "Engine" })), msg, body,
        el("footer", { class: "ce-foot", text: "Data class: Red. Source: dyce-prod, the commission tables. Decisions, uplifts, brokers, resolutions, finance checks, approvals, Not paid records, invoices and their files, ad-hoc invoices and credits, billing records and no-pay list entries, send schedules and cancellations, reopens, retries and email outcomes you save here are written to dyce-prod straight away." }));
      parts = { msg, body };
      r.addEventListener("click", onClick);
      r.addEventListener("auxclick", (e) => { const a = e.target.closest("a"); if (a && body.contains(a)) e.preventDefault(); });
      r.addEventListener("submit", onSubmit);
      r.addEventListener("input", onInput);
      r.addEventListener("change", onChange);
      r.addEventListener("keydown", onKeydown);
      r.addEventListener("pointerdown", onPoint);
      r.addEventListener("mousedown", onPoint);
      return r;
    }

    function show(item, g) {
      hubGen = g; ceGen++;
      root = build(); $("main").append(root);
      go({ path: START[item] || START.home, query: Object.create(null) }, false);
    }

    // Asks for a page and draws it. moved: a link or form asked for it, so focus goes to its heading.
    // after (an act's answer): the sentence to show once the page is drawn, refused or not, and,
    // when the page is the one shown before, where it was (keep) and the row to focus (line).
    async function go(t, moved, after) {
      stopFollowing();
      // A page asked for by the person (a link, a get form, the menu), not an act's answer: its rounds start again.
      if (!after) rounds = 0;
      const n = ++ceGen;
      say(parts.msg, "Loading…"); root.setAttribute("aria-busy", "true");
      try {
        const r = await call("page", { path: t.path, query: t.query });
        if (!still(n)) return;
        say(parts.msg, after ? after.text : "", !!(after && after.refused));
        draw(r.page, t);
        if (after && after.keep) back(after.keep, after.line);
        else if (moved) {
          const h = parts.body.querySelector("h2");
          if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
          if (root.getBoundingClientRect().top < 0) root.scrollIntoView();
        }
        watch(t, Date.now());
        keepSaving(after);
      } catch (err) {
        if (still(n) && !(err && err.signedOut)) {
          // The page shown stays; after an act its controls are freed and its sentence is kept.
          if (after) free();
          say(parts.msg, after && after.text ? after.text + " " + explain(err) : explain(err), true);
          if (moved && parts.msg.getBoundingClientRect().top < 0) parts.msg.scrollIntoView();
        }
      } finally { if (still(n)) root.removeAttribute("aria-busy"); }
    }

    // The title names the page region; the page's own h2 is its heading.
    function draw(page, t) {
      const p = (page && typeof page === "object") ? page : {};
      const { body } = parts;
      body.textContent = "";
      body.setAttribute("aria-label", String(p.title ?? ""));
      body.append(dvSanitise(String(p.html ?? "")));
      shown = t;
      // A wide table scrolls in its own box rather than widening the page (Availability's grid comes in one).
      for (const t of [...body.querySelectorAll("table")]) {
        if (t.parentElement && t.parentElement.classList.contains("ce-scroll")) continue;
        const w = el("div", { class: "ce-scroll" }); t.replaceWith(w); w.append(t);
      }
      addDownloads(t);
      const cur = ITEM[t.path];
      for (const b of $("sidemenu").querySelectorAll("button[data-item]")) { if (b.dataset.item === cur) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }
      // A link or form that moved the page under another menu item (a line's run, a decision's
      // line): the line above the content and the last place follow it, as showTool would set them.
      if (cur !== where.item) {
        const tool = TOOLS.find((x) => x.id === "commission");
        const it = tool && tool.items.find((x) => x.id === cur);
        if (it) { keepWhere(tool, it); setCrumb(tool, it); }
      }
    }

    // ---------- acting: the act op, the controls held while it is on its way, and back where it was
    const controls = () => parts.body.querySelectorAll("input, select, button, textarea");
    // Every control on the page held, or freed. By the DOM: the sanitiser lets no disabled through.
    function hold() { for (const c of controls()) c.disabled = true; }
    function free() { for (const c of controls()) c.disabled = false; }
    // Where the page is: the window's scroll and each wide table's.
    function place() { return { y: window.scrollY, x: [...parts.body.querySelectorAll(".ce-scroll")].map((s) => s.scrollLeft) }; }
    function back(keep, line) {
      window.scrollTo(window.scrollX, keep.y);
      [...parts.body.querySelectorAll(".ce-scroll")].forEach((s, i) => { if (i < keep.x.length) s.scrollLeft = keep.x[i]; });
      const s = line ? parts.body.querySelector(`.ce-decide[data-line="${CSS.escape(line)}"] select`) : null;
      const h = parts.body.querySelector("h2");
      if (s) s.focus({ preventScroll: true });
      else if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
    // Sends one action. line: the row whose dropdown sent it, focused again when the page comes back.
    async function act(action, fields, line) {
      const from = shown;
      if (!from) return;
      stopFollowing();
      const n = ++ceGen;
      const keep = place();
      hold(); root.setAttribute("aria-busy", "true");
      say(parts.msg, "Saving…");
      let r;
      try {
        r = await call("act", { action, fields });
      } catch (err) {
        if (!still(n) || (err && err.signedOut)) return;
        // Refused: the sentence, and the page shown drawn again where it was.
        go(from, false, { text: explain(err), refused: true, keep, line });
        return;
      }
      if (!still(n)) return;
      const message = typeof r.message === "string" ? r.message : "";
      // A refused form that carries its page (a Brokers form, call 8): that page is drawn, with the sentence as the refused one,
      // so what was typed stays; nothing is asked for. Any other answer goes where it says, as below.
      if (r.refused === true && r.page && typeof r.page === "object") {
        const t = target(typeof r.go === "string" ? r.go : "") || from;
        say(parts.msg, message, true);
        draw(r.page, t);
        back(keep, null);
        root.removeAttribute("aria-busy");
        return;
      }
      const t = target(typeof r.go === "string" ? r.go : "") || from;
      // The page shown, or the form's own next on the same path: the function writes next as "this
      // page" with run=<month> first (exceptions.ts herePath), while the menu opened it with no query.
      const own = fields.next && fields.next.length ? target(fields.next[0]) : null;
      const same = keyOf(t) === keyOf(from) || (!!own && t.path === from.path && keyOf(own) === keyOf(t));
      go(t, !same, { text: message, keep: same ? keep : null, line: same ? line : null });
    }

    // The Lines grid's Decision dropdown (Phil Brook, 16/11/2026): a nameless select in a
    // .ce-decide holding the line (data-line) and the decision the page showed (data-seen, blank when
    // undecided). The value it was drawn with is the option drawn selected.
    const drawnValue = (s) => { const o = [...s.options].find((x) => x.defaultSelected); return o ? o.value : ""; };
    function decide(box, pay, reason) {
      const line = box.getAttribute("data-line") || "";
      act("decide", { seen: [line + ":" + (box.getAttribute("data-seen") || "")], decided_pay: [pay], reason: [reason], next: [hrefOf(shown)] }, line);
    }
    // Save (or Enter): Yes as it is; No with its reason, stopped here when the reason is blank.
    function save(box) {
      const s = box.querySelector("select");
      const i = box.querySelector(".ce-decide-reason input");
      if (!s || s.value === drawnValue(s)) return;
      if (s.value === "Yes") { decide(box, "Yes", ""); return; }
      if (s.value !== "No") return;
      const reason = i ? i.value : "";
      if (blank(reason)) { say(parts.msg, NO_REASON, true); if (i) i.focus(); return; }
      decide(box, "No", reason);
    }
    // How each select was last worked: "pointer" (mouse, pen or touch) or "key". Chrome and Edge on
    // Windows fire change on every arrow key on a closed select, so a keyboard user passing Yes on
    // the way to No must not write Yes (ruling, 16/11/2026). Unknown counts as the keyboard.
    const how = new WeakMap();
    function onPoint(e) {
      const s = e.target && e.target.closest ? e.target.closest("select") : null;
      if (s && parts && parts.body.contains(s)) how.set(s, "pointer");
    }
    // Yes picked with the mouse or touch is saved at once (Phil Brook, 16/11/2026). Yes reached from
    // the keyboard shows Save and waits for it (or Enter). No shows the reason box, focused, and
    // waits. The value it was drawn with puts the row back as drawn.
    function onChange(e) {
      const s = e.target;
      if (!parts || s.tagName !== "SELECT" || !parts.body.contains(s)) return;
      const box = s.closest(".ce-decide[data-ce-decide]");
      if (!box) return;
      const by = how.get(s);
      how.delete(s);
      const why = box.querySelector(".ce-decide-reason");
      const i = why ? why.querySelector("input") : null;
      if (i) i.hidden = false;
      if (s.value === drawnValue(s)) { if (why) why.hidden = true; return; }
      if (s.value === "No") {
        if (why) why.hidden = false;
        if (i) i.focus();
        return;
      }
      if (s.value !== "Yes") return;
      if (by === "pointer") { if (why) why.hidden = true; decide(box, "Yes", ""); return; }
      if (why) why.hidden = false;
      if (i) i.hidden = true;
    }
    // A key on a row's select marks it as worked from the keyboard; Enter there, or in the row's
    // reason box, saves the row. Enter never sends the bulk form the grid sits in.
    function onKeydown(e) {
      const i = e.target;
      if (!parts || !i.closest || !parts.body.contains(i)) return;
      const box = i.closest(".ce-decide[data-ce-decide]");
      if (!box) return;
      if (i.tagName === "SELECT") how.set(i, "key");
      if (e.key !== "Enter" || !(i.tagName === "SELECT" || i.closest(".ce-decide-reason"))) return;
      e.preventDefault();
      save(box);
    }

    // ---------- following a build or a load (piece 3)
    const POLL = { "/build-job": 3000, "/load-job": 10000 };
    const POLL_FOR = 15 * 60 * 1000;
    const STOPPED_CHECKING = "This page stopped checking after 15 minutes. Open it again to see where it is.";
    let follow = null, saving = null;
    function stopFollowing() { if (follow) clearTimeout(follow.timer); follow = null; if (saving) clearTimeout(saving); saving = null; }
    // After the page t is drawn: the next ask, if t is a job's page and the job is live. since is when
    // the person opened the page; the asks it leads to keep it.
    function watch(t, since) {
      stopFollowing();
      const every = POLL[t.path];
      if (!every || !parts || !parts.body.querySelector("[data-poll]")) return;
      const n = ceGen;
      follow = { timer: setTimeout(() => ask(t, n, since), every) };
    }
    // The page's focusable things, so focus can go back to the same one after a redraw.
    const focusable = () => [...parts.body.querySelectorAll("h2, a, button, input, select, textarea")];
    function focusedAt() { const a = document.activeElement; return a && parts.body.contains(a) ? focusable().indexOf(a) : -1; }
    function focusAt(i) {
      if (i < 0) return;
      const c = focusable()[i] || parts.body.querySelector("h2");
      if (!c) return;
      if (c.tagName === "H2") c.setAttribute("tabindex", "-1");
      c.focus({ preventScroll: true });
    }
    async function ask(t, n, since) {
      follow = null;
      if (!still(n)) return;
      if (Date.now() - since >= POLL_FOR) { say(parts.msg, STOPPED_CHECKING); return; }
      let r;
      try {
        r = await call("page", { path: t.path, query: t.query });
      } catch (err) {
        if (!still(n) || (err && err.signedOut)) return;
        // No answer: ask again at the next turn. A refusal ends the asks with its sentence.
        if (err && err.unanswered) { watch(t, since); return; }
        say(parts.msg, explain(err), true);
        return;
      }
      if (!still(n)) return;
      const keep = place(), f = focusedAt();
      draw(r.page, t);
      window.scrollTo(window.scrollX, keep.y);
      [...parts.body.querySelectorAll(".ce-scroll")].forEach((s, i) => { if (i < keep.x.length) s.scrollLeft = keep.x[i]; });
      focusAt(f);
      watch(t, since);
    }
    // A place outside the hub the page names (data-external-href): https on the Dyce SharePoint host,
    // or on github.com under Dyce-Energy-Ltd, with no user, password or port. Else null.
    function outside(v) {
      let u;
      try { u = new URL(v); } catch { return null; }
      if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
      if (u.hostname === "dyceenergy.sharepoint.com" || (u.hostname === "github.com" && u.pathname.startsWith("/Dyce-Energy-Ltd/"))) return u.href;
      return null;
    }

    // ---------- saving the invoice files by itself (piece 5, pre-flight ruling F10), and working out the ad-hoc
    // suggestions by itself (piece 6), through the same continue form
    const CONTINUE_MAX = 40;
    const CONTINUE_AFTER = 300;
    const STOPPED_SAVING = "This page stopped saving the files by itself after 40 rounds. Press Save the remaining files to go on.";
    const STOPPED_SUGGESTING = "This page stopped working out suggestions by itself after 40 rounds. Press Work out suggestions to go on.";
    // After a page draws: its data-ce-continue form submitted once more, CONTINUE_AFTER later, through onSubmit and
    // act() as a press would be. Not after a refused or unanswered round (after.refused), not while the message line
    // shows an error, and not past CONTINUE_MAX rounds since the page was opened. While a download is on its way the
    // round waits, CONTINUE_AFTER at a time, until its answer is in, and does not submit if that answer was a refusal.
    function keepSaving(after) {
      const f = parts.body.querySelector("form[data-ce-continue]");
      if (!f || (after && after.refused) || parts.msg.classList.contains("refused")) return;
      if (rounds >= CONTINUE_MAX) {
        const stopped = f.getAttribute("action") === "/adhoc-suggest" ? STOPPED_SUGGESTING : STOPPED_SAVING;
        say(parts.msg, [parts.msg.textContent, stopped].filter(Boolean).join(" "));
        return;
      }
      const n = ceGen;
      const press = () => {
        saving = null;
        if (!still(n) || !f.isConnected) return;
        if (fetching > 0) { saving = setTimeout(press, CONTINUE_AFTER); return; }
        // A download refused while this round waited: its sentence stays, as after a refused round.
        if (parts.msg.classList.contains("refused")) return;
        rounds++;
        pressing = true;
        try { f.requestSubmit(); } finally { pressing = false; }
      };
      saving = setTimeout(press, CONTINUE_AFTER);
    }

    // ---------- the downloads on Lines (piece 4)
    // line/change_list.html's note (PY 2.7), its first clause bold as the laptop has it.
    const FILE_NOTE_BOLD = "Both exports are of the whole run, not of the filter on screen";
    const FILE_NOTE_REST = ", and the Finance file carries every line the effective answer is Yes on: the human decision where there is one, else the rules'. It is a draft and needs a named person's check before any money moves.";
    // The month Lines shows a run for: the Month filter's option drawn selected, unless it is the
    // function's "(no run)" option (filterBox), whose words are not the bare month.
    function shownRun() {
      const s = parts.body.querySelector('form.ce-filter-box select[name="run"]');
      const o = s ? [...s.options].find((x) => x.defaultSelected) : null;
      return o && o.value && o.textContent === o.value ? o.value : null;
    }
    // Commission workbook and Finance file after Lines' totals, as the laptop's object tools sit over
    // its grid, for a run and a holder of the Finance file tick. The tick alone stands for the function's
    // Who.canDownload (the tick, and Phil or the approving switch): commission.finance_file is never
    // released at sign-off (spec 4.2; only commission.approve is), and the release guard on hub.grant
    // keeps an unreleased tick Phil's, so whoever holds it is Phil, who needs no switch. If it is ever
    // released this must also read the switch. The function's file op checks both on every call.
    function addDownloads(t) {
      if (t.path !== "/lines" || !ticks().includes(CE_FINANCE_FILE)) return;
      const run = shownRun(), at = parts.body.querySelector(".ce-totals");
      if (!run || !at) return;
      at.after(el("div", { class: "ce-files" },
        el("div", { class: "ce-files-acts" },
          el("button", { type: "button", "data-ce-file": "workbook", "data-run": run, text: "Commission workbook" }),
          el("button", { type: "button", "data-ce-file": "finance", "data-run": run, text: "Finance file" })),
        el("p", { class: "ce-note" }, el("b", { text: FILE_NOTE_BOLD }), FILE_NOTE_REST)));
    }
    // A file made in the page, offered to save, as Pricing's saveBytes: the link is made and dropped at once.
    function saveBytes(f) {
      const url = URL.createObjectURL(new Blob([f.bytes], { type: f.type }));
      const a = el("a", { href: url, download: f.name }); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    // Piece 5: the Invoices page's buttons, and the field each sends from its data- attribute; piece 6: the ad-hoc
    // document's PDF, which sends its document (data-adhoc) and no run.
    const FILE_ID = { invoice_pdf: "invoice", invoice_report: "invoice", invoice_eml: "message", adhoc_pdf: "adhoc" };
    // One download: the file op for the button's run (and, for an invoice file, its invoice or email; for the ad-hoc
    // PDF, its document alone), then the bytes saved. The page stays as it is; a refusal shows its sentence. An answer that arrives after a move is
    // dropped (ceGen is not bumped here, so the page shown is not dropped by it).
    async function download(b) {
      const kind = b.getAttribute("data-ce-file"), run = b.getAttribute("data-run");
      const idName = Object.hasOwn(FILE_ID, kind) ? FILE_ID[kind] : null;
      const runless = kind === "adhoc_pdf";
      if ((kind !== "workbook" && kind !== "finance" && !idName) || (!runless && !run)) return;
      const fields = runless ? { kind } : { kind, run };
      if (idName) {
        const id = b.getAttribute("data-" + idName);
        if (!id) return;
        fields[idName] = id;
      }
      const n = ceGen;
      const buttons = [...parts.body.querySelectorAll("button[data-ce-file]")];
      for (const x of buttons) x.disabled = true;
      say(parts.msg, "Preparing the file…");
      fetching++;
      try {
        const r = await call("file", fields);
        if (!still(n)) return;
        let f;
        try { f = CeFiles.fileFor(PR_XLSX, kind, r.file); } catch { throw { message: "Unexpected answer from the server." }; }
        saveBytes(f);
        say(parts.msg, "");
      } catch (err) {
        if (still(n) && !(err && err.signedOut)) say(parts.msg, explain(err), true);
      } finally {
        fetching--;
        if (still(n)) for (const x of buttons) x.disabled = false;
      }
    }

    // ---------- links, forms and the Broker list's search
    function onClick(e) {
      if (!parts) return;
      const b = e.target.closest("button[data-ce-save]");
      if (b && parts.body.contains(b)) { const box = b.closest(".ce-decide[data-ce-decide]"); if (box) save(box); return; }
      const fb = e.target.closest("button[data-ce-file]");
      if (fb && parts.body.contains(fb)) { download(fb); return; }
      const a = e.target.closest("a");
      if (!a || !parts.body.contains(a)) return;
      e.preventDefault();
      if (a.hasAttribute("data-external-href")) {
        const u = outside(a.getAttribute("data-external-href"));
        if (u) window.open(u, "_blank", "noopener");
        return;
      }
      const t = target(a.getAttribute("data-dv-href") || "");
      if (t) go(t, true);
    }
    // A form is read as the browser would send it, each ticked box and every repeat kept, with the
    // button that sent it (the bulk form's Yes or No). A get form asks for a page; a post form is an
    // act call. (Enter in a row's reason box is taken by onKeydown, so it never sends the bulk form.)
    function onSubmit(e) {
      const f = e.target;
      if (!parts || !parts.body.contains(f)) return;
      e.preventDefault();
      const fields = Object.create(null);
      for (const [k, v] of new FormData(f, e.submitter || null)) if (typeof v === "string") addTo(fields, k, v);
      const method = f.getAttribute("method");
      // The person pressing Save the remaining files themselves starts its rounds again.
      if (!pressing && f.hasAttribute("data-ce-continue")) rounds = 0;
      if (method === "post") {
        const action = actionOf(f.getAttribute("action") || "");
        if (action) act(action, fields, null);
        return;
      }
      const t = target(f.getAttribute("action") || "");
      if (!t || method !== "get") return;
      go({ path: t.path, query: fields }, true);
    }
    // As the laptop's filter box: typing hides the names that do not match and never hides or
    // unticks a ticked one. Nothing is asked of the function.
    function onInput(e) {
      const s = e.target;
      if (!parts || !s.classList || !s.classList.contains("ce-filter-search") || !parts.body.contains(s)) return;
      const box = s.closest(".ce-filter"); if (!box) return;
      const words = s.value.trim().toLowerCase();
      for (const c of box.querySelectorAll(".ce-filter-choice")) {
        const tick = c.querySelector('input[type="checkbox"]');
        c.hidden = !!words && !(tick && tick.checked) && !c.textContent.toLowerCase().includes(words);
      }
    }

    // On sign-out nothing from these pages stays: showSignIn has emptied #main and the side menu,
    // answers on their way are dropped, and a job's page is not asked for again.
    function reset() { stopFollowing(); ceGen++; root = null; parts = null; shown = null; rounds = 0; }
    return { show, reset };
  })();
