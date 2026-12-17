  // ---------- Billing Readiness: which industry data flows have arrived for each Jellyfish meter, by
  // meter type (Flows received), and what each flow is (Flows explained). It calls jf_meters and
  // jf_guide through comms.web_call, which check jellyfish_meters.view again, so hiding the tab is
  // tidiness. The rows name businesses and meters, and the explainer is Dyce's own text, so neither
  // is in this file or in hub.html: both are read after sign-in, held in this module's memory and
  // dropped on sign-out. The explainer comes as HTML (ids under g-, classes under .jg, no CSS or
  // script); guideNodes parses it into an inert document and copies it into the page through an
  // allowlist, so no script, style element, event attribute or outside link comes through, and an
  // id that is not a g- id is dropped, so nothing in it can meet the hub's ids. Its styles are
  // parts/jf-guide.css. Inlined into hub.html's script by build.py (the JF_METERS_JS include), so it
  // uses the hub's api, me, gen, el, $, say, loading, explain and when.
  const JF = (() => {
    const SVG = "http://www.w3.org/2000/svg";
    // Each flow column: its code (the header) and full name (the header's tooltip and the tiles).
    const FLOWS = {
      registration: ["Registration", "Registration: a D0217 confirmation or an MHHS IF-001 change of supplier"],
      f_d0217: ["D0217", "Registration confirmation"],
      f_d0150: ["D0150", "NHH meter details"],
      f_d0268: ["D0268", "HH meter details"],
      f_d0260: ["D0260", "Previous supplier details"],
      f_d0149: ["D0149", "Register mapping"],
      f_d0311: ["D0311", "Previous supplier information"],
      f_d0086: ["D0086", "Opening readings"],
      f_d0010: ["D0010", "Meter readings"],
      f_d0019: ["D0019", "Annual consumption"],
      f_if_021: ["IF-021", "Half-hourly usage (MHHS)"],
      f_if_040: ["IF-040", "Annual consumption (MHHS)"],
      f_if_041: ["IF-041", "Smart and advanced readings (MHHS)"],
      mtd: ["MTD", "Meter technical details (D0150 or D0268)"],
      f_tmc_u06: ["TMC with U06", "Registration and meter details"],
      f_asn: ["ASN", "Association notification"],
      f_brr: ["BRR", "Settlement data response"],
    };
    // need: "needed" to bill, "expected" for a new meter, or "confirm" (the smart meter's technical
    // details, which Methodia have still to name).
    const N = "needed", E = "expected";
    const ELEC_EXPECTED = [["f_d0260", E], ["f_d0311", E], ["f_d0086", E], ["f_d0010", E], ["f_d0019", E], ["f_if_021", E], ["f_if_040", E]];
    // The line every electricity tab ends on: what changes for a meter that has moved to MHHS.
    const MHHS_LINE = "For a meter that has moved to MHHS (the MHHS column says Migrated), D0086 and D0019 stop and show N/A when none came: half-hourly usage (IF-021) and annual consumption (IF-040) take their place. For a meter not yet migrated, the IF columns show N/A.";
    const REG = "Needed to bill: a registration, which is a D0217 confirmation or, for a meter moving to MHHS, an IF-001 change of supplier,";
    const TYPES = [
      { cat: "Traditional", tab: "Non-half-hourly", pill: "Non-half-hourly", heading: "Non-half-hourly meters",
        flows: [["registration", N], ["f_d0150", N], ["f_d0260", E], ["f_d0149", E], ["f_d0311", E], ["f_d0086", E], ["f_d0010", E], ["f_d0019", E], ["f_if_021", E], ["f_if_040", E]],
        intro: ["These meters do not record half-hourly data. They are here because their NHH meter details (D0150) have arrived.",
          `${REG} and the NHH meter details (D0150). The other flows are expected for a new non-half-hourly meter: without readings, a bill is estimated.`, MHHS_LINE] },
      { cat: "Advanced", tab: "Half-hourly", pill: "Half-hourly", heading: "Half-hourly meters",
        flows: [["registration", N], ["f_d0268", N], ...ELEC_EXPECTED],
        intro: ["These meters record half-hourly data. They are here because their HH meter details (D0268) have arrived. The MHHS column shows whether each one is settled half-hourly yet.",
          `${REG} and the HH meter details (D0268). How Jellyfish read these meters is still to be confirmed.`, MHHS_LINE] },
      { cat: "Smart", tab: "Smart", pill: "Smart", heading: "Smart meters",
        flows: [["registration", N], ["mtd", "confirm"], ...ELEC_EXPECTED, ["f_if_041", E]],
        intro: [["Why these are classed as smart:", " the registration confirmation (D0217) names the meter as SMETS1 or SMETS2, or the meter details (D0150 or D0312) give a smart meter type (S1 or S2), or, where those say nothing, the MHHS site information (IF-002) does. SMETS1 and SMETS2 are the two generations of smart meter."],
          `${REG} plus meter technical details that Methodia have still to name. The meter technical details column shows what has arrived so far. Smart and advanced readings (IF-041) are expected once the meter has moved to MHHS.`, MHHS_LINE] },
      { cat: "Gas", tab: "Gas", pill: "Gas", heading: "Gas meters",
        flows: [["f_tmc_u06", N], ["f_asn", E], ["f_brr", E]],
        intro: ["Needed to bill: a TMC file with a U06 record, which is the gas registration and carries the meter details. One sample is behind this rule. Calorific values (SC9) are also needed but arrive monthly for all sites, not per meter. Which gas file brings the opening read is not established."] },
      { cat: "Unknown", tab: "Type not known", pill: "Type not known", heading: "Electricity meters, type not known yet",
        flows: [["registration", N], ...ELEC_EXPECTED, ["f_if_041", E]],
        intro: ["No NHH meter details (D0150) or HH meter details (D0268) have arrived for these meters, so a non-half-hourly meter cannot be told from a half-hourly one, and none of them can be billed yet. The type and its needed flow become clear when one of those arrives.", MHHS_LINE] },
    ];
    const BILLABLE_TIP = "Billable: the meter has the flows needed to bill";
    // The columns every table starts with, then the type's flows.
    const BASE = [
      { col: "mpxn", label: "MPXN", kind: "text" },
      { col: "business_name", label: "Business name", kind: "text" },
      { col: "meter_number", label: "Meter number", kind: "text" },
      { col: "contract_start_date", label: "Contract start", kind: "date" },
      { col: "contract_end_date", label: "Contract end", kind: "date" },
      { col: "billable", label: "Billable", kind: "light", title: BILLABLE_TIP, options: ["Yes", "No"] },
    ];
    // Electricity tables end with the MHHS state: a list filter, matched exactly, so Migrated does
    // not also find Not migrated.
    const MHHS_COL = { col: "mhhs_state", label: "MHHS", kind: "text", title: "MHHS: Migrated once an MHHS registration or data service message has arrived", options: ["Migrated", "Not migrated", "Unknown"] };
    const SEARCHED = ["mpxn", "business_name", "meter_number"];
    const COLLATE = new Intl.Collator("en-GB", { numeric: true, sensitivity: "base" });

    // rows: the last jf_meters answer's rows (null until read); readAt its read_at. guide: undefined
    // until jf_guide has answered, then { html, at } or null when no explainer is loaded. cat: the
    // sub-tab shown. q: the search box. tables: each type's sort and filters, by category. sess is
    // bumped on sign-out, view on every show, so an answer that arrives after either is not drawn.
    let rows = null, readAt = null, guide, cat = "Traditional", q = "", tables = {};
    let sess = 0, view = 0, hubGen = -1, item = "received", root = null, parts = null;
    const live = () => hubGen === gen && !!me && !!root && root.isConnected;
    const onView = (n, s0) => n === view && s0 === sess && live();
    const typeOf = (c) => TYPES.find((t) => t.cat === c) || TYPES[0];
    // A row whose category is not one of the five is shown under Type not known.
    const catOf = (r) => (TYPES.some((t) => t.cat === r.meter_category) ? r.meter_category : "Unknown");
    const ofType = (c) => (rows || []).filter((r) => catOf(r) === c);
    const text = (v) => (v == null ? "" : String(v));
    const state = (c) => tables[c] || (tables[c] = { sort: null, filt: {} });
    // Received: Yes, or for the meter technical details any flow named (not "Not received").
    const NAMED = ["mtd", "registration"];
    const has = (col, v) => (NAMED.includes(col) ? !!v && v !== "Not received" : v === "Yes");
    const notApplicable = (v) => v === "N/A" || v === "Not applicable";
    // A date as DD/MM/YYYY (the database gives YYYY-MM-DD); an en dash when there is none.
    const ddmmyyyy = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(v)); return m ? `${m[3]}/${m[2]}/${m[1]}` : (text(v) || "–"); };
    const shown = (c, r) => (c.kind === "date" ? ddmmyyyy(r[c.col]) : text(r[c.col]));
    const billableOf = (list) => list.filter((r) => r.billable === "Yes").length;
    const columns = (t) => [...BASE, ...t.flows.map(([col, need]) => ({ col, need, kind: "light", label: FLOWS[col][0], title: FLOWS[col][1] })),
      ...(t.cat === "Gas" ? [] : [MHHS_COL])];

    // ---------- the tool
    function show(it, g) {
      hubGen = g; item = it === "explained" ? "explained" : "received";
      const n = ++view, s0 = sess;
      const msg = el("div", { class: "msg", role: "status", "aria-live": "polite", hidden: true });
      const body = el("div", { class: "jf-body" });
      root = el("div", { id: "jf" });
      parts = { msg, body };
      if (item === "explained") {
        root.append(msg, body);
        $("main").append(root);
        showGuide(n, s0);
        return;
      }
      const readLine = el("span", { class: "jf-read", id: "jfRead" });
      const refresh = el("button", { type: "button", class: "btn ghost small", id: "jfRefresh", text: "Refresh" });
      refresh.addEventListener("click", () => readRows());
      parts.readLine = readLine; parts.refresh = refresh;
      root.append(el("h1", {}, "Billing ", el("em", { text: "Readiness" })),
        el("p", { class: "stand", text: "The industry data flows received for each Jellyfish meter, by meter type. A meter is billable when the flows needed to bill have arrived." }),
        el("div", { class: "jf-meta" }, readLine, refresh), msg, body);
      $("main").append(root);
      if (rows) { drawReceived(); return; }
      readRows();
    }

    // jf_meters, the first time Flows received opens in a session and on Refresh. A refusal or a
    // failure empties the tab: no rows read earlier stay on show. An answer that arrives after a move
    // is kept for the session but drawn only if the same screen is still showing.
    async function readRows() {
      if (!parts) return;
      const n = view, s0 = sess, p = parts;
      p.refresh.disabled = true;
      if (!rows) loading(p.body);
      say(p.msg, rows ? "Reading the meters again…" : "");
      try {
        const r = await api("jf_meters");
        if (s0 !== sess) return;
        rows = Array.isArray(r && r.rows) ? r.rows : [];
        readAt = r && r.read_at != null ? r.read_at : null;
        if (!onView(n, s0)) return;
        say(p.msg, "");
        drawReceived();
      } catch (err) {
        if (!onView(n, s0) || (err && err.signedOut)) return;
        rows = null; readAt = null;
        p.body.textContent = ""; p.readLine.textContent = "";
        say(p.msg, explain(err), true);
      } finally {
        p.refresh.disabled = false;
      }
    }

    // ---------- Flows received: the search and the Billable pills, the five sub-tabs and the shown one
    function drawReceived() {
      if (!live() || !parts || !rows) return;
      const body = parts.body;
      body.textContent = "";
      parts.readLine.textContent = readAt ? `Read at ${when(readAt)}` : "";
      const search = el("input", { type: "search", id: "jfSearch", class: "jf-search", placeholder: "Search MPXN, business name or meter number",
        "aria-label": "Search MPXN, business name or meter number", autocomplete: "off", value: q });
      search.value = q;
      search.addEventListener("input", () => { q = search.value; drawRows(); });
      const all = rows.length;
      const pills = el("div", { class: "jf-pills", role: "group", "aria-label": "Billable meters by type" },
        el("span", { class: "jf-pills-label", text: "Billable" }),
        el("span", { class: "jf-pill jf-pill-all", title: "Billable meters of every type" },
          el("span", { class: "jf-pill-name", text: "All meters" }), el("span", { class: "jf-pill-fig", text: `${billableOf(rows)}/${all}` })));
      for (const t of TYPES) {
        const list = ofType(t.cat), b = billableOf(list);
        const pill = el("button", { type: "button", class: "jf-pill", "data-cat": t.cat, title: `Open the ${t.pill.toLowerCase()} tab`,
          "aria-label": `${t.pill}: ${b} of ${list.length} billable. Open the ${t.pill.toLowerCase()} tab` },
          pie(list.length ? b / list.length : 0), el("span", { class: "jf-pill-name", text: t.pill }), el("span", { class: "jf-pill-fig", text: `${b}/${list.length}` }));
        pill.addEventListener("click", () => openType(t.cat, "pill"));
        pills.append(pill);
      }
      const tabs = el("div", { class: "jf-tabs", role: "tablist", "aria-label": "Meter types" });
      for (const t of TYPES) {
        const on = t.cat === cat;
        const b = el("button", { type: "button", class: "jf-tab", role: "tab", id: "jfTab-" + t.cat, "data-cat": t.cat, "aria-selected": String(on),
          "aria-controls": "jfPanel", tabindex: on ? "0" : "-1" }, t.tab, " ", el("span", { class: "jf-count", text: String(ofType(t.cat).length) }));
        b.addEventListener("click", () => openType(t.cat, "tab"));
        tabs.append(b);
      }
      // Arrow keys move between the sub-tabs, Home and End to the first or last.
      tabs.addEventListener("keydown", (e) => {
        const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
        if (!keys.includes(e.key)) return;
        const i = TYPES.findIndex((t) => t.cat === cat), k = TYPES.length;
        const j = e.key === "Home" ? 0 : e.key === "End" ? k - 1 : (i + (e.key === "ArrowRight" ? 1 : k - 1)) % k;
        e.preventDefault(); openType(TYPES[j].cat, "tab");
      });
      const panel = el("div", { class: "jf-panel", id: "jfPanel", role: "tabpanel", "aria-labelledby": "jfTab-" + cat });
      parts.panel = panel; parts.tabs = tabs;
      body.append(el("div", { class: "jf-bar" }, search, pills), tabs, panel);
      drawType();
    }
    function openType(c, focus) {
      cat = c;
      for (const b of parts.tabs.querySelectorAll(".jf-tab")) {
        const on = b.dataset.cat === c;
        b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
      }
      parts.panel.setAttribute("aria-labelledby", "jfTab-" + c);
      drawType();
      if (focus === "tab") { const b = parts.tabs.querySelector(`.jf-tab[data-cat="${CSS.escape(c)}"]`); if (b) b.focus(); }
    }
    // A plain pie: the billable share in green on a grey disc.
    function pie(share) {
      const svg = document.createElementNS(SVG, "svg");
      for (const [k, v] of [["viewBox", "0 0 24 24"], ["width", "20"], ["height", "20"], ["class", "jf-pie"], ["aria-hidden", "true"], ["focusable", "false"]]) svg.setAttribute(k, v);
      const disc = document.createElementNS(SVG, "circle");
      for (const [k, v] of [["cx", "12"], ["cy", "12"], ["r", "11"], ["class", "jf-pie-bg"]]) disc.setAttribute(k, v);
      svg.append(disc);
      if (share >= 1) {
        const full = document.createElementNS(SVG, "circle");
        for (const [k, v] of [["cx", "12"], ["cy", "12"], ["r", "11"], ["class", "jf-pie-on"]]) full.setAttribute(k, v);
        svg.append(full);
      } else if (share > 0) {
        const a = share * 2 * Math.PI, x = (12 + 11 * Math.sin(a)).toFixed(2), y = (12 - 11 * Math.cos(a)).toFixed(2);
        const arc = document.createElementNS(SVG, "path");
        arc.setAttribute("d", `M12 12 L12 1 A11 11 0 ${share > 0.5 ? 1 : 0} 1 ${x} ${y} Z`);
        arc.setAttribute("class", "jf-pie-on");
        svg.append(arc);
      }
      return svg;
    }

    // ---------- one type: its heading and lines, the tiles, and its table
    function drawType() {
      const t = typeOf(cat), list = ofType(cat), st = state(cat), panel = parts.panel, cols = columns(t);
      panel.textContent = "";
      panel.append(el("h2", { text: t.heading }));
      for (const line of t.intro) {
        panel.append(Array.isArray(line) ? el("p", { class: "jf-intro" }, el("b", { text: line[0] }), line[1]) : el("p", { class: "jf-intro", text: line }));
      }
      // Tiles: Billable first, then each flow received out of the type's meters (those it does not
      // apply to left out of the count). A flow needed to bill has a magenta line on top.
      const tiles = el("div", { class: "jf-tiles" }, tile("jf-tile", `${billableOf(list)}/${list.length}`, "Billable", "Meters with the flows needed to bill"));
      for (const [col, need] of t.flows) {
        const apply = list.filter((r) => !notApplicable(r[col])), got = apply.filter((r) => has(col, r[col])).length, na = list.length - apply.length;
        const [code, name] = FLOWS[col];
        const label = col === "mtd" ? "MTD (D0150 or D0268) received" : col === "registration" ? "Registration (D0217 or IF-001) received" : `${code} received`;
        const sub = (col === "mtd" ? "Meter technical details, Methodia to confirm" : col === "registration" ? "Needed to bill" : `${name}, ${need === N ? "needed to bill" : "expected"}`)
          + (na ? `; ${na} not applicable` : "");
        tiles.append(tile("jf-tile" + (need === N ? " need" : ""), `${got}/${apply.length}`, label, sub, col));
      }
      panel.append(tiles);
      // The table: a header row of sort buttons, a filter row, and the rows.
      const head = el("tr");
      const filters = el("tr", { class: "jf-filters" });
      for (const c of cols) {
        const tip = c.need === "confirm" ? "Meter technical details (D0150 or D0268): Methodia to confirm" : (c.title || null);
        const sortBtn = el("button", { type: "button", class: "jf-sort", "data-col": c.col },
          el("span", { class: "jf-hcode", text: c.label }),
          c.need ? el("span", { class: "jf-hneed", text: c.need === "confirm" ? "to confirm" : c.need }) : null,
          el("span", { class: "jf-arrow", "aria-hidden": "true" }));
        sortBtn.addEventListener("click", () => {
          st.sort = st.sort && st.sort.col === c.col ? { col: c.col, dir: -st.sort.dir } : { col: c.col, dir: 1 };
          marks(); drawRows();
        });
        head.append(el("th", { scope: "col", class: "jf-h-" + c.kind + (c.need === N ? " need" : ""), "data-col": c.col, title: tip }, sortBtn));
        filters.append(el("td", { class: "jf-f-" + c.kind }, filterBox(c, list, st)));
      }
      const tb = el("tbody");
      const count = el("p", { class: "jf-count-line", role: "status", "aria-live": "polite" });
      const clear = el("button", { type: "button", class: "btn ghost small", "data-jf": "clear", text: "Clear sort and filters" });
      clear.addEventListener("click", () => {
        tables[cat] = { sort: null, filt: {} };
        drawType();
        const again = parts.panel.querySelector('[data-jf="clear"]'); if (again) again.focus();
      });
      const table = el("table", { class: "jf-table", "data-cat": cat }, el("thead", {}, head, filters), tb);
      parts.table = { tb, count, head, cols };
      panel.append(el("div", { class: "jf-tools" }, count, clear), el("div", { class: "jf-wrap" }, table));
      marks(); drawRows();
    }
    function tile(cls, fig, label, sub, col) {
      return el("div", { class: cls, "data-col": col || "billable" },
        el("span", { class: "jf-fig", text: fig }), el("span", { class: "jf-tl", text: label }), el("span", { class: "jf-ts", text: sub }));
    }
    // A small size, so a box takes its column's width rather than setting it. A text box for the text and date columns (a date matches as shown, DD/MM/YYYY); a list for the
    // lights and the MHHS column: Billable's is All, Yes, No; a flow's is All and the values present;
    // the MHHS column's is All and its three states.
    function filterBox(c, list, st) {
      const label = `Filter ${c.col === "billable" ? "Billable" : c.label}`;
      if (c.kind !== "light" && !c.options) {
        const box = el("input", { type: "text", class: "jf-ftext", "data-col": c.col, "aria-label": label, placeholder: c.kind === "date" ? "DD/MM/YYYY" : "Filter", autocomplete: "off", size: c.kind === "date" ? "10" : "6" });
        box.value = st.filt[c.col] || "";
        box.addEventListener("input", () => { st.filt[c.col] = box.value; drawRows(); });
        return box;
      }
      const values = c.options || [...new Set(list.map((r) => text(r[c.col])).filter(Boolean))].sort(COLLATE.compare);
      const sel = el("select", { class: "jf-fsel", "data-col": c.col, "aria-label": label }, el("option", { value: "", text: "All" }), ...values.map((v) => el("option", { value: v, text: v })));
      sel.value = values.includes(st.filt[c.col]) ? st.filt[c.col] : "";
      sel.addEventListener("change", () => { st.filt[c.col] = sel.value; drawRows(); });
      return sel;
    }
    // The sort marks: aria-sort on the sorted header, an arrow on every header.
    function marks() {
      const st = state(cat);
      for (const th of parts.table.head.children) {
        const on = st.sort && st.sort.col === th.dataset.col;
        if (on) th.setAttribute("aria-sort", st.sort.dir > 0 ? "ascending" : "descending"); else th.removeAttribute("aria-sort");
        // U+FE0E asks for the text form of each arrow, not a coloured emoji.
        th.querySelector(".jf-arrow").textContent = (on ? (st.sort.dir > 0 ? "▲" : "▼") : "↕") + "\ufe0e";
      }
    }
    // The rows of the shown type, through the search, the filters and the sort (numbers in order,
    // blanks last either way). Only the table's body and the count are drawn again, so a filter box
    // keeps its focus while typing.
    function drawRows() {
      if (!parts || !parts.table) return;
      const { tb, count, cols } = parts.table, st = state(cat), list = ofType(cat);
      const needle = q.trim().toLowerCase(), digits = needle.replace(/\s+/g, "");
      let out = list.filter((r) => !needle || SEARCHED.some((k) => { const v = text(r[k]).toLowerCase(); return v.includes(needle) || (k === "mpxn" && digits && v.replace(/\s+/g, "").includes(digits)); }));
      for (const c of cols) {
        const f = text(st.filt[c.col]).trim();
        if (!f) continue;
        out = c.kind === "light" || c.options ? out.filter((r) => text(r[c.col]) === f) : out.filter((r) => shown(c, r).toLowerCase().includes(f.toLowerCase()));
      }
      if (st.sort) {
        const c = cols.find((x) => x.col === st.sort.col), dir = st.sort.dir;
        if (c) {
          const key = (r) => (c.kind === "date" ? text(r[c.col]).slice(0, 10) : text(r[c.col]));
          out = out.slice().sort((a, b) => {
            const x = key(a), y = key(b);
            if (!x || !y) return !x && !y ? 0 : !x ? 1 : -1;
            return COLLATE.compare(x, y) * dir;
          });
        }
      }
      tb.textContent = "";
      const frag = document.createDocumentFragment();
      for (const r of out) {
        const tr = el("tr", { "data-mpxn": text(r.mpxn) });
        for (const c of cols) tr.append(c.kind === "light" ? light(c, r) : cell(c, r));
        frag.append(tr);
      }
      tb.append(frag);
      count.textContent = !list.length ? "No meters of this type."
        : out.length === list.length ? `Showing all ${list.length} meter${list.length === 1 ? "" : "s"}.`
        : `Showing ${out.length} of ${list.length} meters.`;
    }
    function cell(c, r) {
      const td = el("td", { class: "jf-c-" + c.col });
      if (c.col === "meter_number") {
        // Several meters on one supply come as "A, B": one to a line.
        const ms = text(r.meter_number).split(", ").filter(Boolean);
        if (!ms.length) td.textContent = "–";
        ms.forEach((m, i) => { if (i) td.append(el("br")); td.append(m); });
        return td;
      }
      td.textContent = c.kind === "date" ? ddmmyyyy(r[c.col]) : (text(r[c.col]) || "–");
      return td;
    }
    // A light: a green dot and wash for received (Yes), red for not yet (No), a hollow grey dot for
    // not applicable. The word is in the cell for screen readers and copying; the meter technical
    // details and the registration show it, as they name the flow that came.
    function light(c, r) {
      const v = text(r[c.col]);
      if (!v) return el("td", { class: "jf-l jf-blank", text: "–" });
      const kind = notApplicable(v) ? "na" : has(c.col, v) ? "yes" : "no";
      let tip = `${c.col === "billable" ? "Billable" : FLOWS[c.col][0]}: ${v}`;
      if (c.col === "billable" && v === "No" && text(r.missing)) tip += `. Missing: ${text(r.missing)}`;
      return el("td", { class: `jf-l jf-${kind}`, title: tip },
        el("span", { class: "jf-dot", "aria-hidden": "true" }),
        el("span", { class: NAMED.includes(c.col) ? "jf-lt" : "jf-sr", text: v }));
    }

    // ---------- Flows explained: jf_guide, the first time it opens in a session.
    async function showGuide(n, s0) {
      if (guide === undefined) {
        loading(parts.body);
        try {
          const r = await api("jf_guide");
          if (!onView(n, s0)) return;
          guide = r && typeof r.html === "string" && r.html.trim() ? { html: r.html, at: r.loaded_at ?? null } : null;
        } catch (err) {
          if (onView(n, s0) && !(err && err.signedOut)) { parts.body.textContent = ""; say(parts.msg, explain(err), true); }
          return;
        }
      }
      drawGuide();
    }
    function drawGuide() {
      if (!live() || !parts) return;
      const body = parts.body;
      body.textContent = "";
      if (!guide) {
        body.append(el("h1", {}, "Flows ", el("em", { text: "explained" })),
          el("p", { class: "empty", text: "The explainer has not been loaded yet." }));
        return;
      }
      const frag = guideNodes(guide.html);
      // The explainer's own .jg block when it has one; else what came, put in one.
      const own = frag.querySelector(".jg");
      const jg = own || el("div", { class: "jg" }, frag);
      if (guide.at) body.append(el("p", { class: "jf-loaded", text: `Explainer loaded ${when(guide.at)}` }));
      body.append(jg);
      wireGuide(jg);
    }
    // Search over the cards (a card shows when its head or one of its rows holds the words, opened,
    // with only the rows that match unless the head did), Open all and Close all, the count of
    // cards that match, and the links that open a card and scroll to it.
    function wireGuide(jg) {
      const cards = [...jg.querySelectorAll("details.card")];
      const box = jg.querySelector("#g-q"), all = jg.querySelector("#g-openall"), cnt = jg.querySelector("#g-cnt");
      const count = () => {
        if (!cnt) return;
        const v = box ? box.value.trim() : "";
        cnt.textContent = v ? `${cards.filter((d) => !d.classList.contains("hide")).length} of ${cards.length} flows match` : "";
      };
      const run = () => {
        const v = box ? box.value.trim().toLowerCase() : "";
        for (const d of cards) {
          const trs = [...d.querySelectorAll("tbody tr")];
          if (!v) { d.classList.remove("hide"); trs.forEach((tr) => tr.classList.remove("hide")); continue; }
          const headText = [...d.querySelectorAll(".code, .nm, .facts")].map((x) => x.textContent).join(" ").toLowerCase();
          const hitHead = headText.includes(v), hitRows = trs.filter((tr) => tr.textContent.toLowerCase().includes(v));
          if (hitHead || hitRows.length) {
            d.classList.remove("hide"); d.open = true;
            trs.forEach((tr) => tr.classList.toggle("hide", !hitHead && !hitRows.includes(tr)));
          } else { d.classList.add("hide"); d.open = false; }
        }
        count();
      };
      if (box) box.addEventListener("input", run);
      if (all) all.addEventListener("click", () => {
        const any = cards.some((d) => !d.open && !d.classList.contains("hide"));
        cards.forEach((d) => { if (!d.classList.contains("hide")) d.open = any; });
        all.querySelectorAll(".jg-o").forEach((x) => { x.hidden = any; });
        all.querySelectorAll(".jg-c").forEach((x) => { x.hidden = !any; });
      });
      // A link moves within the explainer only: the address bar is left as it is.
      jg.addEventListener("click", (e) => {
        const a = e.target.closest("[data-go], a[href^='#g-']");
        if (!a || !jg.contains(a)) return;
        e.preventDefault();
        const id = a.getAttribute("data-go") || (a.getAttribute("href") || "").slice(1);
        const target = id ? jg.querySelector("#" + CSS.escape(id)) : null;
        if (!target) return;
        if (target.tagName === "DETAILS") target.open = true;
        const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      });
      count();
    }

    // ---------- the explainer's allowlist. The HTML is parsed into an inert document (no script
    // runs, nothing loads), then copied node by node into new elements of the page: an element not
    // on the list is dropped with everything in it, and an attribute not on the list, or with a value
    // its rule refuses, is dropped. Nothing is turned back into a string.
    const G_TAGS = new Set(["a", "b", "br", "button", "code", "dd", "details", "div", "dl", "dt", "em", "footer", "h1", "h2", "h3", "h4",
      "header", "i", "input", "li", "mark", "nav", "ol", "p", "section", "small", "span", "strong", "summary", "table", "tbody", "td",
      "tfoot", "th", "thead", "tr", "ul"]);
    const G_ID = /^g-[A-Za-z0-9_-]+$/;
    // Inline styles the explainer uses: a journey's step count and a lead paragraph's spacing.
    const G_STYLE = /^\s*(--n\s*:\s*\d{1,2}|margin-top\s*:\s*var\(--space-[1-6]\))\s*;?\s*$/;
    function gKeep(tag, name, v) {
      if (["class", "title", "role", "placeholder", "aria-label", "aria-live", "aria-hidden", "aria-expanded"].includes(name)) return v;
      if (name === "id" || name === "data-go") return G_ID.test(v) ? v : null;
      if (name === "aria-labelledby" || name === "aria-describedby" || name === "aria-controls") return v.trim().split(/\s+/).every((x) => G_ID.test(x)) ? v : null;
      if (name === "href") return tag === "a" && /^#g-[A-Za-z0-9_-]+$/.test(v) ? v : null;
      if (name === "open" || name === "hidden") return "";
      if (name === "colspan" || name === "rowspan") return /^\d{1,2}$/.test(v) ? v : null;
      if (name === "scope") return /^(row|col|rowgroup|colgroup)$/.test(v) ? v : null;
      if (name === "type") return tag === "input" && /^(search|text)$/i.test(v) ? v.toLowerCase() : null;
      if (name === "autocomplete") return v === "off" ? v : null;
      if (name === "style") return G_STYLE.test(v) ? v : null;
      return null;
    }
    function gCopy(n) {
      if (n.nodeType === Node.TEXT_NODE) return document.createTextNode(n.data);
      if (n.nodeType !== Node.ELEMENT_NODE || n.namespaceURI !== "http://www.w3.org/1999/xhtml" || !G_TAGS.has(n.localName)) return null;
      const tag = n.localName, out = document.createElement(tag);
      for (const a of [...n.attributes]) {
        if (a.namespaceURI) continue;
        const v = gKeep(tag, a.name, a.value);
        if (v != null) out.setAttribute(a.name, v);
      }
      if (tag === "button") out.setAttribute("type", "button");
      for (const c of [...n.childNodes]) { const k = gCopy(c); if (k) out.append(k); }
      return out;
    }
    function guideNodes(html) {
      const doc = new DOMParser().parseFromString("<!doctype html><html><body>" + html, "text/html");
      const frag = document.createDocumentFragment();
      for (const c of [...doc.body.childNodes]) { const k = gCopy(c); if (k) frag.append(k); }
      return frag;
    }

    // On sign-out nothing read here stays in the page: showSignIn has emptied #main; the rows, the
    // explainer, the search and the filters are dropped, and answers on their way are not drawn.
    function reset() { sess++; view++; rows = null; readAt = null; guide = undefined; cat = "Traditional"; q = ""; tables = {}; root = null; parts = null; }
    return { show, reset };
  })();
