// A check of the Commission Engine tab in the preview hub (preview/hub.html, with
// tools/preview-stub.js). tests/test_build.py builds the preview, puts this file at the end of the
// page, opens it in a headless browser signed in through the stub (?as= in the address, the last
// place set to the tab's Runs) and reads the answer this writes into a pre element with the id
// "result". It is not part of any page the hub serves.
//
// ?as=admin: the tab sits after Dashboard Pool and Pricing, before DPF figures and DNA Admin; the side menu is Monthly run with
// Lines, Exceptions, Decisions and Runs; Runs draws its table and the wrong usage month's warning;
// a link opens a run and marks Runs in the menu; Lines draws its totals and filter box; the Broker
// search hides names that do not match and never a ticked one, asking nothing of the function;
// ticking two Outcome choices sends both (a repeated parameter); a line opens, the line above the
// content and the last place staying on Lines; the line's run link moves both, and the menu mark,
// to Runs; Exceptions draws its
// tiles and items, and the hostile broker name stays text; the Decisions filter and a decision; an
// answer that arrives after a later move is dropped; nothing but the hub's token and last place is
// stored and the address does not change; a refusal shows its sentence; sign-out empties the tab.
// Deciding (piece 2), as Admin Example, who holds Decide: the footer says what is written; the Lines
// dropdown sends Yes at once (the controls held by the DOM while it is on its way, the page redrawn
// where it was and focus back on the row's select), shows the reason for No without sending, hides
// it again at the first value, stops a blank reason with the laptop's sentence, saves with Save or
// Enter (the reason as typed, the bulk form around the grid not submitted), and a refusal shows its
// sentence and redraws the page in place; the bulk form sends the ticked lines and the button's Yes,
// and the Decide page's form posts every field as an act call; each Exceptions control (Pay, Hold
// refused, Enter uplift, Choose broker, Set broker refused then saved, Resolve) posts its form's
// fields under its action and the page goes where the answer says with its message as text.
// ?as=viewer: no commission tick, so no tab, and no commission page is asked for.
// ?as=ceview: View only, so Lines and Exceptions draw no decide control and nothing is sent.
// ?as=cedecide: Decide only, so the menu is Lines and Exceptions, and both open with their controls.
// Keyboard (ruling, 16/11/2026): a Yes reached by an arrow key waits for Save or Enter; a Yes picked
// with the mouse is sent at once; a save from the menu-opened Exceptions page keeps its place.
// Building (piece 3), as Admin Example, who holds Build: Availability sits last under Monthly run and
// draws its Build and Load buttons; its SharePoint folders open in a new tab without an opener and
// nothing else named outside the hub opens; Build goes to the build's page, which is asked for again
// every 3 seconds, silently, until the build has finished; Load goes to the load's page, asked for
// every 10 seconds until every load has ended, its GitHub run links opening outside; a refused Load
// shows its sentence and stays; Rebuild on Exceptions goes to a build that stays live, which is never
// asked for while an ask is on its way, is no longer asked for once the person leaves, and stops being
// asked for after 15 minutes. ?as=ceview sees Availability without Build or Load; ?as=cedecide has no
// Availability; ?as=cebuild (Build only) has Availability alone, and signing out stops a live build's
// page being asked for.
// Approving (piece 4), as Admin Example (Phil Brook before sign-off): Finance checks and Finalise sit
// under Monthly run between Decisions and Runs, each with the laptop's description as its title; Lines
// for a run carries Commission workbook and Finance file with the laptop's note; the workbook is saved
// through a Blob, as Pricing saves its files, and its cells read back with the page's SheetJS as the
// function sent them; a refused Finance file shows its sentence and saves nothing; an approved run's
// Finance file is saved byte for byte, its byte order mark kept. Finance checks opens the grid; a Check
// link opens the line's form; a check refused as stale (the line's decision moved while the form was
// open) shows the sentence, stays on the form and asks for the form again, so the form now pins the
// new decision and the next press records the check; a Query with no note is refused in place.
// Finalise's Re-check now posts check_billing; Review and finalise asks for the confirm panel as a page
// (a get form) and sends nothing; an Approve whose counts moved is refused in place; Approve posts
// finalise with the counts the panel showed. ?as=ceview sees Finance checks and Finalise read-only and
// no downloads; ?as=ceapprove (View, Finance check, Approve and Finance file: a preview convenience, as
// dyce-prod releases only Approve, so a colleague there never holds Finance check or Finance file)
// downloads, checks and approves; with &notyet=1 (approving not signed off) every approving page, act and download is refused
// with the not-yet sentence, though the menu items and buttons show (the function is the gate).
// Invoices and sending (piece 5), as Ivy Example (?as=ceinvoice: View and Invoices): Invoices is its own group after
// the Monthly run, with the laptop's description as its title, and opens the function's page for the newest run.
// A page carrying the function's data-ce-continue form (files still to save) has it submitted once more 300 ms
// after it draws, and the next page, with no such form, stops it; a refused round (409, the PDF that cannot be
// made) shows its sentence and is not sent again, though the page drawn again still carries the form; a run whose
// files never finish stops after CONTINUE_MAX (40) rounds and says so; a download refused while a round waits for it
// stops the round, so its sentence stays. The PDF, workbook and .eml buttons send the
// month and the invoice or the email to the file op and save the bytes under the function's name; a name outside
// the pattern is not saved. Retry and It didn't go post their forms; Schedule send's datetime-local box and
// Reopen's query box survive the sanitiser and post as the browser reads them; Generate goes through its confirm
// panel. Pages the check opens by address get a link added to the page, as the function would draw it.
// Ad-hoc invoices and credits (piece 6), as Ada Example (?as=ceadhoc: View and Ad-hoc): the menu is View's Monthly run, then
// Ad-hoc alone in the Invoices group, with its description as its title; it opens the function's Ad-hoc list from the stub,
// whose Status filter is a get form; a ready document's Download the PDF sends kind adhoc_pdf and the document (no run)
// and saves the bytes under the function's name; a draft whose meter line has no suggestion yet has its Work out
// suggestions form (data-ce-continue) pressed once by itself, and the next page, with no such form, stops it; a typed
// amount that is not a plain number is refused in place; Pick lines from Not paid posts the ticked line under
// adhoc_lines_add and goes back to the draft. ?as=admin sees Ad-hoc after Invoices.
// Brokers (piece 7), as Bri Example (?as=cebrokers: View and Brokers): the menu is View's Monthly run, then the Brokers group with
// Billing records, Billing changes, Contracts and No-pay list, each with the laptop's description as its title (every person
// who holds View has the group; the function draws the forms for the Brokers tick alone); Billing records opens the function's
// list and a record opens under it; Save changes posts billing_edit with the record, the pin and the five fields as typed; a VAT
// rate that is not a number is refused with the function's sentence, the form drawn again with the value as typed (an answer
// that is refused and carries a page draws that page, with the sentence, in place of going to its address: call 8), and a
// corrected form saves and goes back to the record; the No-pay list's Add form posts no_pay_add; an act answer with no page
// still goes where it says. ?as=ceview opens a record read-only, with no form that posts.
// Home and Audit (piece 8): Home is the first item, with no group heading, for anyone who holds a commission tick, and the
// item the tab opens on when the last place is not open to the person (?as=cedecide, ?as=cebuild) or names no item; the
// Audit group, after Brokers, holds By meter for View. As Admin Example, Home's For you lists the Finance, Finalise and
// Invoices items, each a link to its page, then the glance and both charts: the function's SVG survives the sanitiser
// (rect, line, text and title, no path), its columns are navy and the three outcomes the status tokens from the tab's CSS,
// nothing in a chart is magenta, and the legend and the figures table name each outcome. ?as=ceview (View only) sees
// "Nothing is waiting for you." with the same glance and charts; By meter lists the invented meters (an en dash where no
// line was found, blank for a line with no customer), a meter opens its page under By meter, month by month, and Back to
// By meter returns. ?as=cebuild (Build alone) sees Home with nothing waiting and no figures; ?as=cedecide has no By meter.
(() => {
  const PAGES = ["/runs", "/run", "/lines", "/line", "/exceptions", "/decisions", "/decision", "/decide", "/set-broker",
    "/choose-broker", "/resolve", "/availability", "/availability-month", "/build-job", "/load-job",
    "/finance", "/finance-check", "/finalise", "/not-paid", "/not-paid-record", "/invoices", "/invoice-generate", "/send-schedule", "/run-reopen",
    "/adhoc", "/adhoc-invoice", "/adhoc-not-paid", "/adhoc-schedule",
    "/billing", "/billing-record", "/billing-missing", "/billing-add", "/billing-changes", "/contracts", "/no-pay", "/no-pay-entry",
    "/home", "/audit", "/audit-meter"];
  const REFUSAL = "You do not have access to this. Ask Phil Brook to add it in DNA Admin.";
  const FOOT = "Data class: Red. Source: dyce-prod, the commission tables. Decisions, uplifts, brokers, resolutions, finance checks, approvals, Not paid records, invoices and their files, ad-hoc invoices and credits, billing records and no-pay list entries, send schedules and cancellations, reopens, retries and email outcomes you save here are written to dyce-prod straight away.";
  const NOT_YET = "This part of the Commission Engine is for Phil Brook only until he signs it off.";
  const WORKBOOK_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const FILE_NOTE = "Both exports are of the whole run, not of the filter on screen, and the Finance file carries every line the effective answer is Yes on: the human decision where there is one, else the rules'. It is a draft and needs a named person's check before any money moves.";
  const FINANCE_DESC = "Each line's commission recomputed from the source data and set against the run, worst difference first, for Finance to agree or query.";
  const FINALISE_DESC = "Shows whether the run can be approved, what is blocking it and where each item is fixed, and approves it when nothing is.";
  const MENU_RUN = ["Monthly run", "Lines", "Exceptions", "Decisions", "Finance checks", "Finalise", "Not paid", "Runs", "Availability"];
  // The first "Invoices" is the group's header, the second its Invoices item; Ad-hoc sits under the same header.
  // Brokers (piece 7) is the next group, opened by View or the Brokers tick, so every person who holds View has it.
  const MENU_BROKERS = ["Brokers", "Billing records", "Billing changes", "Contracts", "No-pay list"];
  // Home and Audit (piece 8): Home is the first item, with no group heading, for anyone who holds a commission tick; the Audit
  // group, after Brokers, holds By meter, opened by View.
  const MENU_AUDIT = ["Audit", "By meter"];
  const MENU_VIEW = ["Home", ...MENU_RUN, ...MENU_BROKERS, ...MENU_AUDIT];
  const MENU_INVOICES = ["Home", ...MENU_RUN, "Invoices", "Invoices", ...MENU_BROKERS, ...MENU_AUDIT];
  const MENU_ALL = ["Home", ...MENU_RUN, "Invoices", "Invoices", "Ad-hoc", ...MENU_BROKERS, ...MENU_AUDIT];
  const INVOICES_DESC = "The run's broker invoices and their total, set against the Finance file's payable total for the same run.";
  const NO_REASON = "Withholding payment needs a stated reason. This is the row that stops a broker being paid, and a blank reason is the one decision nobody can review later.";
  const HOSTILE = "<img src=x onerror=alert(1)>";
  const CRUMB = "Commission Engine / Monthly run / ";
  const q = new URLSearchParams(location.search);
  const as = q.get("as") || "admin";
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail: ok ? "" : String(detail ?? "") });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(f, tries) {
    for (let i = 0; i < (tries || 80); i++) { let v = null; try { v = f(); } catch { v = null; } if (v) return v; await sleep(50); }
    return null;
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const text = (s) => ($(s) ? $(s).textContent.trim() : "");
  const heading = () => text("#ce .ce-body h2");
  const menu = (id) => $(`#sidemenu button[data-item="${id}"]`);
  const current = () => ($("#sidemenu button[aria-current=page]") || {}).dataset;
  const pageCalls = () => window.__stub.calls.filter((c) => c.op === "page" && c.args && PAGES.includes(c.args.path));
  const lastCall = () => { const c = pageCalls(); return c.length ? c[c.length - 1] : null; };
  const link = (href) => $$("#ce .ce-body a").find((a) => a.getAttribute("data-dv-href") === href);
  const visible = (el) => !el.hidden && el.offsetParent !== null;
  const acts = () => window.__stub.calls.filter((c) => c.op === "act");
  const lastAct = () => { const a = acts(); return a.length ? a[a.length - 1] : null; };
  const msg = () => text("#ce > .msg");
  const ADMIN_EMAIL = "admin.example@dyce-energy.co.uk";
  const refused = () => $("#ce > .msg").classList.contains("refused");
  const sorted = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
  // Building (piece 3): the calls for one job's page, and how far apart they were asked for.
  const jobCalls = (path, id) => pageCalls().filter((c) => c.args.path === path && JSON.stringify(c.args.query) === JSON.stringify({ id: [id] }));
  const gaps = (cs) => cs.slice(1).map((c, i) => Math.round(c.at - cs[i].at));
  const heads = () => $$("#ce .ce-table thead th").map((th) => th.textContent.trim());
  const submitForm = (action, month) => {
    const f = $$(`#ce form[method="post"][action="${action}"]`).find((x) => (x.querySelector('input[name="month"]') || {}).value === month);
    if (f) f.querySelector('button[type="submit"]').click();
    return !!f;
  };
  function done() { const pre = document.createElement("pre"); pre.id = "result"; pre.textContent = JSON.stringify({ as, results }); document.body.append(pre); }

  async function admin() {
    if (!(await until(() => heading() === "Runs"))) { check("Runs is drawn", false, (text("#main") || document.body.textContent).slice(0, 300)); return; }
    // The tab and the side menu.
    const tabs = $$("#tabs button[data-tool]").map((b) => b.dataset.tool);
    check("the tab sits after Dashboard Pool and Pricing, before DPF figures and DNA Admin", tabs.indexOf("dashboard_pool") >= 0 && tabs.indexOf("dashboard_pool") < tabs.indexOf("pricing") && tabs.indexOf("pricing") + 1 === tabs.indexOf("commission") && tabs.indexOf("commission") + 1 === tabs.indexOf("dpf") && tabs.indexOf("dpf") < tabs.indexOf("dna_admin"), tabs.join(","));
    check("the tab is labelled and selected", text('#tabs button[data-tool="commission"]') === "Commission Engine" && $('#tabs button[data-tool="commission"]').getAttribute("aria-current") === "true");
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, then Monthly run: Lines, Exceptions, Decisions, Finance checks, Finalise, Not paid, Runs, Availability; then Invoices, Ad-hoc, Brokers and Audit", JSON.stringify(side) === JSON.stringify(MENU_ALL), JSON.stringify(side));
    check("Finance checks and Finalise carry the laptop's descriptions", menu("finance") && menu("finance").title === FINANCE_DESC && menu("finalise").title === FINALISE_DESC && !menu("lines").hasAttribute("title"));
    check("Runs is marked", current() && current().item === "runs");
    check("the heading is the tool's", text("#ce > h1") === "Commission Engine");

    // Runs: the table, the warning and the critical badge with its word.
    check("five runs", $$("#ce .ce-table tbody tr").length === 5 && text("#ce .ce-count") === "5 runs", text("#ce .ce-count"));
    check("the wrong usage month's warning", /^The Mar26 run records its usage month as 'February 2026', but a run's usage month is the run month itself/.test(text("#ce .ce-warning")), text("#ce .ce-warning"));
    const badge = $$("#ce .ce-badge").find((b) => b.textContent === "Should be March 2026");
    check("the badge carries its state and its word", badge && badge.classList.contains("ce-badge--critical"));
    check("each table scrolls in its own box", $$("#ce table").every((t) => t.parentElement.classList.contains("ce-scroll")));
    check("links carry no address", $$("#ce .ce-body a").every((a) => a.getAttribute("href") === "#"));

    // A run.
    link("/run?id=11111111-1111-4111-8111-111111111111").click();
    await until(() => heading() === "June26 revision 2");
    check("a link opens the run", heading() === "June26 revision 2", heading());
    check("the call carries the path and the id as a list", lastCall() && lastCall().args.path === "/run" && JSON.stringify(lastCall().args.query) === '{"id":["11111111-1111-4111-8111-111111111111"]}', JSON.stringify(lastCall()));
    check("focus goes to the page's heading", document.activeElement === $("#ce .ce-body h2"));
    check("Runs stays marked", current() && current().item === "runs");
    check("the line above the content says Runs", text("#crumb") === CRUMB + "Runs", text("#crumb"));
    check("the source files", /ID625 June 2026 example\.xlsx/.test(text("#ce .ce-body")));

    // Lines.
    menu("lines").click();
    await until(() => heading() === "Lines" && $("#ce .ce-filter-box"));
    check("Lines is drawn", heading() === "Lines" && current().item === "lines", heading());
    check("the totals bar's three tiles", JSON.stringify($$("#ce .ce-total-label").map((n) => n.textContent)) === JSON.stringify(["Run", "Selected by these filters", "Payable on this run"]));
    check("nineteen lines", text("#ce .ce-count") === "19 lines", text("#ce .ce-count"));
    check("the month is June26", $('#ce select[name="run"]').value === "June26");
    const brokerBox = $('#ce .ce-filter[data-key="broker"]');
    check("the Broker filter has its search", brokerBox && $(".ce-filter-search", brokerBox));
    if (brokerBox) {
      const search = $(".ce-filter-search", brokerBox);
      const choices = () => $$(".ce-filter-choice", brokerBox);
      const shown = () => choices().filter(visible).map((c) => c.textContent.trim());
      const before = window.__stub.calls.length;
      search.value = "neill"; search.dispatchEvent(new Event("input", { bubbles: true }));
      check("typing hides the names that do not match", JSON.stringify(shown()) === JSON.stringify(["O'Neill & Co"]), JSON.stringify(shown()));
      const example = choices().find((c) => c.textContent.trim() === "Example Brokers Ltd");
      example.querySelector("input").checked = true;
      search.value = "zzz"; search.dispatchEvent(new Event("input", { bubbles: true }));
      check("a ticked name is never hidden", JSON.stringify(shown()) === JSON.stringify(["Example Brokers Ltd"]), JSON.stringify(shown()));
      check("the search asks nothing of the function", window.__stub.calls.length === before);
      example.querySelector("input").checked = false;
      search.value = ""; search.dispatchEvent(new Event("input", { bubbles: true }));
      check("clearing the search shows every name", shown().length === choices().length && choices().length >= 4, shown().length + " of " + choices().length);
    }
    // Two Outcome choices: both sent, as a repeated parameter, with the month.
    for (const v of ["Yes", "Maybe"]) $(`#ce .ce-filter[data-key="outcome"] input[value="${v}"]`).click();
    $$("#ce .ce-filter-acts button").find((b) => b.textContent === "Apply").click();
    await until(() => /\(2\)/.test(text('#ce .ce-filter[data-key="outcome"] .ce-filter-title')));
    const sent = lastCall();
    check("both ticks are sent, with the month", sent && sent.args.path === "/lines" && JSON.stringify(sent.args.query.outcome) === '["Yes","Maybe"]' && JSON.stringify(sent.args.query.run) === '["June26"]', JSON.stringify(sent && sent.args));
    check("the filter shows its count", /Outcome \(2\)/.test(text('#ce .ce-filter[data-key="outcome"] .ce-filter-title')), text('#ce .ce-filter[data-key="outcome"] .ce-filter-title'));
    check("both stay ticked", $$('#ce .ce-filter[data-key="outcome"] input:checked').map((i) => i.value).join(",") === "Yes,Maybe");
    // A line.
    link("/line?id=501").click();
    await until(() => heading() === "yu YU-9100000001-2026-06");
    check("a line opens", heading() === "yu YU-9100000001-2026-06" && current().item === "lines", heading());
    check("the line above the content stays on Lines", text("#crumb") === CRUMB + "Lines", text("#crumb"));
    check("the last place stays on Lines", localStorage.getItem("dyce.hub.where") === JSON.stringify({ tool: "commission", item: "lines" }), localStorage.getItem("dyce.hub.where"));
    // The line's run: a link that moves the page under another menu item.
    link("/run?id=11111111-1111-4111-8111-111111111111").click();
    await until(() => heading() === "June26 revision 2");
    check("the line's run link marks Runs", heading() === "June26 revision 2" && current() && current().item === "runs", heading());
    check("the line above the content follows to Runs", text("#crumb") === CRUMB + "Runs", text("#crumb"));
    check("the last place follows to Runs", localStorage.getItem("dyce.hub.where") === JSON.stringify({ tool: "commission", item: "runs" }), localStorage.getItem("dyce.hub.where"));

    // Exceptions.
    menu("exceptions").click();
    await until(() => heading() === "June26 exceptions");
    check("Exceptions is drawn", heading() === "June26 exceptions" && current().item === "exceptions", heading());
    check("the tiles", $$("#ce .ce-tile").length === 7 && text("#ce .ce-tile .ce-fig") === "5/17", $$("#ce .ce-tile").length + " " + text("#ce .ce-tile .ce-fig"));
    check("the items, drawn open", $$("#ce .ce-item").length > 10 && $$("#ce .ce-item-body").length === $$("#ce .ce-item").length);
    check("the Kind filter comes first", ($("#ce .ce-filter") || { dataset: {} }).dataset.key === "kind");
    check("the hostile broker name is text", !$("#ce img") && /<img src=x onerror=alert\(1\)>/.test(text("#ce .ce-body")));

    // Decisions: the filter and a decision.
    menu("decisions").click();
    await until(() => heading() === "Decisions");
    check("Decisions is drawn", heading() === "Decisions" && text("#ce .ce-count") === "4 decisions", text("#ce .ce-count"));
    $('#ce select[name="decided_pay"]').value = "Yes";
    $$("#ce .ce-filters button").find((b) => b.textContent === "Filter").click();
    await until(() => text("#ce .ce-count") === "2 decisions");
    check("the Decisions filter", text("#ce .ce-count") === "2 decisions" && JSON.stringify(lastCall().args.query) === '{"decided_pay":["Yes"]}', JSON.stringify(lastCall().args));
    link("/decision?id=7003").click();
    await until(() => heading() === "Decision 7003");
    check("a decision opens", heading() === "Decision 7003" && current().item === "decisions", heading());

    await decider();
    await building();
    await approving(ADMIN_EMAIL);
    await home(["15/15 Recomputable lines on June26 with no finance check", "1 June26 is ready to finalise", "1 Approved run waiting for its invoices"],
      ["/finance?run=June26", "/finalise?run=June26", "/invoices?run=May26"]);
    link("/finance?run=June26").click();
    await until(() => heading() === "Finance checks: June26" && settled());
    check("a For you link opens its page under that page's item", heading() === "Finance checks: June26" && current().item === "finance", heading());
    await byMeter();

    // An answer that arrives after a later move is dropped.
    window.__stub.delay.page = 1500;
    menu("lines").click();
    await sleep(100);
    window.__stub.delay.page = 0;
    menu("runs").click();
    await sleep(2200);
    check("a late answer is dropped", heading() === "Runs" && current().item === "runs", heading());

    // Storage and the address.
    const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    check("only the hub's token and last place are stored", JSON.stringify(keys.sort()) === JSON.stringify(["dyce.hub.token", "dyce.hub.where"]), keys.join(","));
    check("the last place is the tool and item only", localStorage.getItem("dyce.hub.where") === JSON.stringify({ tool: "commission", item: "runs" }), localStorage.getItem("dyce.hub.where"));
    check("nothing in sessionStorage", sessionStorage.length === 0);
    check("the address is unchanged", location.hash === "");

    // A refusal: the tick removed on the server side.
    window.__stub.untick("commission.view");
    menu("decisions").click();
    await until(() => $("#ce > .msg.refused"));
    check("a refusal shows its sentence", text("#ce > .msg") === REFUSAL && $("#ce > .msg").classList.contains("refused"), text("#ce > .msg"));

    // Sign-out empties the tab.
    $("#signOutBtn").click();
    await sleep(300);
    check("sign-out empties the tab", !$("#ce") && $$("#tabs button[data-tool]").length === 0 && $("#sidemenu").childElementCount === 0 && $("#app").hidden && $("#crumb").hidden);
  }

  async function decider() {
    check("the footer says what is written", text("#ce .ce-foot") === FOOT, text("#ce .ce-foot"));
    const row = (line) => $(`#ce .ce-decide[data-line="${line}"]`);
    const select = (line) => $("select", row(line));
    const reason = (line) => $(".ce-decide-reason", row(line));
    // A choice made with the mouse (pointerdown and mousedown on the select first), and one made
    // from the keyboard (an arrow key's keydown first, as Chrome and Edge fire change per arrow).
    const pick = (line, v) => {
      const s = select(line);
      s.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); s.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      s.value = v; s.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const key = (line, v) => {
      const s = select(line);
      s.focus();
      s.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
      s.value = v; s.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const idle = () => !$("#ce").getAttribute("aria-busy");
    const controls = () => $$("#ce .ce-body select, #ce .ce-body input, #ce .ce-body button");

    menu("lines").click();
    await until(() => heading() === "Lines" && row("501"));
    check("each line of an open run has the dropdown", $$("#ce .ce-decide").length === 19, $$("#ce .ce-decide").length);
    check("the dropdown and its reason box carry no name", $$("#ce .ce-decide select, #ce .ce-decide input").every((c) => !c.name));
    check("an undecided line starts at Undecided, a decided one at its decision", select("501").value === "" && select("503").value === "Yes" && select("513").value === "No");
    check("the reason box starts hidden", $$("#ce .ce-decide-reason").every((r) => r.hidden));
    check("the grid sits in the bulk form", !!$("#ce form.ce-bulk") && $$('#ce form.ce-bulk input[name="line"]').length === 19);

    // Yes on an undecided line: sent at once, the controls held by the DOM while it is on its way.
    select("501").scrollIntoView({ block: "center" });
    const y = window.scrollY;
    window.__stub.delay.decide = 700;
    let n = acts().length;
    pick("501", "Yes");
    await until(() => acts().length > n);
    check("the controls are held while the call is on its way", controls().length > 20 && controls().every((c) => c.disabled), controls().filter((c) => !c.disabled).length);
    check("Yes sends decide with the line and the head it showed, at once", lastAct() && lastAct().action === "decide" &&
      JSON.stringify(lastAct().args.fields) === JSON.stringify({ seen: ["501:"], decided_pay: ["Yes"], reason: [""], next: ["/lines"] }), JSON.stringify(lastAct()));
    await until(() => msg() === "1 line marked Yes." && !$("#ce").getAttribute("aria-busy"));
    delete window.__stub.delay.decide;
    check("the answer's message is shown", msg() === "1 line marked Yes." && !refused(), msg());
    check("the page it went to was asked for", lastCall().args.path === "/lines" && JSON.stringify(lastCall().args.query) === "{}", JSON.stringify(lastCall()));
    check("the page is redrawn where it was", y > 0 && Math.abs(window.scrollY - y) <= 2, y + " then " + window.scrollY);
    check("focus goes back to the row's select", document.activeElement === select("501"), document.activeElement && document.activeElement.outerHTML.slice(0, 80));
    check("the controls are free again", controls().every((c) => !c.disabled));

    // From the keyboard (ruling, 16/11/2026): Yes waits for Save or Enter, so arrowing past Yes
    // on the way to No writes nothing.
    n = acts().length;
    key("504", "Yes");
    check("Yes from the keyboard sends nothing and shows Save, without the reason box", acts().length === n &&
      !reason("504").hidden && $("input", reason("504")).hidden && visible($("button[data-ce-save]", reason("504"))));
    check("focus stays on the select", document.activeElement === select("504"));
    key("504", "");
    check("back to the first value hides Save again", reason("504").hidden && acts().length === n);
    key("504", "Yes");
    const onSelect = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    select("504").dispatchEvent(onSelect);
    await until(() => acts().length > n);
    check("Enter on the select saves the keyboard's Yes", onSelect.defaultPrevented && lastAct() &&
      JSON.stringify(lastAct().args.fields) === JSON.stringify({ seen: ["504:"], decided_pay: ["Yes"], reason: [""], next: ["/lines"] }), JSON.stringify(lastAct() && lastAct().args));
    await until(() => idle() && msg() === "1 line marked Yes.");
    n = acts().length;
    key("514", "Yes");
    check("Yes from the keyboard waits", acts().length === n);
    $("button[data-ce-save]", reason("514")).click();
    await until(() => acts().length > n);
    check("Save sends the keyboard's Yes", JSON.stringify(lastAct().args.fields) === JSON.stringify({ seen: ["514:"], decided_pay: ["Yes"], reason: [""], next: ["/lines"] }), JSON.stringify(lastAct().args));
    await until(() => idle() && msg() === "1 line marked Yes.");
    n = acts().length;
    key("502", "No");
    check("No from the keyboard shows the reason box and focuses it, sending nothing", !reason("502").hidden && !$("input", reason("502")).hidden &&
      document.activeElement === $("input", reason("502")) && acts().length === n);
    key("502", "");
    check("and the first value hides it", reason("502").hidden && acts().length === n);

    // No: the reason box, and nothing sent until it is saved.
    n = acts().length;
    pick("502", "No");
    check("No shows the reason box and focuses it, sending nothing", !reason("502").hidden && document.activeElement === $("input", reason("502")) && acts().length === n);
    pick("502", "");
    check("back to the first value hides the reason box", reason("502").hidden && acts().length === n);
    pick("502", "No");
    $("input", reason("502")).value = " \u00a0\t\r\n";
    $("button[data-ce-save]", reason("502")).click();
    await sleep(200);
    check("a blank reason is stopped in the page with the laptop's sentence", msg() === NO_REASON && refused() && acts().length === n, msg());
    // Enter in the reason box saves the row. Its keydown is prevented, which is what keeps the
    // browser from submitting the bulk form the grid sits in (implicit submission).
    const pagesBefore = pageCalls().length;
    const typed = "Not due " + HOSTILE + " & \"quoted\"";
    $("input", reason("502")).value = typed;
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    $("input", reason("502")).dispatchEvent(enter);
    await until(() => acts().length > n);
    check("Enter is taken from the bulk form: its keydown is prevented and no page is asked for", enter.defaultPrevented && pageCalls().length === pagesBefore);
    check("Enter saves No with the reason as typed", enter.defaultPrevented && lastAct() &&
      JSON.stringify(lastAct().args.fields) === JSON.stringify({ seen: ["502:"], decided_pay: ["No"], reason: [typed], next: ["/lines"] }), JSON.stringify(lastAct() && lastAct().args));
    await until(() => msg() === "1 line marked No.");
    check("No is saved, and nothing typed became markup", msg() === "1 line marked No." && !$("#ce img"), msg());

    // A decided line: No with Save carries the head the page showed.
    n = acts().length;
    pick("503", "No");
    $("input", reason("503")).value = "Paid in error last month";
    $("button[data-ce-save]", reason("503")).click();
    await until(() => acts().length > n);
    check("Save sends No with the decided line's head", JSON.stringify(lastAct().args.fields) === JSON.stringify({ seen: ["503:7001"], decided_pay: ["No"], reason: ["Paid in error last month"], next: ["/lines"] }), JSON.stringify(lastAct().args));
    await until(() => msg() === "1 line marked No.");

    // A refusal: the sentence, and the page drawn again in place.
    select("512").scrollIntoView({ block: "center" });
    const y2 = window.scrollY;
    const asked = pageCalls().length;
    pick("512", "Yes");
    await until(() => refused() && pageCalls().length > asked && !$("#ce").getAttribute("aria-busy"));
    check("a refusal shows its sentence", /^Nothing was written\. 1 line changed since this page was rendered/.test(msg()) && refused(), msg());
    check("a refusal redraws the page in place", pageCalls().length === asked + 1 && select("512").value === "" && Math.abs(window.scrollY - y2) <= 2, window.scrollY + " vs " + y2);

    // Bulk: the ticked lines and the button pressed, then the Decide page's form as an act call.
    for (const v of ["501", "502"]) $(`#ce form.ce-bulk input[name="line"][value="${v}"]`).click();
    $('#ce form.ce-bulk button[name="pay"][value="Yes"]').click();
    await until(() => heading() === "Decide 2 lines");
    const bulk = lastCall();
    check("the bulk form sends the ticked lines and the button's value", bulk && bulk.args.path === "/decide" &&
      JSON.stringify((bulk.args.query.line || []).slice().sort()) === '["501","502"]' && JSON.stringify(bulk.args.query.pay) === '["Yes"]' && JSON.stringify(bulk.args.query.run) === '["June26"]', JSON.stringify(bulk && bulk.args));
    check("the Decide page sits under Lines", current() && current().item === "lines");
    n = acts().length;
    $('#ce form[action="/decide"] input[name="reason"]').value = "Checked against the deals";
    $$('#ce form[action="/decide"] button').find((b) => b.textContent === "Confirm 2 lines").click();
    await until(() => acts().length > n);
    check("the Decide form posts every field as decide", lastAct().action === "decide" && sorted(lastAct().args.fields) === sorted({
      seen: ["501:,502:"], next: ["/lines?run=June26&page=1"], run: ["June26"], decided_pay: ["Yes"], reason: ["Checked against the deals"] }), JSON.stringify(lastAct().args));
    await until(() => heading() === "Lines" && msg() === "2 lines marked Yes.");
    check("after it the page goes to the answer's address with its message", heading() === "Lines" && msg() === "2 lines marked Yes." &&
      JSON.stringify(lastCall().args.query) === '{"run":["June26"],"page":["1"]}', JSON.stringify(lastCall().args));

    // Exceptions.
    menu("exceptions").click();
    await until(() => heading() === "June26 exceptions" && $('#ce form[action="/uplift"]'));
    const postForm = (action, field, value) => $$(`#ce form[method="post"][action="${action}"]`).find((f) =>
      !field || (f.querySelector(`input[type="hidden"][name="${field}"]`) || {}).value === value);
    const submitIn = (f) => f.querySelector('button[type="submit"]').click();
    // Pay.
    n = acts().length;
    let f = $$('#ce form[action="/decide"]').find((x) => x.querySelector('input[name="seen"]').value === "505:" && x.querySelector('input[name="decided_pay"]').value === "Yes");
    // The menu opened /exceptions with no query; the form's next is "this page" with run= first.
    check("Exceptions was opened from the menu, with no query", JSON.stringify(lastCall().args.query) === "{}", JSON.stringify(lastCall().args));
    f.scrollIntoView({ block: "center" });
    const yPay = window.scrollY;
    submitIn(f);
    await until(() => acts().length > n);
    check("Pay posts the item's form as decide", lastAct().action === "decide" && sorted(lastAct().args.fields) === sorted({
      seen: ["505:"], decided_pay: ["Yes"], next: ["/exceptions?run=June26"], reason: ["Paid from the deal that is this contract."] }), JSON.stringify(lastAct().args));
    await until(() => idle() && msg() === "1 line marked Yes." && heading() === "June26 exceptions");
    check("then the exceptions page, with the message", msg() === "1 line marked Yes." && JSON.stringify(lastCall().args.query) === '{"run":["June26"]}', msg());
    check("a save from the menu-opened Exceptions page keeps its place", yPay > 0 && Math.abs(window.scrollY - yPay) <= 2, yPay + " then " + window.scrollY);
    // A Pay refused: the sentence, the page in place.
    n = acts().length;
    f = $$('#ce form[action="/decide"]').find((x) => x.querySelector('input[name="seen"]').value === "512:" && x.querySelector('input[name="decided_pay"]').value === "Yes");
    f.scrollIntoView({ block: "center" });
    const y3 = window.scrollY;
    submitIn(f);
    await until(() => acts().length > n && refused() && !$("#ce").getAttribute("aria-busy"));
    check("a refused Pay keeps the page where it was", /^Nothing was written/.test(msg()) && Math.abs(window.scrollY - y3) <= 2, window.scrollY + " vs " + y3);
    // Enter uplift.
    n = acts().length;
    f = postForm("/uplift", "line", "509");
    f.querySelector('input[name="ur"]').value = "1.5";
    f.querySelector('input[name="evidence"]').value = "signed contract, page 2";
    submitIn(f);
    await until(() => acts().length > n);
    check("Enter uplift posts its form as enter_uplift", lastAct().action === "enter_uplift" && sorted(lastAct().args.fields) === sorted({
      line: ["509"], next: ["/exceptions?run=June26"], run: ["June26"], ur: ["1.5"], sc: [""], evidence: ["signed contract, page 2"] }), JSON.stringify(lastAct().args));
    await until(() => /^Uplift saved: 1\.5p per kWh/.test(msg()));
    check("its message", /^Uplift saved: 1\.5p per kWh and 0p per day\./.test(msg()) && !refused(), msg());
    // Choose broker.
    n = acts().length;
    submitIn(postForm("/choose-broker", "exception", "9001"));
    await until(() => acts().length > n);
    check("Choose broker posts its form as choose_broker", lastAct().action === "choose_broker" && sorted(lastAct().args.fields) === sorted({
      exception: ["9001"], next: ["/exceptions?run=June26"], run: ["June26"], broker: ["12"], reason: ["Chosen on the exceptions page: this broker sold the contract."] }), JSON.stringify(lastAct().args));
    await until(() => /^Broker recorded for this contract/.test(msg()));
    check("its message", /^Broker recorded for this contract, and 1 exception resolved\./.test(msg()), msg());
    // Set broker: the page, a refusal naming the hostile broker as text, then saved.
    link("/set-broker?exception=9005&next=%2Fexceptions%3Frun%3DJune26").click();
    await until(() => heading() === "Set the broker for a contract");
    check("Set broker opens its page under Exceptions", heading() === "Set the broker for a contract" && current().item === "exceptions", heading());
    n = acts().length;
    f = postForm("/set-broker");
    f.querySelector('select[name="broker"]').value = "44";
    f.querySelector('input[name="reason"]').value = "On the signed contract";
    submitIn(f);
    await until(() => acts().length > n && refused() && !$("#ce").getAttribute("aria-busy"));
    check("Set broker posts its form as set_broker", lastAct().action === "set_broker" && sorted(lastAct().args.fields) === sorted({
      exception: ["9005"], next: ["/exceptions?run=June26"], run: ["June26"], broker: ["44"], reason: ["On the signed contract"] }), JSON.stringify(lastAct().args));
    check("a refusal naming a hostile broker shows it as text and stays on the page", msg() === "That contract already has a broker: " + HOSTILE + " (44). Nothing was written. If that broker is right, resolve the exception with a note." &&
      !$("#ce img") && heading() === "Set the broker for a contract", msg());
    n = acts().length;
    f = postForm("/set-broker");
    f.querySelector('select[name="broker"]').value = "12";
    f.querySelector('input[name="reason"]').value = "On the signed contract";
    submitIn(f);
    await until(() => acts().length > n && heading() === "June26 exceptions" && /^Broker set for this contract/.test(msg()));
    check("saved, the page goes back to the exceptions with the message", heading() === "June26 exceptions" && /^Broker set for this contract and the exception resolved\./.test(msg()), msg());
    // Resolve.
    link("/resolve?id=9001&next=%2Fexceptions%3Frun%3DJune26").click();
    await until(() => heading() === "Resolve 1 exception");
    check("Resolve opens its page under Exceptions", heading() === "Resolve 1 exception" && current().item === "exceptions", heading());
    n = acts().length;
    f = postForm("/resolve");
    f.querySelector('input[name="resolution"]').value = "Checked with the broker";
    submitIn(f);
    await until(() => acts().length > n);
    check("Resolve posts its form as resolve", lastAct().action === "resolve" && sorted(lastAct().args.fields) === sorted({
      ids: ["9001"], next: ["/exceptions?run=June26"], run: ["June26"], resolution: ["Checked with the broker"] }), JSON.stringify(lastAct().args));
    await until(() => heading() === "June26 exceptions" && msg() === "1 exception marked resolved.");
    check("then the exceptions page, with the message", heading() === "June26 exceptions" && msg() === "1 exception marked resolved.", msg());
    check("every act call was answered by the stub", acts().every((c) => c.status === 200 || c.status === 409), JSON.stringify(acts().map((c) => c.status)));
  }


  async function building() {
    const opened = [];
    window.open = function () { opened.push([...arguments]); return null; };
    menu("availability").click();
    await until(() => heading() === "Month availability");
    check("Availability opens under Monthly run", heading() === "Month availability" && current() && current().item === "availability" && text("#crumb") === CRUMB + "Availability", heading() + " / " + text("#crumb"));
    check("the call carries the path and no query", lastCall().args.path === "/availability" && JSON.stringify(lastCall().args.query) === "{}", JSON.stringify(lastCall().args));
    check("its grid has the Build and Load columns", heads().includes("Build") && heads().includes("Load"), heads().join(","));
    check("its grid scrolls in one box, not two", $$("#ce .ce-scroll .ce-scroll").length === 0 && $$("#ce table").every((t) => t.parentElement.classList.contains("ce-scroll")));
    check("the page itself does not scroll sideways", document.documentElement.scrollWidth <= document.documentElement.clientWidth, document.documentElement.scrollWidth + " > " + document.documentElement.clientWidth);
    const off = $$("#ce .ce-button--off");
    check("a month that cannot be built shows Build greyed, with its reason as a title and as text", off.length > 0 && off.every((b) => b.title && b.nextElementSibling && b.nextElementSibling.classList.contains("ce-visually-hidden")) && !$("#ce [disabled]"));
    check("each mark carries its word as text", $$("#ce .ce-mark").length > 20 && $$("#ce .ce-mark-cell .ce-mark").every((m) => /^(Available|Missing|Check)$/.test(m.textContent)));
    // Outside links: a SharePoint folder opens in a new tab with no opener; nothing else does.
    const sp = $$("#ce .ce-body a[data-external-href]")[0];
    const asked = window.__stub.calls.length;
    if (sp) sp.click();
    check("a SharePoint folder opens in a new tab without an opener", sp && opened.length === 1 && opened[0][0] === sp.getAttribute("data-external-href") && opened[0][1] === "_blank" && opened[0][2] === "noopener", JSON.stringify(opened));
    check("and the page stays, asking nothing", heading() === "Month availability" && window.__stub.calls.length === asked);
    const host = $("#ce .ce-body section");
    for (const bad of ["http://dyceenergy.sharepoint.com/sites/x", "https://github.com.evil.example/Dyce-Energy-Ltd/x", "https://evil.example/",
      "javascript:alert(1)", "https://github.com/someone-else/x/actions/runs/1", "https://user@dyceenergy.sharepoint.com/sites/x",
      "//dyceenergy.sharepoint.com/sites/x", "https://dyceenergy.sharepoint.com:8443/sites/x", "data:text/html,x", ""]) {
      const a = document.createElement("a"); a.setAttribute("href", "#"); a.setAttribute("data-external-href", bad); a.textContent = "x";
      host.append(a); a.click(); a.remove();
    }
    check("any other place named outside the hub is not opened", opened.length === 1, JSON.stringify(opened));

    // Build: the job's page, asked for every 3 seconds until the build has finished, silently.
    let n = acts().length;
    check("June26 can be built", submitForm("/build", "June26"));
    await until(() => heading() === "Build June26");
    check("Build posts the build action with its month", acts().length === n + 1 && lastAct().action === "build" && JSON.stringify(lastAct().args.fields) === '{"month":["June26"]}', JSON.stringify(lastAct()));
    await until(() => msg() === "Build started.");
    check("then the build's page, with the answer's message, under Availability", heading() === "Build June26" && msg() === "Build started." && current().item === "availability", msg());
    check("the live build's page carries the poll marker", !!$("#ce .ce-build-job[data-poll]"));
    const seen = [];
    const watcher = new MutationObserver(() => seen.push(msg() + "|" + $("#ce > .msg").hidden));
    watcher.observe($("#ce > .msg"), { childList: true, characterData: true, subtree: true, attributes: true });
    let busy = false;
    const busyWatch = new MutationObserver(() => { if ($("#ce").getAttribute("aria-busy")) busy = true; });
    busyWatch.observe($("#ce"), { attributes: true, attributeFilter: ["aria-busy"] });
    await until(() => !$("#ce .ce-build-job[data-poll]"), 400);
    const b41 = jobCalls("/build-job", "41");
    check("the build's page is asked for again every 3 seconds until it has finished", b41.length === 4 && gaps(b41).every((g) => g >= 2900 && g < 4500), b41.length + " calls, gaps " + gaps(b41).join(","));
    check("each step drawn in turn", heading() === "Build June26" && /Finished/.test(text("#ce .ce-build-job-table")) && !!link("/lines?run=June26"), text("#ce .ce-build-job-table"));
    await sleep(4000);
    check("and is not asked for once it has finished", jobCalls("/build-job", "41").length === 4, jobCalls("/build-job", "41").length);
    watcher.disconnect(); busyWatch.disconnect();
    check("the asks are silent: the message line and the busy mark never change", seen.length === 0 && !busy && msg() === "Build started.", JSON.stringify(seen) + " busy " + busy);

    // Load: the load's page, asked for every 10 seconds until every load has ended.
    menu("availability").click();
    await until(() => heading() === "Month availability");
    check("June26 can be loaded", submitForm("/load", "June26"));
    await until(() => heading() === "Load June26" && !$("#ce").getAttribute("aria-busy"));
    check("Load posts the load action with its month", lastAct().action === "load" && JSON.stringify(lastAct().args.fields) === '{"month":["June26"]}', JSON.stringify(lastAct()));
    check("then the load's page, with no message, carrying the poll marker", heading() === "Load June26" && msg() === "" && !!$("#ce .ce-load-job[data-poll]"), msg());
    await until(() => !$("#ce .ce-load-job[data-poll]"), 800);
    const l7 = jobCalls("/load-job", "7");
    check("the load's page is asked for again every 10 seconds until every load has ended", l7.length === 3 && gaps(l7).every((g) => g >= 9900 && g < 11500), l7.length + " calls, gaps " + gaps(l7).join(","));
    // One load since dyce-spine #300 (Load starts the ID625 load only, not the HubSpot load).
    check("the ended load, and the month rechecked", /Rechecked June 2026/.test(text("#ce .ce-body")) && $$("#ce .ce-load-job a[data-external-href]").length === 1, text("#ce .ce-body").slice(0, 300));
    const run = $("#ce .ce-load-job a[data-external-href]");
    if (run) run.click();
    check("a GitHub run opens in a new tab without an opener", opened.length === 2 && /^https:\/\/github\.com\/Dyce-Energy-Ltd\/[\w.-]+\/actions\/runs\/\d+$/.test(opened[1][0]) && opened[1][2] === "noopener", JSON.stringify(opened[1]));
    // A refused Load: the sentence, and the page stays.
    menu("availability").click();
    await until(() => heading() === "Month availability");
    check("July26 can be loaded", submitForm("/load", "July26"));
    await until(() => refused() && !$("#ce").getAttribute("aria-busy"));
    check("a refused Load shows its sentence and stays on Availability", /^A load is already running, started at \d\d:\d\d by /.test(msg()) && heading() === "Month availability", msg());

    // Rebuild on Exceptions: a build that stays live.
    menu("exceptions").click();
    await until(() => heading() === "June26 exceptions" && $('#ce .ce-rebuild form[action="/build"]'));
    $('#ce .ce-rebuild button[type="submit"]').click();
    await until(() => heading() === "Build June26" && $("#ce .ce-build-job[data-poll]") && !$("#ce").getAttribute("aria-busy"));
    check("Rebuild posts the build action with its month and goes to the build's page", lastAct().action === "build" && JSON.stringify(lastAct().args.fields) === '{"month":["June26"]}' && current().item === "availability", JSON.stringify(lastAct()));
    // Never asked for while an ask is on its way: each answer is held back 5 seconds.
    window.__stub.delay.page = 5000;
    const from = jobCalls("/build-job", "42").length;
    await sleep(15000);
    delete window.__stub.delay.page;
    const slow = jobCalls("/build-job", "42").slice(from);
    check("an ask is never sent while one is on its way", slow.length >= 2 && gaps(slow).every((g) => g >= 7900), "gaps " + gaps(slow).join(","));
    await sleep(5500);
    window.scrollTo(0, document.documentElement.scrollHeight);
    const y = window.scrollY, before = jobCalls("/build-job", "42").length;
    await until(() => jobCalls("/build-job", "42").length > before);
    await sleep(400);
    check("an ask redraws the page where it was", Math.abs(window.scrollY - y) <= 2 && heading() === "Build June26", y + " then " + window.scrollY);
    // Leaving the page stops the asks.
    await sleep(800);
    menu("lines").click();
    await until(() => heading() === "Lines");
    const left = jobCalls("/build-job", "42").length;
    await sleep(7000);
    check("leaving the page stops the asks", jobCalls("/build-job", "42").length === left, left + " then " + jobCalls("/build-job", "42").length);
    // 15 minutes: the asks stop, and the page says so once.
    menu("exceptions").click();
    await until(() => heading() === "June26 exceptions" && $('#ce .ce-rebuild form[action="/build"]'));
    $('#ce .ce-rebuild button[type="submit"]').click();
    await until(() => heading() === "Build June26" && $("#ce .ce-build-job[data-poll]") && !$("#ce").getAttribute("aria-busy"));
    const realNow = Date.now;
    const shift = 15 * 60 * 1000 + 1000;
    Date.now = () => realNow.call(Date) + shift;
    const at15 = jobCalls("/build-job", "42").length;
    await sleep(7000);
    Date.now = realNow;
    check("after 15 minutes the page is not asked for again", jobCalls("/build-job", "42").length === at15, at15 + " then " + jobCalls("/build-job", "42").length);
    check("and the message line says it stopped checking", msg() === "This page stopped checking after 15 minutes. Open it again to see where it is.", msg());
    menu("runs").click();
    await until(() => heading() === "Runs");
  }

  // ---------- Approving (piece 4)
  const fileCalls = () => window.__stub.calls.filter((c) => c.op === "file");
  const lastFile = () => { const c = fileCalls(); return c.length ? c[c.length - 1] : null; };
  const fileButton = (words) => $$("#ce .ce-files button").find((b) => b.textContent === words);
  const hidden = (name) => ($(`#ce .ce-body input[type="hidden"][name="${name}"]`) || {}).value;
  // Saves are caught here: the Blob handed to URL.createObjectURL and the link clicked to save it.
  // Nothing reaches the disk.
  function catchSaves() {
    const saved = [];
    const realCreate = URL.createObjectURL, realClick = HTMLAnchorElement.prototype.click;
    const blobs = new Map();
    URL.createObjectURL = function (b) { const u = realCreate.call(URL, b); blobs.set(u, b); return u; };
    HTMLAnchorElement.prototype.click = function () {
      if (this.hasAttribute("download")) { saved.push({ name: this.getAttribute("download"), blob: blobs.get(this.href) || null, inPage: document.body.contains(this) }); return; }
      return realClick.call(this);
    };
    return { saved, stop() { URL.createObjectURL = realCreate; HTMLAnchorElement.prototype.click = realClick; } };
  }
  const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer());
  const fromBase64 = (b64) => { const s = atob(b64); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
  const sameBytes = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  // The saved workbook against the file op's answer: the sheet, the header and every cell.
  function sameWorkbook(bytes, file) {
    const wb = PR_XLSX.read(bytes, { type: "array" });
    if (JSON.stringify(wb.SheetNames) !== JSON.stringify([file.sheet])) return "sheet " + wb.SheetNames.join(",");
    const ws = wb.Sheets[file.sheet];
    const at = (r, c) => ws[PR_XLSX.utils.encode_cell({ r, c })];
    for (let c = 0; c < file.header.length; c++) if (!at(0, c) || at(0, c).v !== file.header[c]) return "header " + c;
    for (let r = 0; r < file.rows.length; r++) {
      for (let c = 0; c < file.rows[r].length; c++) {
        const want = file.rows[r][c], cell = at(r + 1, c);
        if (want === null) { if (cell) return `cell ${r},${c} should be empty`; continue; }
        if (!cell) return `cell ${r},${c} missing`;
        if (want.t === "s" && !(cell.t === "s" && cell.v === want.v)) return `text ${r},${c}`;
        if (want.t === "n" && !(cell.t === "n" && cell.v === Number(want.v))) return `number ${r},${c}: ${want.v} v ${cell.v}`;
        if (want.t === "d" && !(cell.t === "n" && cell.w === want.v)) return `date ${r},${c}: ${want.v} v ${cell.w}`;
      }
    }
    return PR_XLSX.utils.decode_range(ws["!ref"]).e.r === file.rows.length ? "" : "row count";
  }

  // Lines' two downloads, for June26 (the workbook; the Finance file refused, the run being draft)
  // and May26 (approved: the Finance file saved byte for byte).
  async function downloads() {
    menu("lines").click();
    await until(() => heading() === "Lines" && $("#ce .ce-files"));
    check("Lines for a run carries Commission workbook and Finance file, after the totals", fileButton("Commission workbook") && fileButton("Finance file") &&
      $("#ce .ce-totals").nextElementSibling === $("#ce .ce-files"));
    check("with the laptop's note about the downloads", text("#ce .ce-files .ce-note") === FILE_NOTE && text("#ce .ce-files .ce-note b") === "Both exports are of the whole run, not of the filter on screen", text("#ce .ce-files .ce-note"));
    const saves = catchSaves();
    try {
      let n = fileCalls().length;
      const pagesBefore = pageCalls().length;
      fileButton("Commission workbook").click();
      await until(() => saves.saved.length === 1 && !$$("#ce .ce-files button").some((b) => b.disabled));
      const wf = lastFile();
      check("Commission workbook asks the file op for the run's workbook", fileCalls().length === n + 1 && wf.args.kind === "workbook" && wf.args.run === "June26" && sorted(wf.args) === sorted({ kind: "workbook", run: "June26" }), JSON.stringify(wf && wf.args));
      const w = saves.saved[0];
      check("the workbook is saved through a Blob link, with the function's name and the workbook type", w && w.name === "Final_Commission_June26_rev2.xlsx" && w.blob && w.blob.type === WORKBOOK_TYPE && w.inPage, JSON.stringify(w && { name: w.name, type: w.blob && w.blob.type }));
      if (w && w.blob && wf && wf.answer.file) {
        const bad = sameWorkbook(await bytesOf(w.blob), wf.answer.file);
        check("its cells read back as the function sent them", bad === "" && wf.answer.file.rows.length > 5, bad);
      }
      check("no page is asked for and nothing else opens", pageCalls().length === pagesBefore && heading() === "Lines" && msg() === "", msg());
      // The Finance file of a draft run: the function's refusal, nothing saved.
      n = fileCalls().length;
      fileButton("Finance file").click();
      await until(() => fileCalls().length > n && refused());
      check("a refused Finance file shows its sentence and saves nothing", lastFile().args.kind === "finance" && msg() === "The Finance file for June26 is not available: the run is draft, and only an approved run produces a payment file." && saves.saved.length === 1, msg());
      // May26, approved: the Finance file's bytes as sent.
      $('#ce select[name="run"]').value = "May26";
      $$("#ce .ce-filter-acts button").find((b) => b.textContent === "Apply").click();
      await until(() => heading() === "Lines" && fileButton("Finance file") && fileButton("Finance file").getAttribute("data-run") === "May26");
      check("the buttons follow the month shown", !!fileButton("Finance file") && msg() === "", msg());
      n = fileCalls().length;
      fileButton("Finance file").click();
      await until(() => saves.saved.length === 2);
      const ff = lastFile(), f = saves.saved[1];
      check("Finance file asks the file op for the month's Finance file", ff.args.kind === "finance" && ff.args.run === "May26", JSON.stringify(ff.args));
      check("it is saved with the function's name, as text/csv", f && /^Commission_To_Pay_Finance_May26_approved_\d{8}\.csv$/.test(f.name) && f.name === ff.answer.file.name && f.blob && f.blob.type === "text/csv", JSON.stringify(f && { name: f.name, type: f.blob && f.blob.type }));
      if (f && f.blob) {
        const got = await bytesOf(f.blob), sent = fromBase64(ff.answer.file.base64);
        check("byte for byte as the function sent them, the byte order mark first", sameBytes(got, sent) && got[0] === 0xef && got[1] === 0xbb && got[2] === 0xbf && got.length > 100, got.length + " v " + sent.length);
      }
      // A file answer that is not the function's shape is not saved.
      window.__stub.fileAnswer = { ok: true, file: { name: "x.html", type: "text/html", base64: "" } };
      fileButton("Finance file").click();
      await until(() => refused());
      delete window.__stub.fileAnswer;
      check("an unexpected file answer is not saved", msg() === "Unexpected answer from the server." && saves.saved.length === 2, msg());
    } finally { saves.stop(); }
  }

  // Finance checks: the grid, a line's form, a stale refusal that asks for the form again, a check.
  async function financeChecks() {
    menu("finance").click();
    await until(() => heading() === "Finance checks: June26");
    check("Finance checks opens the grid under its own item", heading() === "Finance checks: June26" && current().item === "finance" && text("#crumb") === CRUMB + "Finance checks", heading() + " / " + text("#crumb"));
    check("the call carries the path and no query", lastCall().args.path === "/finance" && JSON.stringify(lastCall().args.query) === "{}", JSON.stringify(lastCall().args));
    const checkLink = link("/finance-check?run=June26&line=503&p=1");
    check("each line has its Check link", !!checkLink && $$("#ce .ce-body a").filter((a) => /^\/finance-check\?/.test(a.getAttribute("data-dv-href") || "")).length >= 10);
    if (!checkLink) return;
    checkLink.click();
    await until(() => heading() === "Record a check: line 503");
    check("Check opens the line's form, still under Finance checks", heading() === "Record a check: line 503" && current().item === "finance", heading());
    check("the form pins the decision the page read", hidden("shown_decision_id") === "7001" && /decision 7001/.test(text("#ce .ce-fields")), hidden("shown_decision_id"));
    const form = () => $('#ce form[method="post"][action="/finance-check"]');
    const press = () => form().querySelector('button[type="submit"]').click();
    // Stale: the line's decision moved while the form was open.
    let n = acts().length;
    const asked = pageCalls().length;
    form().querySelector('select[name="outcome"]').value = "agreed";
    press();
    await until(() => acts().length > n && refused() && pageCalls().length > asked && !$("#ce").getAttribute("aria-busy"));
    check("the check posts its form as finance_check", lastAct().action === "finance_check" && sorted(lastAct().args.fields) === sorted({
      run: ["June26"], line: ["503"], p: ["1"], shown_decision_id: ["7001"], shown_reported: [lastAct().args.fields.shown_reported[0]],
      shown_recomputed: [lastAct().args.fields.shown_recomputed[0]], outcome: ["agreed"], note: [""] }), JSON.stringify(lastAct().args));
    check("a stale check is refused with the sentence, on the form", lastAct().status === 409 && /^This line changed while the check form was open: its decision moved\. Nothing was written\./.test(msg()) && heading() === "Record a check: line 503", msg());
    check("and the form is asked for again, so it now pins the new decision", pageCalls().length === asked + 1 && lastCall().args.path === "/finance-check" && hidden("shown_decision_id") === "7005" && /decision 7005/.test(text("#ce .ce-fields")), hidden("shown_decision_id"));
    // A Query with no note: refused, on the form.
    n = acts().length;
    form().querySelector('select[name="outcome"]').value = "queried";
    press();
    await until(() => acts().length > n && refused() && !$("#ce").getAttribute("aria-busy"));
    check("a Query with no note is refused, on the form", msg() === "A note is required when agreeing with a note or querying." && heading() === "Record a check: line 503" && hidden("shown_decision_id") === "7005", msg());
    // Pressed again on the new pin: recorded, and back to the grid's page.
    n = acts().length;
    form().querySelector('select[name="outcome"]').value = "agreed_with_note";
    form().querySelector('input[name="note"]').value = "Matches the statement " + HOSTILE;
    press();
    await until(() => acts().length > n && heading() === "Finance checks: June26" && msg() === "Check recorded against line 503.");
    check("the check on the new pin is recorded and the grid's page shown", lastAct().status === 200 && lastAct().args.fields.shown_decision_id[0] === "7005" &&
      lastAct().args.fields.note[0] === "Matches the statement " + HOSTILE && msg() === "Check recorded against line 503." && !refused() && !$("#ce img") &&
      JSON.stringify(lastCall().args.query) === '{"run":["June26"],"p":["1"]}', msg() + " " + JSON.stringify(lastCall().args));
  }

  // Finalise: Re-check now, the confirm panel as a page, a refused Approve, the approve.
  async function finalise(email) {
    menu("finalise").click();
    await until(() => heading() === "Finalise June26");
    check("Finalise opens its page under its own item", heading() === "Finalise June26" && current().item === "finalise" && text("#crumb") === CRUMB + "Finalise", heading());
    check("with call 5's sentence", /Ad-hoc cases are still on the laptop until they move to DNA Hub\./.test(text("#ce .ce-body")));
    let n = acts().length;
    const recheck = $('#ce form[method="post"][action="/check-billing"] button');
    check("Re-check now is drawn", !!recheck);
    if (!recheck) return;
    recheck.click();
    await until(() => acts().length > n && /^Re-checked June26/.test(msg()) && !$("#ce").getAttribute("aria-busy"));
    check("Re-check now posts check_billing with the run, and the page comes back with the outcome", lastAct().action === "check_billing" && JSON.stringify(lastAct().args.fields) === '{"run":["June26"]}' &&
      heading() === "Finalise June26" && /^Re-checked June26: every payable broker has a billing record/.test(msg()) && !refused(), msg());
    n = acts().length;
    const review = $$('#ce form[method="get"][action="/finalise"] button').find((b) => b.textContent === "Review and finalise");
    check("Review and finalise is drawn once every gate passes", !!review);
    if (!review) return;
    review.click();
    await until(() => $$("#ce h3").some((h) => h.textContent === "Confirm"));
    check("Review and finalise asks for the confirm panel as a page and sends nothing", acts().length === n && lastCall().args.path === "/finalise" &&
      sorted(lastCall().args.query) === sorted({ run: ["June26"], confirm: ["1"] }) && current().item === "finalise", JSON.stringify(lastCall().args));
    const approveForm = () => $('#ce form[method="post"][action="/finalise"]');
    check("the panel says what is approved and that it sends nothing", /You are about to approve June26 revision 2, paying .*This records your name against the run\. It sends nothing\./.test(text("#ce .ce-body")) && !!approveForm());
    // An Approve whose counts moved: refused in place, nothing approved.
    n = acts().length;
    approveForm().querySelector('input[name="seen_maybe"]').value = "3";
    approveForm().querySelector('button[type="submit"]').click();
    await until(() => acts().length > n && refused() && !$("#ce").getAttribute("aria-busy"));
    check("an Approve whose counts moved is refused, and the panel drawn again", lastAct().action === "finalise" && lastAct().status === 409 &&
      /^The run changed while this page was open\./.test(msg()) && !!approveForm() && approveForm().querySelector('input[name="seen_maybe"]').value === "0", msg());
    n = acts().length;
    approveForm().querySelector('button[type="submit"]').click();
    await until(() => acts().length > n && msg() === "June26 approved by " + email + "." && !$("#ce").getAttribute("aria-busy"));
    check("Approve posts finalise with the run id and the counts the panel showed", sorted(lastAct().args.fields) === sorted({ run: ["June26"], run_id: ["11111111-1111-4111-8111-111111111111"], seen_maybe: ["0"], seen_blocking: ["0"], confirmed: ["1"] }), JSON.stringify(lastAct().args));
    check("then the run's Finalise page, with the message", msg() === "June26 approved by " + email + "." && heading() === "Finalise June26" &&
      JSON.stringify(lastCall().args.query) === '{"run":["June26"]}', msg());
  }

  async function approving(email) {
    await downloads();
    await financeChecks();
    await finalise(email);
  }

  // View, Finance check, Approve and Finance file. With notyet=1, approving is not signed off.
  // Not paid (its own piece), as Nia Example (View and Not paid): the whole Monthly run, Not paid after Finalise,
  // with its description as its title.
  async function cenotpaid() {
    if (!(await until(() => heading() === "Runs"))) { check("Runs is drawn", false, text("#main").slice(0, 300)); return; }
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, the whole Monthly run, Not paid after Finalise, then Brokers and Audit", JSON.stringify(side) === JSON.stringify(MENU_VIEW), JSON.stringify(side));
    check("Not paid carries its description as its title", !!menu("not_paid") && menu("not_paid").title === "Decisions not to pay a broker or lines on an approved run, and why.", menu("not_paid") && menu("not_paid").title);
    // The function's own page: Not paid for the latest run (June26, a draft), with its note that a decision
    // can be recorded once the run is approved, under its own menu item, and no record link or form (no run to record on).
    menu("not_paid").click();
    await until(() => heading() === "Not paid June26");
    check("Not paid opens the function's page under its own item", heading() === "Not paid June26" && current().item === "not_paid" && text("#crumb") === CRUMB + "Not paid", heading());
    check("it carries the function's note and records nothing on a draft run", /Not paid decisions can be recorded once the run is approved\./.test(text("#ce .ce-body")) && !$('#ce a[href^="/not-paid-record"]') && !$('#ce form[method="post"]'), text("#ce .ce-body").slice(0, 300));
  }

  // ---------- Invoices and sending (piece 5)
  const INVOICES_CRUMB = "Commission Engine / Invoices / Invoices";
  const SAVED_LAST = "Saved the files for 1 more invoice. Every invoice now has its files.";
  const SAVED_MORE = "Saved the files for 1 more invoice. 1 still to save.";
  const RENDER_REFUSED = "The invoice PDF for broker_id 31 could not be made, so its files were not saved. Report this rather than working round it.";
  const STOPPED_SAVING = "This page stopped saving the files by itself after 40 rounds. Press Save the remaining files to go on.";
  const filesActs = () => acts().filter((a) => a.action === "invoice_files");
  const continueForm = () => $("#ce form[data-ce-continue]");
  const invButton = (kind, id) => $(`#ce button[data-ce-file="${kind}"][data-invoice="${id}"], #ce button[data-ce-file="${kind}"][data-message="${id}"]`);
  // A page the check opens by its address: a link added to the page, as the function would draw it, and clicked.
  function follow(href) {
    const a = document.createElement("a");
    a.setAttribute("data-dv-href", href); a.setAttribute("href", "#"); a.textContent = "go";
    $("#ce .ce-body").append(a);
    a.click();
  }
  const settled = () => !$("#ce").getAttribute("aria-busy");
  async function ceinvoice() {
    if (!(await until(() => heading() === "Runs"))) { check("Runs is drawn", false, text("#main").slice(0, 300)); return; }
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, the whole Monthly run, then Invoices in its own group, then Brokers and Audit", JSON.stringify(side) === JSON.stringify(MENU_INVOICES), JSON.stringify(side));
    check("Invoices carries the laptop's description as its title", !!menu("invoices") && menu("invoices").title === INVOICES_DESC, menu("invoices") && menu("invoices").title);
    // The newest run (June26, a draft): no invoices, nothing to generate, nothing to save, nothing sent by itself.
    menu("invoices").click();
    await until(() => heading() === "Invoices: June26");
    await sleep(800);
    check("Invoices opens the function's page for the newest run under its own item", heading() === "Invoices: June26" && current().item === "invoices" &&
      text("#crumb") === INVOICES_CRUMB && JSON.stringify(lastCall().args) === '{"path":"/invoices","query":{}}', heading() + " / " + text("#crumb"));
    check("a draft run has no invoices, no Generate link and no continue form, and nothing is sent", /No invoices have been generated for this run\./.test(text("#ce .ce-body")) &&
      !link("/invoice-generate?run=June26") && !continueForm() && acts().length === 0 && /Every email goes to Phil only, not to any broker\./.test(text("#ce .ce-body")), text("#ce .ce-body").slice(0, 300));

    // Mar26: one invoice's files still to save. The continue form is pressed once by itself, 300 ms after the page
    // draws; the next page has no form, so nothing more is sent.
    follow("/invoices?run=Mar26");
    await until(() => heading() === "Invoices: Mar26");
    const drawnAt = performance.now();
    check("Mar26 is drawn with the continue form and its button", !!continueForm() && continueForm().getAttribute("action") === "/invoice-files" &&
      continueForm().textContent.trim() === "Save the remaining files", text("#ce .ce-body").slice(0, 300));
    await until(() => filesActs().length === 1 && msg() === SAVED_LAST && settled());
    await sleep(1500);
    const first = filesActs()[0];
    check("the form is submitted once by itself, about 300 ms after the page drew, as the invoice_files action", filesActs().length === 1 && first &&
      sorted(first.args.fields) === sorted({ run: ["Mar26"] }) && first.status === 200 && first.at - drawnAt >= 250, JSON.stringify(first) + " " + (first && first.at - drawnAt));
    check("the next page carries no continue form, so nothing more is sent", heading() === "Invoices: Mar26" && !continueForm() && msg() === SAVED_LAST && !refused() &&
      filesActs().length === 1, msg());
    check("the page now says every file is saved", /In SharePoint: 0 of 4 files\./.test(text("#ce .ce-body")), text("#ce .ce-body").slice(0, 400));

    // The downloads: the PDF and the workbook of invoice 3102, each with the month and the invoice, saved as sent.
    const saves = catchSaves();
    try {
      let n = fileCalls().length;
      invButton("invoice_pdf", "3102").click();
      await until(() => saves.saved.length === 1 && settled() && !$$("#ce button[data-ce-file]").some((b) => b.disabled));
      let fc = lastFile(), s = saves.saved[0];
      check("PDF asks the file op for the invoice's PDF with the month", fileCalls().length === n + 1 && sorted(fc.args) === sorted({ kind: "invoice_pdf", run: "Mar26", invoice: "3102" }), JSON.stringify(fc && fc.args));
      check("it is saved under the function's name as application/pdf, byte for byte", s && s.name === fc.answer.file.name && /^[A-Za-z0-9_-]+\.pdf$/.test(s.name) && s.blob && s.blob.type === "application/pdf" &&
        sameBytes(await bytesOf(s.blob), fromBase64(fc.answer.file.base64)) && s.inPage, JSON.stringify(s && { name: s.name, type: s.blob && s.blob.type }));
      invButton("invoice_report", "3102").click();
      await until(() => saves.saved.length === 2);
      fc = lastFile(); s = saves.saved[1];
      check("Workbook asks for the invoice's backing workbook and saves it as the workbook type", sorted(fc.args) === sorted({ kind: "invoice_report", run: "Mar26", invoice: "3102" }) &&
        s && s.name === fc.answer.file.name && /\.xlsx$/.test(s.name) && s.blob && s.blob.type === WORKBOOK_TYPE, JSON.stringify(fc.args));
      // A name outside the pattern is not saved.
      window.__stub.fileAnswer = { ok: true, file: { name: "invoice.pdf.html", type: "application/pdf", base64: "JVBERg==" } };
      invButton("invoice_pdf", "3101").click();
      await until(() => refused() && settled());
      delete window.__stub.fileAnswer;
      check("a download whose name breaks the pattern is not saved", msg() === "Unexpected answer from the server." && saves.saved.length === 2, msg());
    } finally { saves.stop(); }
    check("no download asks for a page or sends an act", filesActs().length === 1 && acts().length === 1, JSON.stringify(acts().map((a) => a.action)));

    // A refused round: the PDF of broker 7 cannot be made (409). The sentence shows and the page is drawn again, still
    // with the form, but nothing is sent again.
    window.__stub.invoiceBatches.Mar26 = 0;
    window.__stub.refuseFiles = true;
    follow("/invoices?run=Mar26");
    await until(() => filesActs().length === 2 && refused() && settled());
    await sleep(2000);
    const refusedRound = filesActs()[1];
    check("a refused round (409) shows its sentence", refusedRound && refusedRound.status === 409 && msg() === RENDER_REFUSED && refused(), msg());
    check("the page drawn again still carries the form, and it is not submitted again", !!continueForm() && heading() === "Invoices: Mar26" && filesActs().length === 2,
      filesActs().length + " rounds");
    window.__stub.refuseFiles = false;

    // A run whose files never finish: the form is submitted 40 times since the page was opened, then it stops and says so.
    window.__stub.invoiceBatches.Mar26 = 0;
    window.__stub.filesNeverDone = true;
    const before = filesActs().length;
    follow("/invoices?run=Mar26");
    await until(() => filesActs().length - before >= 40 && settled() && msg().includes(STOPPED_SAVING), 1200);
    await sleep(2000);
    window.__stub.filesNeverDone = false;
    check("a run that never finishes is submitted CONTINUE_MAX (40) times and no more", filesActs().length - before === 40, (filesActs().length - before) + " rounds");
    check("then the page says it stopped, with the form still there to press", msg() === SAVED_MORE + " " + STOPPED_SAVING && !refused() && !!continueForm(), msg());

    // A download refused while the round waits for it (final review, item 5): the round, which waits while a download
    // is on its way, then stops instead of submitting, so the refusal's sentence is not overwritten by the next page.
    window.__stub.invoiceBatches.Mar26 = 0;
    window.__stub.delay.file = 1500;
    const waitedFrom = filesActs().length;
    follow("/invoices?run=Mar26");
    await until(() => heading() === "Invoices: Mar26" && continueForm() && invButton("invoice_pdf", "3102") && settled());
    const gone = invButton("invoice_pdf", "3102");
    gone.setAttribute("data-invoice", "9999");
    gone.click();
    await until(() => refused() && settled() && !$$("#ce button[data-ce-file]").some((b) => b.disabled), 120);
    await sleep(1500);
    delete window.__stub.delay.file;
    check("a download refused while a round waits keeps its sentence, and the round is not submitted", filesActs().length === waitedFrom &&
      refused() && msg() !== SAVED_LAST && !!continueForm(), (filesActs().length - waitedFrom) + " rounds; " + msg());
    window.__stub.invoiceBatches.Mar26 = 1;

    // Schedule send: its datetime-local box survives the sanitiser and Check sends the time as typed (a get form).
    follow("/invoices?run=Mar26");
    await until(() => heading() === "Invoices: Mar26" && !continueForm() && settled());
    const schedule = link("/send-schedule?run=Mar26");
    check("an invoiced run with every file saved offers Schedule send and Reopen", !!schedule && !!link("/run-reopen?run=Mar26"));
    if (schedule) {
      schedule.click();
      await until(() => heading() === "Schedule send: Mar26");
      const when = $('#ce input[name="send_at"]');
      check("Schedule send opens under Invoices, with the datetime-local box kept", heading() === "Schedule send: Mar26" && current().item === "invoices" && when && when.type === "datetime-local" && when.required,
        when && when.outerHTML);
      if (when) {
        when.value = "2026-11-20T10:00";
        $$("#ce button").find((b) => b.textContent === "Check").click();
        await until(() => JSON.stringify(lastCall().args.query) === '{"run":["Mar26"],"send_at":["2026-11-20T10:00"]}' && settled());
        check("Check asks for the page with the time as typed, and writes nothing", lastCall().args.path === "/send-schedule" && heading() === "Schedule send: Mar26" && acts().length === before + 40,
          JSON.stringify(lastCall().args));
        const confirm = $$("#ce button").find((b) => b.textContent === "Confirm and schedule");
        check("the checked time offers Confirm and schedule", !!confirm, text("#ce .ce-body").slice(0, 300));
        if (confirm) {
          const n = acts().length;
          confirm.click();
          await until(() => acts().length > n && heading() === "Invoices: Mar26" && settled());
          const f = lastAct().args.fields;
          check("Confirm and schedule posts schedule with the time and the pins the page showed, and goes to the Invoices page", lastAct().action === "schedule" &&
            f.run[0] === "Mar26" && f.send_at[0] === "2026-11-20T10:00" && f.seen_emails[0] === "2" && f.seen_net[0] === "49.04" && !!f.seen_send_at[0] &&
            msg() === "Send scheduled for 20/11/2026 10:00: 2 emails." && current().item === "invoices", msg() + " " + JSON.stringify(f));
        }
      }
    }

    // Reopen: its query box keeps name, rows and required, and the query is posted as typed.
    follow("/run-reopen?run=Mar26");
    await until(() => heading() === "Reopen Mar26 on a Finance query");
    const box = $('#ce textarea[name="query_text"]');
    check("Reopen's query box is drawn with name, rows and required only", box && box.getAttribute("rows") === "5" && box.required &&
      [...box.attributes].map((a) => a.name).sort().join(",") === "name,required,rows", box && box.outerHTML);
    if (box) {
      box.value = "Finance query on " + HOSTILE;
      const n = acts().length;
      $$("#ce button").find((b) => b.textContent === "Reopen the run").click();
      await until(() => acts().length > n && heading() === "Finalise Mar26" && settled());
      check("Reopen posts the query as the reopen action and goes to the run's Finalise page", lastAct().action === "reopen" &&
        sorted(lastAct().args.fields) === sorted({ run: ["Mar26"], query_text: ["Finance query on " + HOSTILE] }) && msg() === "Run Mar26 reopened. 2 invoices withdrawn." &&
        current().item === "finalise" && !$("#ce img"), msg() + " " + JSON.stringify(lastAct().args));
    }

    // Apr26: the emails needing attention. The .eml downloads; Retry and It didn't go post their forms.
    follow("/invoices?run=Apr26");
    await until(() => heading() === "Invoices: Apr26" && settled());
    await sleep(600);
    check("a run with every file saved draws no continue form and sends nothing by itself", !continueForm() && filesActs().length === before + 40, String(filesActs().length));
    const saves2 = catchSaves();
    try {
      invButton("invoice_eml", "4202").click();
      await until(() => saves2.saved.length === 1);
      const fc = lastFile(), s = saves2.saved[0];
      check("Download asks the file op for the email with the month, and saves the .eml as message/rfc822", sorted(fc.args) === sorted({ kind: "invoice_eml", run: "Apr26", message: "4202" }) &&
        s && s.name === fc.answer.file.name && /\.eml$/.test(s.name) && s.blob && s.blob.type === "message/rfc822" && sameBytes(await bytesOf(s.blob), fromBase64(fc.answer.file.base64)), JSON.stringify(fc.args));
    } finally { saves2.stop(); }
    let n = acts().length;
    const retry = $$('#ce form[method="post"][action="/send-retry"] button')[0];
    check("a failed email offers Retry", !!retry);
    if (retry) {
      retry.click();
      await until(() => acts().length > n && msg() === "The email will be tried again at the next check." && settled());
      check("Retry posts send_retry with the month and the email", lastAct().action === "send_retry" && sorted(lastAct().args.fields) === sorted({ run: ["Apr26"], message: ["4201"] }) &&
        heading() === "Invoices: Apr26", JSON.stringify(lastAct().args));
    }
    n = acts().length;
    const didnt = $$('#ce form[method="post"][action="/send-mark"] button').find((b) => b.textContent === "It didn't go");
    check("an email of unknown outcome offers It went and It didn't go", !!didnt && $$('#ce form[method="post"][action="/send-mark"]').length === 2);
    if (didnt) {
      didnt.click();
      await until(() => acts().length > n && msg() === "Marked." && settled());
      check("It didn't go posts send_mark with went no", lastAct().action === "send_mark" && sorted(lastAct().args.fields) === sorted({ run: ["Apr26"], message: ["4202"], went: ["no"] }), JSON.stringify(lastAct().args));
    }

    // Generate: May26 is approved with no invoices. Generate invoices, Review and generate (a get form: the confirm
    // panel as a page), then the press, which goes to the run's Invoices page.
    follow("/invoices?run=May26");
    await until(() => heading() === "Invoices: May26" && settled());
    const gen = link("/invoice-generate?run=May26");
    check("an approved run with no invoices offers Generate invoices", !!gen);
    if (gen) {
      gen.click();
      await until(() => heading() === "Generate invoices: May26");
      $$("#ce button").find((b) => b.textContent === "Review and generate").click();
      await until(() => JSON.stringify(lastCall().args.query) === '{"run":["May26"],"confirm":["1"]}' && settled());
      const press = $$("#ce button").find((b) => b.textContent === "Generate May26 invoices");
      check("Review and generate asks for the confirm panel as a page, writing nothing", !!press && current().item === "invoices", text("#ce .ce-body").slice(0, 300));
      if (press) {
        n = acts().length;
        press.click();
        await until(() => acts().length > n && heading() === "Invoices: May26" && settled());
        check("the press posts generate with the figures the panel showed, and goes to the run's Invoices page", lastAct().action === "generate" &&
          lastAct().args.fields.run[0] === "May26" && /^\d+$/.test(lastAct().args.fields.seen_invoices[0]) && /^-?\d+\.\d{2}$/.test(lastAct().args.fields.seen_net[0]) &&
          /^Invoices generated for May26: \d+\.$/.test(msg()), msg() + " " + JSON.stringify(lastAct().args));
      }
    }
    // A download pressed while the next round waits (the 300 ms after Mar26 draws its continue form), its answer held
    // back 1.2 s: the round waits for the answer, so the file is saved and the round is still sent, once, after it.
    window.__stub.invoiceBatches.Mar26 = 0;
    window.__stub.delay.file = 1200;
    const saves3 = catchSaves();
    try {
      const f0 = filesActs().length, d0 = fileCalls().length;
      follow("/invoices?run=Mar26");
      await until(() => heading() === "Invoices: Mar26" && !!continueForm() && settled() && invButton("invoice_pdf", "3101"));
      invButton("invoice_pdf", "3101").click();
      await until(() => saves3.saved.length === 1 && filesActs().length === f0 + 1 && msg() === SAVED_LAST && settled(), 120);
      await sleep(800);
      const dl = fileCalls()[d0], round = filesActs()[f0];
      check("a download pressed while a round waits is saved, and the round is sent once, after the download's answer", saves3.saved.length === 1 &&
        fileCalls().length === d0 + 1 && dl.args.invoice === "3101" && filesActs().length === f0 + 1 && round.at >= dl.at + 1150 &&
        msg() === SAVED_LAST && !continueForm(), JSON.stringify({ saved: saves3.saved.length, files: fileCalls().length - d0, rounds: filesActs().length - f0, gap: round && dl && round.at - dl.at, msg: msg() }));
    } finally { saves3.stop(); delete window.__stub.delay.file; window.__stub.invoiceBatches.Mar26 = 1; }
    check("nothing is stored but the hub's token and last place", Object.keys(localStorage).sort().join(",") === "dyce.hub.token,dyce.hub.where" && sessionStorage.length === 0, Object.keys(localStorage).join(","));
  }
  // ---------- Ad-hoc invoices and credits (piece 6)
  const ADHOC_DESC = "Ad-hoc invoices and credits for one broker, paid separately from the monthly run.";
  const ADHOC_CRUMB = "Commission Engine / Invoices / Ad-hoc";
  const SUGGESTED = "Suggestions worked out for September26: 1 line.";
  const BAD_AMOUNT = "Amounts are plain numbers with up to two decimal places, for example 125.40 or -60.00.";
  const suggestActs = () => acts().filter((a) => a.action === "adhoc_suggest");
  async function ceadhoc() {
    if (!(await until(() => heading() === "Runs"))) { check("Runs is drawn", false, text("#main").slice(0, 300)); return; }
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, View's Monthly run, then Ad-hoc in the Invoices group, then Brokers and Audit", JSON.stringify(side) === JSON.stringify(["Home", ...MENU_RUN, "Invoices", "Ad-hoc", ...MENU_BROKERS, ...MENU_AUDIT]), JSON.stringify(side));
    check("Ad-hoc carries its description as its title, and Invoices is not offered", !!menu("adhoc") && menu("adhoc").title === ADHOC_DESC && !menu("invoices"), menu("adhoc") && menu("adhoc").title);
    // The list: every invented document, newest made first, with the New ad-hoc invoice form.
    menu("adhoc").click();
    await until(() => heading() === "Ad-hoc invoices" && settled());
    check("Ad-hoc opens the function's list under its own item", heading() === "Ad-hoc invoices" && current().item === "adhoc" && text("#crumb") === ADHOC_CRUMB &&
      JSON.stringify(lastCall().args) === '{"path":"/adhoc","query":{}}', heading() + " / " + text("#crumb"));
    check("the list draws both invented documents from the stub, and the New ad-hoc invoice form", $$("#ce .ce-table tbody tr").length === 2 &&
      !!link("/adhoc-invoice?id=7001") && !!link("/adhoc-invoice?id=7002") && !!$('#ce form[method="post"][action="/adhoc-create"]') && acts().length === 0,
      text("#ce .ce-body").slice(0, 300));
    // The Status filter is a get form: Show asks for the page with every field.
    const status = $('#ce form[method="get"][action="/adhoc"] select[name="status"]');
    if (status) {
      status.value = "ready";
      $$("#ce button").find((b) => b.textContent === "Show").click();
      await until(() => lastCall().args.query.status && settled());
      check("Show asks for the list with the filter's fields, and the ready document alone is listed", JSON.stringify(lastCall().args.query) === '{"broker":[""],"meter":[""],"status":["ready"]}' &&
        $$("#ce .ce-table tbody tr").length === 1 && !!link("/adhoc-invoice?id=7002"), JSON.stringify(lastCall().args.query));
    } else check("the list has a Status filter", false);

    // A ready document: Download the PDF names the document and no run, and saves the bytes under the function's name.
    link("/adhoc-invoice?id=7002").click();
    await until(() => heading() === "Ad-hoc invoice 7002" && settled());
    check("a ready document opens under Ad-hoc", heading() === "Ad-hoc invoice 7002" && current().item === "adhoc", heading());
    const pdf = $('#ce button[data-ce-file="adhoc_pdf"]');
    const saves = catchSaves();
    try {
      if (pdf) {
        const n = fileCalls().length;
        pdf.click();
        await until(() => saves.saved.length === 1 && settled() && !$$("#ce button[data-ce-file]").some((b) => b.disabled));
        const fc = lastFile(), s = saves.saved[0];
        check("Download the PDF asks the file op for adhoc_pdf with the document and no run", fileCalls().length === n + 1 && sorted(fc.args) === sorted({ kind: "adhoc_pdf", adhoc: "7002" }), JSON.stringify(fc && fc.args));
        check("it is saved under the function's name as application/pdf, byte for byte", s && s.name === "AdHoc-EX31-Nov26.pdf" && s.blob && s.blob.type === "application/pdf" &&
          sameBytes(await bytesOf(s.blob), fromBase64(fc.answer.file.base64)), JSON.stringify(s && { name: s.name, type: s.blob && s.blob.type }));
      } else check("a ready document with its PDF saved offers Download the PDF", false, text("#ce .ce-body").slice(0, 300));
    } finally { saves.stop(); }

    // A draft whose meter line has no suggestion yet: Work out suggestions is pressed once by itself; the next page has none.
    follow("/adhoc-invoice?id=7001");
    await until(() => heading() === "Ad-hoc invoice 7001");
    const drawnAt = performance.now();
    const form = $("#ce form[data-ce-continue]");
    check("the draft is drawn with the Work out suggestions continue form", !!form && form.getAttribute("action") === "/adhoc-suggest" && form.textContent.trim() === "Work out suggestions", text("#ce .ce-body").slice(0, 300));
    await until(() => suggestActs().length === 1 && msg() === SUGGESTED && settled());
    await sleep(1500);
    const first = suggestActs()[0];
    check("the form is submitted once by itself, about 300 ms after the page drew, as adhoc_suggest with the document's pin", suggestActs().length === 1 && first &&
      sorted(Object.keys(first.args.fields)) === sorted(["id", "seen"]) && first.args.fields.id[0] === "7001" && /^2026-11-12T09:05:00\.123456/.test(first.args.fields.seen[0]) &&
      first.at - drawnAt >= 250, JSON.stringify(first && first.args) + " " + (first && first.at - drawnAt));
    check("the next page carries no continue form and shows the worked-out suggestion, so nothing more is sent", heading() === "Ad-hoc invoice 7001" && !$("#ce form[data-ce-continue]") &&
      msg() === SUGGESTED && !refused() && suggestActs().length === 1 && /£42\.10/.test(text("#ce .ce-body")), msg());

    // A typed amount that is not a plain number is refused in place, with the function's sentence.
    const set = $('#ce form[method="post"][action="/adhoc-line-set"]');
    if (set) {
      set.querySelector('input[name="amount"]').value = "£12";
      const n = acts().length;
      $$("button", set).find((b) => b.textContent === "Save").click();
      await until(() => acts().length > n && refused() && settled());
      check("Save posts adhoc_line_set with the line and the amount as typed, and a bad amount is refused in place", lastAct().action === "adhoc_line_set" &&
        lastAct().args.fields.amount[0] === "£12" && !!lastAct().args.fields.line[0] && msg() === BAD_AMOUNT && heading() === "Ad-hoc invoice 7001", msg() + " " + JSON.stringify(lastAct().args));
    } else check("the draft's lines carry the Save form", false);

    // Pick lines from Not paid: the ticked line posts under adhoc_lines_add (the /adhoc-not-paid post path), then the draft.
    const pick = link("/adhoc-not-paid?id=7001");
    if (pick) {
      pick.click();
      await until(() => heading() === "Ad-hoc invoice 7001: pick from Not paid" && settled());
      const tick = $('#ce form[method="post"][action="/adhoc-not-paid"] input[type="checkbox"][name="line"]');
      check("the picker opens under Ad-hoc with the broker's free Not paid line", !!tick && current().item === "adhoc", text("#ce .ce-body").slice(0, 300));
      if (tick) {
        tick.click();
        const n = acts().length;
        $$("#ce button").find((b) => b.textContent === "Add the ticked lines").click();
        await until(() => acts().length > n && heading() === "Ad-hoc invoice 7001" && settled());
        const f = lastAct().args.fields;
        check("Add the ticked lines posts adhoc_lines_add with the decision and the line, and goes back to the draft", lastAct().action === "adhoc_lines_add" &&
          f.not_paid[0] === "9001" && JSON.stringify(f.line) === '["501"]' && f.id[0] === "7001" && msg() === "1 line added.", msg() + " " + JSON.stringify(f));
      }
    } else check("the draft links to Pick lines from Not paid", false);
    check("nothing is stored but the hub's token and last place", Object.keys(localStorage).sort().join(",") === "dyce.hub.token,dyce.hub.where" && sessionStorage.length === 0, Object.keys(localStorage).join(","));
  }
  // ---------- Brokers (piece 7)
  const BROKERS_CRUMB = "Commission Engine / Brokers / ";
  const BILLING_DESC = "Each broker's billing details, such as the Sage account reference, invoice prefix and VAT number.";
  const CHANGES_DESC = "Every change made to a broker billing record, newest first, with who made it.";
  const CONTRACTS_DESC = "The contract book loaded from HubSpot, searchable by HubSpot id, meter, contract id or broker.";
  const NO_PAY_DESC = "The brokers whose commission is withheld, for which months and why, and where a broker is added to the list or taken off it.";
  const NOT_A_NUMBER = "Enter a number.";
  const SAVED_RECORD = /^Saved Example Brokers Ltd: 1 field changed \(vat_rate\)\./;
  async function cebrokers() {
    if (!(await until(() => heading() === "Runs"))) { check("Runs is drawn", false, text("#main").slice(0, 300)); return; }
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, View's Monthly run, then the Brokers group and Audit", JSON.stringify(side) === JSON.stringify(MENU_VIEW), JSON.stringify(side));
    check("the four items carry the laptop's descriptions as their titles", menu("billing") && menu("billing").title === BILLING_DESC && menu("billing_changes") && menu("billing_changes").title === CHANGES_DESC &&
      menu("contracts") && menu("contracts").title === CONTRACTS_DESC && menu("no_pay") && menu("no_pay").title === NO_PAY_DESC, [BILLING_DESC].join());
    // Billing records: the list, then a record under the same item.
    menu("billing").click();
    await until(() => heading() === "Billing records" && settled());
    check("Billing records opens the function's list under its own item", heading() === "Billing records" && current().item === "billing" && text("#crumb") === BROKERS_CRUMB + "Billing records" &&
      JSON.stringify(lastCall().args) === '{"path":"/billing","query":{}}' && !!link("/billing-record?broker=1") && !!link("/billing-missing") && acts().length === 0, heading() + " / " + text("#crumb"));
    link("/billing-record?broker=1").click();
    await until(() => heading() === "Example Brokers Ltd" && settled());
    check("a record opens under Billing records, with its edit form and the five fields", heading() === "Example Brokers Ltd" && current().item === "billing" && !!$('#ce form[method="post"][action="/billing-edit"]') &&
      ["sage_account_ref", "vat_registered", "vat_number", "vat_rate", "invoice_ref_prefix"].every((n) => !!$(`#ce form[action="/billing-edit"] [name="${n}"]`)), text("#ce .ce-body").slice(0, 300));
    check("no field outside the five is drawn", !$('#ce [name="commission_email"], #ce [name="email_from"], #ce [name="email_to"], #ce [name="email_cc"], #ce [name="upfront_commission"]'));
    // A refused save with a page: the form is drawn again with the value as typed and the sentence, with no move.
    const rate = () => $('#ce form[action="/billing-edit"] input[name="vat_rate"]');
    rate().value = "abc";
    const n = acts().length, calls = pageCalls().length;
    $$("#ce button").find((b) => b.textContent === "Save changes").click();
    await until(() => acts().length > n && refused() && settled());
    const a = lastAct();
    check("Save changes posts billing_edit with the record, the pin and the fields as typed", a.action === "billing_edit" && a.args.fields.broker[0] === "1" && !!a.args.fields.seen[0] && a.args.fields.vat_rate[0] === "abc" &&
      ["sage_account_ref", "vat_registered", "vat_number", "invoice_ref_prefix"].every((k) => k in a.args.fields || k === "vat_registered"), JSON.stringify(a && a.args));
    check("a refused answer that carries a page shows its sentence and draws that page, with the typed value kept and no page asked for", msg() === NOT_A_NUMBER && refused() && heading() === "Example Brokers Ltd" &&
      !!rate() && rate().value === "abc" && pageCalls().length === calls && current().item === "billing", msg() + " / " + (rate() && rate().value) + " / " + (pageCalls().length - calls));
    check("the drawn form is live again and carries the pin it was opened with", !rate().disabled && $$("#ce form[action=\"/billing-edit\"] input[type=\"hidden\"]").some((i) => i.name === "seen" && i.value === a.args.fields.seen[0]), "");
    // Corrected: saved, and the record is asked for again.
    rate().value = "0.2";
    $$("#ce button").find((b) => b.textContent === "Save changes").click();
    await until(() => acts().length > n + 1 && !refused() && settled() && SAVED_RECORD.test(msg()));
    check("a corrected save goes where the answer says, with its sentence", lastAct().args.fields.vat_rate[0] === "0.2" && SAVED_RECORD.test(msg()) && !refused() && heading() === "Example Brokers Ltd" &&
      pageCalls().length === calls + 1 && JSON.stringify(lastCall().args) === '{"path":"/billing-record","query":{"broker":["1"]}}', msg() + " " + JSON.stringify(lastCall().args));
    // Billing changes and Contracts open under their own items.
    menu("billing_changes").click();
    await until(() => heading() === "Billing changes" && settled());
    check("Billing changes opens under its own item", heading() === "Billing changes" && current().item === "billing_changes" && text("#crumb") === BROKERS_CRUMB + "Billing changes", heading());
    menu("contracts").click();
    await until(() => heading() === "Contracts" && settled());
    check("Contracts opens under its own item, with no form that posts", heading() === "Contracts" && current().item === "contracts" && !$('#ce form[method="post"]'), heading());
    // No-pay list: the Add form posts no_pay_add; the entry opens under the same item.
    menu("no_pay").click();
    await until(() => heading() === "No-pay list" && settled());
    check("No-pay list opens with the Add form, its months as text", heading() === "No-pay list" && current().item === "no_pay" && !!$('#ce form[method="post"][action="/no-pay-add"]') &&
      !$('#ce input[type="month"], #ce input[type="date"]') && $$('#ce form[action="/no-pay-add"] input[type="text"]').some((i) => i.name === "from"), text("#ce .ce-body").slice(0, 300));
    const add = $('#ce form[action="/no-pay-add"]');
    if (add) {
      add.querySelector('select[name="broker"]').selectedIndex = 1;
      add.querySelector('input[name="from"]').value = "2026-12";
      add.querySelector('input[name="reason"]').value = "Clawback pending";
      const k = acts().length;
      $$("button", add).find((b) => b.textContent === "Add to the list").click();
      await until(() => acts().length > k && settled());
      const f = lastAct();
      check("Add to the list posts no_pay_add with the broker, the month and the reason as typed", f.action === "no_pay_add" && f.args.fields.from[0] === "2026-12" && f.args.fields.reason[0] === "Clawback pending" &&
        !!f.args.fields.broker[0], JSON.stringify(f && f.args));
      check("an answer with no page goes where it says, with its sentence", heading() === "No-pay list" && !refused() && msg() === "Added to the no-pay list. It applies from the next build.", msg());
    }
    link("/no-pay-entry?id=11").click();
    await until(() => heading() === "No-pay list entry" && settled());
    check("an entry opens under No-pay list, with its Change and Take off forms", current().item === "no_pay" && !!$('#ce form[action="/no-pay-change"]') && !!$('#ce form[action="/no-pay-remove"]'), heading());
    check("nothing is stored but the hub's token and last place", Object.keys(localStorage).sort().join(",") === "dyce.hub.token,dyce.hub.where" && sessionStorage.length === 0, Object.keys(localStorage).join(","));
  }
  // ---------- Home and Audit (piece 8)
  const HOME_CRUMB = "Commission Engine / Home";
  const AUDIT_CRUMB = "Commission Engine / Audit / By meter";
  const AUDIT_DESC = "One row per audited meter across every run, opening to show its issues month by month.";
  const NOTHING_WAITING = "Nothing is waiting for you.";
  const MAGENTA = "rgb(222, 0, 185)";
  // The token colours the tab's CSS gives the chart classes: navy, the three status tokens, the grey hairline, muted.
  const NAVY = "rgb(15, 42, 52)", OK = "rgb(24, 114, 68)", CRITICAL = "rgb(181, 40, 31)", WARN = "rgb(138, 90, 0)";
  const GREY = "rgb(216, 217, 219)", MUTED = "rgb(91, 107, 114)";
  // What sits between Home's first heading (For you) and the next.
  const forYouLines = () => {
    const out = [];
    for (let n = $("#ce .ce-page > h2"); (n = n && n.nextElementSibling) && n.tagName !== "H2";) out.push(n.textContent.trim());
    return out;
  };
  const fill = (n) => getComputedStyle(n).fill, stroke = (n) => getComputedStyle(n).stroke;
  // Home for a person who holds View (or Decide): For you as given (each line a link to the address given, in order, or the
  // nothing-waiting sentence with no link), then the glance and both charts, coloured from tokens and never magenta.
  async function home(lines, hrefs) {
    menu("home").click();
    await until(() => heading() === "For you" && settled() && $("#ce svg.ce-chart"));
    const first = $("#sidemenu > *");
    check("Home is the first item, with no group heading above it", !!first && first.tagName === "BUTTON" && first.dataset.item === "home" && first.textContent.trim() === "Home", first && first.outerHTML);
    check("Home opens the function's page under its own item", heading() === "For you" && current().item === "home" && text("#crumb") === HOME_CRUMB &&
      JSON.stringify(lastCall().args) === '{"path":"/home","query":{}}', heading() + " / " + text("#crumb"));
    const shown = $$("#ce .ce-body a").filter((a) => /^\/(finance|finalise|invoices|lines)\?/.test(a.getAttribute("data-dv-href") || "") && lines.includes(a.textContent.trim()));
    check("For you lists what is waiting, each a link to its page", JSON.stringify(forYouLines()) === JSON.stringify(lines) &&
      JSON.stringify(shown.map((a) => a.getAttribute("data-dv-href"))) === JSON.stringify(hrefs), JSON.stringify(forYouLines()));
    const h2s = $$("#ce .ce-page > h2").map((h) => h.textContent.trim());
    check("the glance and By month follow, with the glance's four figures", JSON.stringify(h2s) === JSON.stringify(["For you", "The current run at a glance", "By month"]) &&
      $$("#ce .ce-total").length === 4 && $$("#ce .ce-page > p").some((x) => /^June26, revision 2, draft\. Read live at \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}\.$/.test(x.textContent)),
      JSON.stringify(h2s));
    const charts = $$("#ce svg.ce-chart");
    check("both charts survive the sanitiser as drawings with their labels", charts.length === 2 && charts.every((c) => c.getAttribute("viewBox") === "0 0 400 200" && c.getAttribute("role") === "img") &&
      /^Payable total by month, Mar26 to June26\.$/.test(charts[0].getAttribute("aria-label")) && /^Lines by outcome by month, Mar26 to June26\.$/.test(charts[1].getAttribute("aria-label")) && !$("#ce path"),
      charts.map((c) => c.getAttribute("aria-label")).join(" | "));
    const bars = $$("rect.ce-chart-bar", charts[0]);
    check("a column per month, each with its month and figure as its tooltip", bars.length === 4 && bars.map((b) => (b.querySelector("title") || {}).textContent).join("|") === "Mar26: \u00a338.40|Apr26: \u00a345.75|May26: \u00a352.30|June26: \u00a349.04",
      bars.map((b) => (b.querySelector("title") || {}).textContent).join("|"));
    const segs = (cls) => $$("rect." + cls, charts[1]);
    check("the columns are navy, the outcomes the status tokens, from the tab's CSS", bars.every((b) => fill(b) === NAVY) && segs("ce-chart-no").length === 4 && segs("ce-chart-no").every((r) => fill(r) === CRITICAL) &&
      segs("ce-chart-yes").length === 4 && segs("ce-chart-yes").every((r) => fill(r) === OK) && segs("ce-chart-maybe").length === 2 && segs("ce-chart-maybe").every((r) => fill(r) === WARN),
      [fill(bars[0]), segs("ce-chart-no").length, segs("ce-chart-yes").length, segs("ce-chart-maybe").length].join(","));
    check("the rules are grey and the labels muted", $$("#ce .ce-chart-grid, #ce .ce-chart-axis").every((l) => stroke(l) === GREY) && $$("#ce .ce-chart-label").length > 0 &&
      $$("#ce .ce-chart-label").every((t) => fill(t) === MUTED), $$("#ce .ce-chart-label").map(fill).slice(0, 2).join(","));
    check("nothing in a chart is magenta", $$("#ce svg *").every((n) => fill(n) !== MAGENTA && stroke(n) !== MAGENTA));
    const keys = $$("#ce .ce-chart-legend .ce-chart-key");
    check("the legend names each outcome beside its colour", keys.map((k) => k.textContent.trim()).join("|") === "No|Yes|Maybe, undecided" &&
      keys.map((k) => fill(k.querySelector("svg.ce-chart-swatch rect"))).join("|") === [CRITICAL, OK, WARN].join("|"), keys.map((k) => k.textContent.trim()).join("|"));
    const table = $$("#ce .ce-table").at(-1);
    check("the figures as a table: a row per month, an outcome per column", !!table && JSON.stringify($$("thead th", table).map((t) => t.textContent.trim())) === JSON.stringify(["Month", "Payable", "Lines", "Yes", "No", "Maybe, undecided"]) &&
      $$("tbody tr", table).length === 4 && $$("tbody th", table).map((t) => t.textContent).join(",") === "Mar26,Apr26,May26,June26", table && table.textContent.slice(0, 200));
  }
  // By meter and one meter's page, for a person who holds View.
  async function byMeter() {
    check("By meter sits in the Audit group after Brokers, with the laptop's description as its title", !!menu("audit") && menu("audit").title === AUDIT_DESC &&
      $$("#sidemenu > *").slice(-2).map((n) => n.textContent.trim()).join("|") === "Audit|By meter", menu("audit") && menu("audit").title);
    menu("audit").click();
    await until(() => heading() === "By meter" && settled());
    const rows = $$("#ce .ce-table tbody tr").map((tr) => $$("td", tr).map((td) => td.textContent.trim()));
    check("By meter opens the function's list under its own item, most issues first", heading() === "By meter" && current().item === "audit" && text("#crumb") === AUDIT_CRUMB &&
      JSON.stringify(lastCall().args) === '{"path":"/audit","query":{}}' && rows.map((r) => r[0]).join(",") === "1000000000001,1000000000002,1000000000003", JSON.stringify(rows));
    check("a line with no customer shows blank; no line shows an en dash", rows.length === 3 && rows[1][2] === "" && rows[2].slice(1, 4).every((v) => v === "\u2013"), JSON.stringify(rows));
    link("/audit-meter?meter=1000000000001").click();
    await until(() => heading() === "Meter 1000000000001" && settled());
    const months = $$("#ce .ce-table:not(.ce-fields) tbody th").map((t) => t.textContent);
    check("a meter opens under By meter, its month on each issue row", current().item === "audit" && text("#crumb") === AUDIT_CRUMB &&
      JSON.stringify(lastCall().args) === '{"path":"/audit-meter","query":{"meter":["1000000000001"]}}' && months.join(",") === "May26,June26,June26", heading() + " " + months.join(","));
    link("/audit").click();
    await until(() => heading() === "By meter" && settled());
    check("Back to By meter goes back to the list", heading() === "By meter" && current().item === "audit", heading());
  }

  async function ceapprove() {
    if (!(await until(() => heading() === "Runs"))) { check("Runs is drawn", false, text("#main").slice(0, 300)); return; }
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, the whole Monthly run, then Brokers and Audit", JSON.stringify(side) === JSON.stringify(MENU_VIEW), JSON.stringify(side));
    if (q.get("notyet") !== "1") { await approving("fin.example@dyce-energy.co.uk"); return; }
    for (const id of ["finance", "finalise"]) {
      menu(id).click();
      await until(() => refused());
      check(id + " is refused with the not-yet sentence", msg() === NOT_YET && lastCall().args.path === "/" + id && lastCall().status === 403, msg());
      menu("runs").click();
      await until(() => heading() === "Runs" && !refused());
    }
    menu("lines").click();
    await until(() => heading() === "Lines" && $("#ce .ce-files"));
    const saves = catchSaves();
    try {
      fileButton("Commission workbook").click();
      await until(() => refused());
      check("a download is refused with the not-yet sentence, and nothing saved", msg() === NOT_YET && lastFile().status === 403 && saves.saved.length === 0, msg());
    } finally { saves.stop(); }
    check("nothing is written", acts().length === 0, JSON.stringify(acts()));
  }

  async function ceview() {
    if (!(await until(() => heading() === "Runs"))) { check("Runs is drawn", false, text("#main").slice(0, 300)); return; }
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, View's Monthly run, then Brokers and Audit", JSON.stringify(side) === JSON.stringify(MENU_VIEW), JSON.stringify(side));
    // Home and Audit (piece 8): View alone, nothing waiting; the glance and charts; By meter and a meter.
    await home([NOTHING_WAITING], []);
    await byMeter();
    // A last place that names no item open to the person opens Home, the first item.
    window.showTool("commission", "no-such-item");
    await until(() => heading() === "For you" && settled());
    check("an item that is not open falls back to Home", heading() === "For you" && current().item === "home" && text("#crumb") === HOME_CRUMB, heading());
    menu("lines").click();
    await until(() => heading() === "Lines" && $("#ce .ce-table"));
    check("Lines draws no dropdown, bulk form or tick box for View only", !$("#ce .ce-decide") && !$("#ce form.ce-bulk") && !$('#ce input[name="line"]'));
    check("the footer says what is written", text("#ce .ce-foot") === FOOT, text("#ce .ce-foot"));
    menu("exceptions").click();
    await until(() => heading() === "June26 exceptions");
    check("Exceptions draws no form that posts for View only", heading() === "June26 exceptions" && !$('#ce form[method="post"]') && !link("/set-broker?exception=9005&next=%2Fexceptions%3Frun%3DJune26"));
    menu("availability").click();
    await until(() => heading() === "Month availability");
    check("View opens Availability, with no Build or Load column and no form that posts", heading() === "Month availability" && !heads().includes("Build") && !heads().includes("Load") && !$('#ce form[method="post"]'), heads().join(","));
    // Approving (piece 4) read-only: the grid with no Check link, Finalise with no button that writes,
    // and no downloads on Lines.
    menu("finance").click();
    await until(() => heading() === "Finance checks: June26");
    check("View opens Finance checks with no Check link", heading() === "Finance checks: June26" && !$$("#ce .ce-body a").some((a) => /^\/finance-check/.test(a.getAttribute("data-dv-href") || "")), heading());
    menu("finalise").click();
    await until(() => heading() === "Finalise June26");
    check("View opens Finalise with no Re-check now or Review and finalise", heading() === "Finalise June26" && !$("#ce .ce-body form"), heading());
    menu("lines").click();
    await until(() => heading() === "Lines" && $("#ce .ce-table"));
    check("no downloads without the Finance file tick", !$("#ce .ce-files"));
    // Brokers (piece 7) read-only: View opens the group, a record shows its values with no form that posts, and so does No-pay list.
    menu("billing").click();
    await until(() => heading() === "Billing records" && settled());
    link("/billing-record?broker=1").click();
    await until(() => heading() === "Example Brokers Ltd" && settled());
    check("View opens a billing record read-only, with no form that posts", heading() === "Example Brokers Ltd" && !$('#ce form[method="post"]') && /do not hold the permission to edit/.test(text("#ce .ce-body")), text("#ce .ce-body").slice(0, 300));
    menu("no_pay").click();
    await until(() => heading() === "No-pay list" && settled());
    check("View opens the No-pay list with no Add form", heading() === "No-pay list" && !$("#ce form"), heading());
    check("nothing is sent", acts().length === 0 && fileCalls().length === 0, JSON.stringify(acts()));
  }

  async function viewer() {
    await until(() => $("#tabs button[data-tool]"));
    await sleep(800);
    check("no Commission Engine tab without a commission tick", !$('#tabs button[data-tool="commission"]'), $$("#tabs button").map((b) => b.textContent).join(","));
    check("no commission page is asked for", pageCalls().length === 0, JSON.stringify(pageCalls()));
    check("the hub falls back to the person's first tool", !$("#ce"));
  }

  // Decide alone: the menu is Home, then Lines and Exceptions (the last place, Runs, is not open to them, so the tab opens
  // on Home, the first item), and Lines draws its controls. No By meter without View.
  async function cedecide() {
    if (!(await until(() => heading() === "For you" && settled()))) { check("Home is drawn", false, text("#main").slice(0, 300)); return; }
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, then Monthly run: Lines, Exceptions", JSON.stringify(side) === JSON.stringify(["Home", "Monthly run", "Lines", "Exceptions"]), JSON.stringify(side));
    check("the tab opens on Home, with nothing waiting and the glance (Decide opens Lines)", current() && current().item === "home" && text("#crumb") === HOME_CRUMB &&
      JSON.stringify(forYouLines()) === JSON.stringify([NOTHING_WAITING]) && $$("#ce svg.ce-chart").length === 2, JSON.stringify(forYouLines()));
    check("no By meter without View", !menu("audit"));
    menu("lines").click();
    await until(() => heading() === "Lines" && $("#ce .ce-decide"));
    check("Lines is marked and draws the dropdowns", current() && current().item === "lines" && $$("#ce .ce-decide").length === 19);
    menu("exceptions").click();
    await until(() => heading() === "June26 exceptions");
    check("Exceptions opens with its forms", heading() === "June26 exceptions" && !!$('#ce form[method="post"][action="/uplift"]'), heading());
    check("no Decisions, Runs or Availability item", !menu("decisions") && !menu("runs") && !menu("availability"));
  }

  // Build alone: the menu is Home and Availability (the last place, Runs, is not open to them, so the tab opens on Home, which
  // has nothing waiting and no figures for Build alone); Availability has its Build and Load buttons; signing out while a
  // build's page is being asked for stops the asks.
  async function cebuild() {
    if (!(await until(() => heading() === "For you" && settled()))) { check("Home is drawn", false, text("#main").slice(0, 300)); return; }
    const side = $$("#sidemenu > *").map((n) => n.textContent.trim());
    check("the side menu is Home, then Monthly run: Availability", JSON.stringify(side) === JSON.stringify(["Home", "Monthly run", "Availability"]), JSON.stringify(side));
    check("Home, for Build alone, says nothing is waiting and shows no figures", current() && current().item === "home" &&
      JSON.stringify(forYouLines()) === JSON.stringify([NOTHING_WAITING]) && $$("#ce .ce-page > h2").length === 1 && !$("#ce svg"), JSON.stringify(forYouLines()));
    menu("availability").click();
    await until(() => heading() === "Month availability");
    check("Build and Load are drawn", heads().includes("Build") && heads().includes("Load"), heads().join(","));
    check("June26 can be built", submitForm("/build", "June26"));
    await until(() => heading() === "Build June26");
    await until(() => !$("#ce .ce-build-job[data-poll]"), 400);
    check("the build is followed until it has finished", jobCalls("/build-job", "41").length === 4, jobCalls("/build-job", "41").length);
    menu("availability").click();
    await until(() => heading() === "Month availability");
    submitForm("/build", "June26");
    await until(() => heading() === "Build June26" && $("#ce .ce-build-job[data-poll]"));
    await until(() => jobCalls("/build-job", "42").length >= 2, 200);
    // Signed out once the answer is drawn, with the next ask waiting on its timer.
    await sleep(800);
    $("#signOutBtn").click();
    await sleep(300);
    const after = pageCalls().length;
    await sleep(7000);
    check("signing out stops the asks", jobCalls("/build-job", "42").length >= 2 && pageCalls().length === after && !$("#ce"), after + " then " + pageCalls().length);
  }

  (as === "viewer" ? viewer() : as === "ceview" ? ceview() : as === "cedecide" ? cedecide() : as === "cebuild" ? cebuild() : as === "ceapprove" ? ceapprove() : as === "cenotpaid" ? cenotpaid() : as === "ceinvoice" ? ceinvoice() : as === "ceadhoc" ? ceadhoc() : as === "cebrokers" ? cebrokers() : admin()).catch((e) => check("the check ran to the end", false, e && e.stack)).finally(done);
})();
