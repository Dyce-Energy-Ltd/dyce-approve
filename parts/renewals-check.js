    // The answers come from renewals.web_action: renewals_exceptions, renewals_broker_overview,
    // renewals_fix and renewals_fix_state. The database checks the tick, the switch, the value and
    // that the record still needs fixing; its sentence is shown as it comes. Record ids arrive as
    // text and are kept as text: a HubSpot id can be over 2^53. Nothing is kept after sign-out.
    let rcBrokers = [], rcBrRows = [], rcFixSeq = 0;
    // Each tab is read the first time its own item is shown (each answer reads about 4.4 s of
    // renewal rows), not when any Renewals item opens.
    let rcExLoaded = false, rcBrLoaded = false;
    const RC_FIELD = { primary_email: "Primary Email", broker_id: "Broker ID", contact_email: "Contact Email" };
    const RC_STATE = { on_its_way: "Sent to HubSpot", waiting_for_load: "Waiting for load", came_back_empty: "Fix again", refused: "Refused", failed: "Failed" };
    // A fix box is offered again only once the last fix has finished without taking.
    const RC_FIX_AGAIN = ["came_back_empty", "refused", "failed"];
    const RC_POLL_MS = 3000, RC_POLL_FOR_MS = 60000;
    const rcBroker = (id, name) => `Broker ${id}${name ? ` (${name})` : ""}`;
    const rcCap = (s) => { const t = String(s || ""); return t.charAt(0).toUpperCase() + t.slice(1); };

    // The problem in words, with what to do in HubSpot.
    function rcTitle(p) {
      const id = String(p.broker_id ?? "");
      switch (p.kind) {
        case "broker_no_address": return `${rcBroker(id, p.broker_name)} has no email address. In HubSpot, open their company and fill in Primary Email.`;
        case "deal_no_broker": return "This deal has no broker. In HubSpot, open the deal and fill in Broker ID.";
        case "customer_no_email": return `${p.customer_name || "The customer"} has no email address. In HubSpot, open the deal and fill in Contact Email.`;
        case "broker_bounced": return `Emails to ${p.current_value || "the broker's address"} have bounced. In HubSpot, open ${p.broker_name || `Broker ${id}`}'s company and correct Primary Email.`;
        case "no_rate": return "No out-of-contract rate for this meter's region. Tell Phil Brook.";
        case "broker_record_unclear": {
          const n = Array.isArray(p.company_ids) ? p.company_ids.length : 0;
          return `Broker ${id} is on ${n ? plural(n, "company", "companies") : "no company"} in HubSpot, so the hub cannot tell which to fix. Open them in HubSpot and sort it out there.`;
        }
        default: return p.kind;
      }
    }
    // The line under a row for its last fix. A bounce fix that came back still holds the bounced address.
    function rcFixWords(kind, f) {
      if (!f) return "";
      switch (f.state) {
        case "on_its_way": return `Sent to HubSpot by ${f.by}, ${hmOn(f.at)}.`;
        case "waiting_for_load": return `Fixed in HubSpot by ${f.by} on ${ukDay(f.at)}, waiting for the next HubSpot load (daily, about 11:00 UTC).`;
        case "came_back_empty": return kind === "broker_bounced"
          ? `Fixed in HubSpot by ${f.by} on ${ukDay(f.at)}, but the next load still had the bounced address. Check the record in HubSpot.`
          : `Fixed in HubSpot by ${f.by} on ${ukDay(f.at)}, but the next load still had it empty. Check the record in HubSpot.`;
        case "refused": return f.message || "Refused.";
        case "failed": return f.message || "Failed.";
        default: return "";
      }
    }
    // Open in HubSpot: each link the database gives, https only, in a new tab with no opener or referrer.
    function rcLinks(links) {
      const box = el("div", "rc-links");
      for (const l of Array.isArray(links) ? links : []) {
        const href = safeLink(l && l.url); if (!href) continue;
        const a = el("a", "", (l && l.label) || "Open in HubSpot"); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
        box.append(a);
      }
      return box.childElementCount ? box : null;
    }

    // The fix box: a labelled input and Save. fix holds kind, object, record_id, field and, where the
    // kind needs them, replaces and broker_id; reload draws the tab again once the fix has an answer.
    function rcFixBox(fix, label, reload) {
      const id = `rcFix${++rcFixSeq}`, gen = rwGen;
      const box = el("div", "rc-fix");
      const f = el("div", "field"); const l = el("label", "", label); l.htmlFor = id;
      const input = document.createElement("input"); input.id = id; input.autocomplete = "off";
      if (fix.field === "broker_id") { input.type = "text"; input.inputMode = "numeric"; } else input.type = "email";
      f.append(l, input);
      const acts = el("div", "actions"); const save = el("button", "btn small", "Save"); save.type = "button";
      save.setAttribute("aria-label", `Save ${label} on HubSpot ${fix.object} ${fix.record_id}`);
      acts.append(save);
      const out = el("div", "msg"); out.setAttribute("role", "status");
      box.append(f, acts, out);
      const run = async () => {
        if (save.disabled) return;
        const args = { kind: fix.kind, object: fix.object, record_id: fix.record_id, field: fix.field, value: input.value.trim() };
        if (fix.replaces != null) args.replaces = fix.replaces;
        if (fix.broker_id != null) args.broker_id = fix.broker_id;
        save.disabled = true; input.disabled = true; out.textContent = "Saving…";
        let r;
        try { r = await api("renewals_fix", args); }
        catch (err) {
          if (gen !== rwGen || (err && err.signedOut)) return;
          out.textContent = explain(err); save.disabled = false; input.disabled = false; input.focus();
          return;
        }
        if (gen !== rwGen) return;
        out.textContent = "Sent to HubSpot. Waiting for its answer…";
        rcWatch(r && r.fix_id, out, gen, reload);
      };
      save.addEventListener("click", run);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); run(); } });
      return box;
    }
    // Asks after one fix every 3 seconds until HubSpot has answered or a minute has gone, then draws the tab again.
    async function rcWatch(fixId, out, gen, reload) {
      const until = Date.now() + RC_POLL_FOR_MS;
      while (Number.isInteger(fixId) && Date.now() < until) {
        await new Promise((res) => setTimeout(res, RC_POLL_MS));
        if (gen !== rwGen) return;
        try {
          const rs = await api("renewals_fix_state", { fix_ids: [fixId] });
          if (gen !== rwGen) return;
          const s = (Array.isArray(rs) ? rs : []).find((x) => x && x.fix_id === fixId);
          if (s && s.status === "done") { out.textContent = "HubSpot has it."; break; }
          if (s && (s.status === "refused" || s.status === "failed")) { out.textContent = s.message || (s.status === "refused" ? "Refused." : "Failed."); break; }
        } catch (err) {
          if (gen !== rwGen || (err && err.signedOut)) return;
          out.textContent = explain(err);
        }
      }
      if (gen === rwGen) reload();
    }
    // Whether a row offers the box: the person may fix, the record is known, it has a field a write
    // can clear (the database gives none, and says why, where the HubSpot field is not empty or the
    // deal is not won), and no fix is on its way or waiting.
    const rcMayOfferFix = (mayFix, recordId, field, f) => mayFix === true && recordId != null && !!field && (!f || RC_FIX_AGAIN.includes(f.state));

    // Exceptions: one row per record to fix, the emails it affects under it.
    function exceptionRow(p, mayFix) {
      const row = el("div", "row"); const left = el("div");
      row.dataset.kind = p.kind || ""; if (p.record_id != null) row.dataset.record = String(p.record_id);
      left.append(el("div", "t", rcTitle(p)));
      const ems = Array.isArray(p.emails) ? p.emails : [];
      left.append(el("div", "d", [
        p.broker_id != null ? rcBroker(String(p.broker_id), p.broker_name) : "",
        // customer_no_email names the customer in its title already.
        p.customer_name && p.kind !== "customer_no_email" ? `Customer: ${p.customer_name}` : "",
        p.first_day ? `Affects ${plural(ems.length, "email", "emails")}, the first on ${dayLabel(p.first_day)}` : "",
        p.record_id != null && p.object ? `HubSpot ${p.object} ${p.record_id}` : "",
      ].filter(Boolean).join(" · ")));
      const ul = el("ul", "rw-contracts"); ul.setAttribute("aria-label", plural(ems.length, "email", "emails"));
      for (const e of ems) {
        ul.append(el("li", "", `${rcCap(e.effect)}: ` + [dayLabel(e.send_day), e.days_before != null ? `${e.days_before} days` : "",
          e.mpxn || "no meter", e.fuel || "", e.contract_end_date ? `ends ${ukDate(e.contract_end_date)}` : ""].filter(Boolean).join(" · ")));
      }
      left.append(ul);
      const links = rcLinks(p.links); if (links) left.append(links);
      // Why a write cannot clear it (the database's sentence, as text).
      if (p.why) left.append(el("div", "rw-why rc-why", p.why));
      const words = rcFixWords(p.kind, p.fix); if (words) left.append(el("div", "rw-why rc-state", words));
      if (rcMayOfferFix(mayFix, p.record_id, p.field, p.fix)) {
        const fix = { kind: p.kind, object: p.object, record_id: String(p.record_id), field: p.field };
        if (p.kind === "broker_bounced") fix.replaces = p.current_value;
        if (p.kind === "broker_no_address" && p.broker_id != null) fix.broker_id = Number(p.broker_id);
        left.append(rcFixBox(fix, p.kind === "broker_bounced" ? "New Primary Email" : (RC_FIELD[p.field] || p.field), loadExceptions));
      }
      row.append(left, el("span", "state", p.fix && RC_STATE[p.fix.state] ? RC_STATE[p.fix.state] : (p.kind === "no_rate" ? "Tell Phil Brook" : "To fix")));
      return row;
    }
    async function loadExceptions() {
      const gen = rwGen; rcExLoaded = true; $("rcExBtn").disabled = true;
      try {
        const r = await api("renewals_exceptions");
        if (gen !== rwGen) return;
        const list = $("rcEx"); list.textContent = "";
        const ps = r && Array.isArray(r.problems) ? r.problems : [];
        if (!ps.length) { list.append(emptyLine("Nothing in the next 30 days will go wrong.")); return; }
        for (const p of ps) list.append(exceptionRow(p, r.may_fix));
      } catch (err) {
        if (gen !== rwGen || (err && err.signedOut)) return;
        const list = $("rcEx"); list.textContent = ""; list.append(emptyLine(explain(err)));
      } finally { if (gen === rwGen) $("rcExBtn").disabled = false; }
    }

    // Brokers: every broker, with the address renewals uses. The rows are made once a load and
    // hidden by the search, so a value typed in a fix box survives a search.
    function brokerRow(b, mayFix) {
      const tr = document.createElement("tr"); const id = String(b.broker_id ?? "");
      tr.dataset.broker = id;
      const who = el("td"); who.append(el("div", "nm", b.broker_name || `Broker ${id}`));
      if (b.stopped) who.append(el("span", "state", "Stopped"));
      if (b.in_broker_list === false) who.append(el("span", "state", "Not in the broker list"));
      const addr = el("td", "em");
      if (b.email_address) addr.textContent = b.email_address;
      else {
        addr.append(el("div", "", "none"));
        const links = rcLinks(b.links); if (links) addr.append(links);
        // A Primary Email that is not empty, yet not usable: no box, and the database's why.
        if (b.why) addr.append(el("div", "rw-why rc-why", b.why));
        const words = rcFixWords("broker_no_address", b.fix); if (words) addr.append(el("div", "rw-why rc-state", words));
        const cs = Array.isArray(b.company_ids) ? b.company_ids : [];
        if (cs.length === 1 && !b.why && rcMayOfferFix(mayFix, cs[0], "primary_email", b.fix)) {
          addr.append(rcFixBox({ kind: "broker_no_address", object: "company", record_id: String(cs[0]), field: "primary_email", broker_id: Number(b.broker_id) }, "Primary Email", loadBrokerOverview));
        }
      }
      tr.append(el("td", "id", id), who, addr, el("td", "n", String(b.broker_emails ?? 0)), el("td", "n", String(b.copies ?? 0)));
      return tr;
    }
    // How the Brokers table is sorted: a column and a direction, broker id lowest first to start.
    // Kept when the tab is read again, reset on sign-out. A first click sorts the counts most first
    // and the others lowest or A to Z first; a second click reverses. Ties stay in broker id order.
    const RC_BR_COLS = [
      { key: "id", label: "Broker ID", cls: "", first: 1 },
      { key: "name", label: "Broker", cls: "", first: 1 },
      { key: "address", label: "Address renewals uses", cls: "", first: 1 },
      { key: "emails", label: "Broker emails (30 days)", cls: "n", first: -1 },
      { key: "copies", label: "CC on customer notices (30 days)", cls: "n", first: -1 },
    ];
    let rcBrSort = { key: "id", dir: 1 };
    function rcBrCompare(key) {
      const name = (b) => b.broker_name || `Broker ${b.broker_id ?? ""}`;
      switch (key) {
        case "name": return (a, b) => name(a).localeCompare(name(b), "en-GB", { sensitivity: "base" });
        // A broker with no address sorts after every address.
        case "address": return (a, b) => (!a.email_address) - (!b.email_address) || String(a.email_address || "").localeCompare(String(b.email_address || ""), "en-GB", { sensitivity: "base" });
        case "emails": return (a, b) => Number(a.broker_emails ?? 0) - Number(b.broker_emails ?? 0);
        case "copies": return (a, b) => Number(a.copies ?? 0) - Number(b.copies ?? 0);
        default: return (a, b) => Number(a.broker_id) - Number(b.broker_id);
      }
    }
    // Moves the rows already made (so a value typed in a fix box survives) and marks the headings.
    function sortBrokers() {
      const body = $("rcBr").querySelector("tbody"); if (!body) return;
      const cmp = rcBrCompare(rcBrSort.key), dir = rcBrSort.dir;
      rcBrRows.sort((x, y) => dir * cmp(x.b, y.b) || Number(x.b.broker_id) - Number(y.b.broker_id));
      for (const { tr } of rcBrRows) body.append(tr);
      for (const th of $("rcBr").querySelectorAll("thead th")) {
        const on = th.dataset.sort === rcBrSort.key;
        th.setAttribute("aria-sort", on ? (dir > 0 ? "ascending" : "descending") : "none");
        th.querySelector(".rc-sort-arrow").textContent = on ? (dir > 0 ? "▲" : "▼") : "↕";
      }
    }
    function sortHead(col) {
      const th = el("th", col.cls); th.scope = "col"; th.dataset.sort = col.key;
      const btn = el("button", "rc-sort"); btn.type = "button";
      const arrow = el("span", "rc-sort-arrow"); arrow.setAttribute("aria-hidden", "true");
      btn.append(el("span", "rc-sort-label", col.label), arrow);
      btn.addEventListener("click", () => {
        rcBrSort = rcBrSort.key === col.key ? { key: col.key, dir: -rcBrSort.dir } : { key: col.key, dir: col.first };
        sortBrokers();
      });
      th.append(btn);
      return th;
    }
    function filterBrokers() {
      const q = $("rcBrSearch").value.trim().toLowerCase();
      let shown = 0;
      for (const { b, tr } of rcBrRows) {
        const hit = !q || String(b.broker_id ?? "").includes(q) || (b.broker_name || "").toLowerCase().includes(q) || (b.email_address || "").toLowerCase().includes(q);
        tr.hidden = !hit; if (hit) shown++;
      }
      const none = $("rcBr").querySelector(".rc-none"); if (none) none.hidden = shown > 0 || !rcBrRows.length;
      const count = $("rcBrCount");
      count.hidden = !rcBrRows.length;
      count.textContent = shown === rcBrRows.length ? plural(rcBrRows.length, "broker", "brokers") + "." : `Showing ${shown} of ${plural(rcBrRows.length, "broker", "brokers")}.`;
    }
    async function loadBrokerOverview() {
      const gen = rwGen; rcBrLoaded = true; $("rcBrBtn").disabled = true;
      try {
        const r = await api("renewals_broker_overview");
        if (gen !== rwGen) return;
        rcBrokers = r && Array.isArray(r.brokers) ? r.brokers : [];
        const box = $("rcBr"); box.textContent = ""; rcBrRows = [];
        if (!rcBrokers.length) { box.append(emptyLine("No brokers found.")); filterBrokers(); return; }
        const wrap = el("div", "rc-tablewrap"); const table = el("table", "rc-table");
        const head = document.createElement("thead"); const hr = document.createElement("tr");
        for (const col of RC_BR_COLS) hr.append(sortHead(col));
        head.append(hr);
        const body = document.createElement("tbody");
        for (const b of rcBrokers) { const tr = brokerRow(b, r.may_fix); rcBrRows.push({ b, tr }); body.append(tr); }
        table.append(head, body); wrap.append(table);
        const none = emptyLine("No broker matches that search."); none.classList.add("rc-none"); none.hidden = true;
        box.append(wrap, none);
        sortBrokers();
        filterBrokers();
      } catch (err) {
        if (gen !== rwGen || (err && err.signedOut)) return;
        rcBrokers = []; rcBrRows = [];
        const box = $("rcBr"); box.textContent = ""; box.append(emptyLine(explain(err))); filterBrokers();
      } finally { if (gen === rwGen) $("rcBrBtn").disabled = false; }
    }
    $("rcBrSearch").addEventListener("input", filterBrokers);
    $("rcExBtn").addEventListener("click", loadExceptions);
    $("rcBrBtn").addEventListener("click", loadBrokerOverview);
    // From show(): the tab whose item is shown is read the first time only; Refresh reads it again.
    function rcShow(item) {
      if (item === "exceptions" && !rcExLoaded) loadExceptions();
      if (item === "brokers" && !rcBrLoaded) loadBrokerOverview();
    }
    // From afterBrokerChange: a broker stopped or restarted changes both tabs, so a tab already read is read again.
    function rcAfterBrokerChange() {
      if (rcExLoaded) loadExceptions();
      if (rcBrLoaded) loadBrokerOverview();
    }
    // On sign-out (from resetRenewals, after rwGen is bumped, so a fix still being watched stops).
    function resetRenewalsCheck() {
      rcBrokers = []; rcBrRows = []; rcExLoaded = false; rcBrLoaded = false; rcBrSort = { key: "id", dir: 1 };
      for (const id of ["rcEx", "rcBr"]) { $(id).textContent = ""; $(id).append(emptyLine("Loading…")); }
      $("rcBrCount").hidden = true; $("rcBrCount").textContent = "";
      $("rcBrSearch").value = "";
      $("rcExBtn").disabled = false; $("rcBrBtn").disabled = false;
    }
