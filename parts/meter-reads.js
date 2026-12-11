  // ---------- Meter Reads: staff upload a sheet of MPXN, supply address and email rows, and each
  // customer gets one "Meter Read Required" email listing their meters. New send reads the sheet in
  // the page (MeterReadsLib with PR_XLSX), asks mr_check what would go (the emails, the rows left out
  // and why, the first email as it would be sent) and sends with mr_send. Recent sends lists
  // mr_recent; a send opens mr_batch and an email opens mr_view. The database checks
  // meter_reads.send on every action, so hiding the tab is tidiness. The rows name customers, their
  // meters and addresses (Red), so they are held in this module's memory only and dropped on sign-out.
  // Each loaded file gets one client_ref: a second press of Send, or a retry after a timeout, sends the
  // same reference, and the database answers the first send instead of making another. Emails are
  // shown in a sandboxed frame (no scripts, no forms, an opaque origin). Inlined into hub.html's
  // script by build.py (the MR_JS include), so it uses the hub's api, me, gen, el, $, say, loading,
  // explain, when and LOGO_PREVIEW.
  const MR = (() => {
    const L = window.MeterReadsLib, X = PR_XLSX;
    const MAX_BYTES = 10 * 1024 * 1024;
    const STATUS = { queued: "Queued", sending: "Sending", sent: "Sent", failed: "Failed" };
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const heading = (f) => (f === "mpxn" ? "MPXN" : f);

    // upload: the loaded file, { name, rows, ref, check, sent }: rows as read, ref its client_ref,
    // check the mr_check answer, sent the mr_send answer once sent. sending while mr_send is on its
    // way. recent: the last mr_recent answer; batch: the open send { id, at, messages }. sess is bumped
    // on sign-out, view on every show, so an answer that arrives after either is not drawn.
    // loadSeq is bumped on every file chosen, so only the newest load's answer is drawn or kept: a check
    // still on its way for an earlier file (the person went to Recent sends and back, and chose another)
    // can never replace the one on screen, and Send posts the rows shown.
    let upload = null, sending = false, recent = null, batch = null, loadSeq = 0;
    let sess = 0, view = 0, hubGen = -1, root = null, parts = null;
    const live = () => hubGen === gen && !!me && !!root && root.isConnected;
    const onView = (n, s0) => n === view && s0 === sess && live();

    function show(it, g) {
      hubGen = g;
      ++view;
      const msg = el("div", { class: "msg", role: "status", "aria-live": "polite", hidden: true });
      const body = el("div", { class: "mr-body" });
      root = el("div", { id: "mr" });
      parts = { msg, body };
      if (it === "recent") {
        const refresh = el("button", { type: "button", class: "btn ghost small", id: "mrRefresh", text: "Refresh" });
        refresh.addEventListener("click", () => readRecent());
        parts.refresh = refresh;
        root.append(el("h1", {}, "Recent ", el("em", { text: "sends" })),
          el("p", { class: "stand", text: "The 50 newest meter read sends. Open a send to see where each email went; open an email to see it as it was sent." }),
          el("div", { class: "mr-meta" }, refresh), msg, body);
        $("main").append(root);
        if (recent) { drawRecent(); return; }
        readRecent();
        return;
      }
      const file = el("input", { type: "file", id: "mrFile", accept: ".xlsx,.xls,.csv" });
      file.disabled = sending;
      file.addEventListener("change", () => loadFile(file));
      parts.file = file;
      const template = el("button", { type: "button", class: "btn ghost small", id: "mrTemplate", text: "Download template" });
      template.addEventListener("click", downloadTemplate);
      root.append(el("h1", {}, "Meter ", el("em", { text: "Reads" })),
        el("p", { class: "stand", text: "Upload a sheet with an MPXN, a supply address and an email address on each row. Each customer gets one Meter Read Required email listing their meters. The template has the three column headings ready to fill in." }),
        el("div", { class: "mr-file" }, el("label", { for: "mrFile", text: "Sheet (.xlsx, .xls or .csv), with a header row and up to 500 rows" }), file, template),
        msg, body);
      $("main").append(root);
      if (upload) drawCheck();
    }

    // The empty template (MeterReadsLib.templateWorkbook): built in the page, nothing asked of the server.
    function downloadTemplate() {
      const url = URL.createObjectURL(new Blob([L.templateWorkbook(X)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const a = el("a", { href: url, download: "Meter read template.xlsx", hidden: true });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }

    // ---------- New send: read the sheet in the page, then mr_check. A new file replaces the last
    // one and gets a new reference; a refusal or a failure leaves nothing from the last file on show.
    async function loadFile(input) {
      const f = input.files && input.files[0];
      if (!f || sending || !parts) return;
      // Emptied, so choosing the same file again (changed since) reads it again.
      input.value = "";
      const n = view, s0 = sess, p = parts, k = ++loadSeq;
      upload = null; p.body.textContent = ""; say(p.msg, "");
      if (f.size > MAX_BYTES) { say(p.msg, "The file is larger than 10 MB.", true); return; }
      let read;
      try {
        const sheet = L.readFirstSheet(X, new Uint8Array(await f.arrayBuffer()), f.name);
        read = L.rowsFromSheet(sheet, X);
      } catch {
        if (k === loadSeq && onView(n, s0)) say(p.msg, "The file could not be read as a spreadsheet.", true);
        return;
      }
      if (k !== loadSeq || !onView(n, s0)) return;
      // A missing column, or two columns under the heading a field would be taken from: stopped here,
      // with nothing checked.
      const ambiguous = read.ambiguous || [];
      if (read.missing.length || ambiguous.length) {
        const words = ambiguous.map((h) => `Two columns are headed ${h}: keep one and load the file again.`);
        if (read.missing.length) {
          const names = read.missing.map(heading);
          const list = names.length === 1 ? `a column headed ${names[0]}` : `columns headed ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
          words.push(`The header row needs ${list}.`);
        }
        say(p.msg, `${words.join(" ")} Nothing was checked.`, true);
        return;
      }
      if (!read.rows.length) { say(p.msg, "The sheet has no rows under its header row.", true); return; }
      input.disabled = true;
      loading(p.body);
      try {
        const check = await api("mr_check", { rows: read.rows });
        if (s0 !== sess || k !== loadSeq) return;
        upload = { name: f.name, rows: read.rows, ref: crypto.randomUUID(), check, sent: null };
        if (!onView(n, s0)) return;
        drawCheck();
      } catch (err) {
        if (k !== loadSeq || !onView(n, s0) || (err && err.signedOut)) return;
        p.body.textContent = "";
        say(p.msg, explain(err), true);
      } finally {
        input.disabled = false;
      }
    }

    function table(cls, heads, rows) {
      return el("div", { class: "mr-tablewrap" }, el("table", { class: "mr-table " + cls },
        el("thead", {}, el("tr", {}, ...heads.map((h) => el("th", { scope: "col", class: h[1] || null, text: h[0] })))),
        el("tbody", {}, ...rows)));
    }
    // Each meter on its own line: the MPXN, then its supply address.
    const meterList = (meters) => el("ul", { class: "mr-meters" },
      ...(Array.isArray(meters) ? meters : []).map((m) => el("li", {}, el("span", { class: "mr-mpxn", text: String(m.mpxn) }), " ", String(m.supply_address))));
    function banner(to) {
      return to ? el("p", { class: "mr-banner", id: "mrBanner" }, "Testing: every email goes to ", el("b", { text: String(to) }), " only.") : null;
    }
    function emailFrame(subject, html, title) {
      const fr = el("iframe", { class: "rw-frame", sandbox: "", title });
      fr.srcdoc = String(html || "").split("cid:dyce-logo").join(LOGO_PREVIEW);
      return el("div", { class: "mail mr-mail" }, el("div", { class: "mail-head" }, el("b", { text: "Subject" }), " ", String(subject || "")), fr);
    }

    // What mr_check said: the emails, the rows left out with their reasons, the first email, and Send.
    function drawCheck() {
      if (!live() || !parts || !upload) return;
      const body = parts.body, c = upload.check || {};
      const emails = Array.isArray(c.emails) ? c.emails : [], skipped = Array.isArray(c.skipped) ? c.skipped : [];
      body.textContent = "";
      const bn = banner(c.redirect_to);
      body.append(el("p", { class: "mr-loaded" }, "Checked ", el("b", { text: upload.name }), `: ${plural(upload.rows.length, "row", "rows")}.`));
      if (bn) body.append(bn);
      body.append(el("h2", { class: "mr-h", id: "mrEmailsHead", text: `${plural(emails.length, "email", "emails")} to send` }));
      if (emails.length) {
        body.append(table("mr-emails", [["Email"], ["Meters"], ["Subject"]],
          emails.map((e) => el("tr", {}, el("td", { class: "mr-to" }, ...breakAt(e.to)), el("td", {}, meterList(e.meters)), el("td", { text: String(e.subject) })))));
      } else {
        body.append(el("p", { class: "empty", text: "None of the rows can be sent. The reasons are below." }));
      }
      if (skipped.length) {
        body.append(el("h2", { class: "mr-h", id: "mrSkippedHead", text: `${plural(skipped.length, "row", "rows")} left out` }),
          table("mr-skipped", [["Row", "n"], ["Reason"]],
            skipped.map((s) => el("tr", {}, el("td", { class: "n", text: String(s.row) }), el("td", { text: String(s.reason) })))));
      }
      if (!emails.length) return;
      if (c.preview_html) {
        body.append(el("h2", { class: "mr-h", text: "The first email" }),
          el("p", { class: "mr-note", text: `The email to ${emails[0].to}, as it would be sent. Its other pictures show only in the email itself.` }),
          emailFrame(emails[0].subject, c.preview_html, "The first email as it would be sent"));
      }
      const send = el("button", { type: "button", class: "btn mr-send", id: "mrSend", text: `Send ${plural(emails.length, "email", "emails")}` });
      const confirmText = el("div", { id: "mrConfirmText" });
      const yes = el("button", { type: "button", class: "btn", id: "mrYes", text: emails.length === 1 ? "Yes, send it" : "Yes, send them" });
      const no = el("button", { type: "button", class: "btn ghost", id: "mrNo", text: "Go back" });
      const confirm = el("div", { class: "msg mr-confirm", id: "mrConfirm", hidden: true }, confirmText, el("div", { class: "actions" }, yes, no));
      const progress = el("div", { class: "msg", id: "mrProgress", role: "status", "aria-live": "polite", hidden: true });
      parts.send = send; parts.confirm = confirm; parts.progress = progress;
      send.disabled = sending || !!upload.sent;
      send.addEventListener("click", () => {
        if (sending || upload.sent) return;
        confirmText.textContent = `Send ${plural(emails.length, "email", "emails")} now? `
          + (c.redirect_to ? `While testing, every one goes to ${c.redirect_to} only. ` : "Each goes to the customer's address, with a copy to the meter read mailbox. ")
          + "You are recorded as the person who sent them.";
        confirm.hidden = false; yes.focus();
      });
      no.addEventListener("click", () => { confirm.hidden = true; send.focus(); });
      yes.addEventListener("click", () => { confirm.hidden = true; sendNow(); });
      body.append(el("div", { class: "mr-sendbox" }, el("div", { class: "actions" }, send), confirm, progress));
      if (upload.sent) sentLine();
    }

    // mr_send with the file's one reference. Send stays off from the press until the answer, and for
    // good once the send is made. A failure leaves the reference as it was, so pressing Send again
    // cannot make a second send.
    async function sendNow() {
      if (sending || !upload || upload.sent) return;
      const n = view, s0 = sess, u = upload, p = parts;
      sending = true; p.send.disabled = true; p.file.disabled = true;
      say(p.progress, "Sending…");
      try {
        const r = await api("mr_send", { client_ref: u.ref, rows: u.rows });
        if (s0 !== sess) return;
        u.sent = r || {};
        recent = null;
        if (onView(n, s0)) sentLine();
      } catch (err) {
        if (s0 !== sess || (err && err.signedOut)) return;
        if (onView(n, s0)) { say(p.progress, `${explain(err)} Pressing Send again cannot send the same emails twice.`, true); p.send.disabled = false; }
      } finally {
        if (s0 === sess) {
          sending = false;
          if (p.file) p.file.disabled = false;
          // The person moved away while it was on its way and is on New send again: that view was
          // drawn while sending, so it is drawn again from what is known now (the sent line, or Send
          // on again after a failure), with the picker on.
          if (!onView(n, s0) && live() && parts && parts.file && upload === u) { parts.file.disabled = false; drawCheck(); }
        }
      }
    }
    function sentLine() {
      const r = upload.sent, count = Number.isInteger(r.email_count) ? r.email_count : 0;
      say(parts.progress, `Queued ${plural(count, "email", "emails")}. Recent sends shows how each one goes.`
        + (r.redirect_to ? ` While testing, every one goes to ${r.redirect_to} only.` : ""));
      parts.send.disabled = true;
    }

    // ---------- Recent sends: mr_recent, the first time it opens in a session, after a send and on Refresh.
    async function readRecent() {
      if (!parts) return;
      const n = view, s0 = sess, p = parts;
      p.refresh.disabled = true;
      loading(p.body); say(p.msg, "");
      try {
        const r = await api("mr_recent");
        if (s0 !== sess) return;
        recent = Array.isArray(r) ? r : [];
        if (!onView(n, s0)) return;
        drawRecent();
      } catch (err) {
        if (!onView(n, s0) || (err && err.signedOut)) return;
        recent = null; batch = null;
        p.body.textContent = "";
        say(p.msg, explain(err), true);
      } finally {
        p.refresh.disabled = false;
      }
    }
    function drawRecent() {
      if (!live() || !parts || !recent) return;
      const body = parts.body;
      body.textContent = "";
      if (!recent.length) { body.append(el("div", { class: "empty", text: "No meter read sends yet." })); return; }
      const num = (v) => el("td", { class: "n", text: String(v == null ? 0 : v) });
      body.append(table("mr-recent", [["When"], ["Sent by"], ["Emails", "n"], ["Meters", "n"], ["Rows left out", "n"], ["Sent", "n"], ["Delivered", "n"], ["Queued", "n"], ["Failed", "n"], ["Bounced", "n"]],
        recent.map((b) => {
          const open = el("button", { type: "button", class: "mr-link", "data-batch": String(b.batch_id), "aria-expanded": String(!!batch && batch.id === b.batch_id), text: when(b.requested_at) });
          const tr = el("tr", { class: batch && batch.id === b.batch_id ? "mr-open" : null },
            el("td", { class: "mr-when" }, open), el("td", { text: String(b.requested_by_name || "") }),
            num(b.email_count), num(b.meter_count), num(b.skipped_count), num(b.sent), num(b.delivered), num(b.queued), num(b.failed), num(b.bounced));
          open.addEventListener("click", (e) => { e.stopPropagation(); openBatch(b); });
          tr.addEventListener("click", () => openBatch(b));
          return tr;
        })));
      const detail = el("div", { class: "mr-detail", id: "mrBatch" });
      parts.detail = detail;
      body.append(detail);
      if (batch) drawBatch();
    }

    // A send: mr_batch, its emails with where each went and how it went; View opens mr_view.
    async function openBatch(b) {
      if (!parts) return;
      const n = view, s0 = sess, p = parts;
      if (batch && batch.id === b.batch_id) { batch = null; drawRecent(); return; }
      batch = { id: b.batch_id, at: b.requested_at, messages: null };
      drawRecent();
      loading(p.detail);
      try {
        const r = await api("mr_batch", { batch_id: b.batch_id });
        if (s0 !== sess || !batch || batch.id !== b.batch_id) return;
        batch.messages = Array.isArray(r) ? r : [];
        if (onView(n, s0)) drawBatch();
      } catch (err) {
        if (!onView(n, s0) || (err && err.signedOut)) return;
        p.detail.textContent = "";
        p.detail.append(el("div", { class: "msg refused", text: explain(err) }));
      }
    }
    function drawBatch() {
      if (!live() || !parts || !batch || !batch.messages) return;
      const d = parts.detail;
      d.textContent = "";
      d.append(el("h2", { class: "mr-h", text: `The send of ${when(batch.at)}` }));
      if (!batch.messages.length) { d.append(el("div", { class: "empty", text: "This send has no emails." })); return; }
      const holder = el("div", { class: "mr-view", id: "mrView" });
      d.append(table("mr-batch", [["To"], ["Meters"], ["Subject"], ["Status"], ["Sent at"], [""]],
        batch.messages.map((m) => {
          const to = el("td", { class: "mr-to" }, ...breakAt(m.intended_to));
          if (m.actual_to && m.actual_to !== m.intended_to) to.append(el("div", { class: "mr-went" }, "went to ", ...breakAt(m.actual_to)));
          const status = el("td", {}, el("span", { class: "state", text: STATUS[m.status] || String(m.status || "") }));
          if (m.delivered) status.append(" ", el("span", { class: "state", text: "Delivered" }));
          if (m.bounced) status.append(" ", el("span", { class: "state", text: "Bounced" }));
          if (m.error) status.append(el("div", { class: "mr-error", text: String(m.error) }));
          const viewBtn = el("button", { type: "button", class: "btn ghost small", "data-message": String(m.message_id), text: "View" });
          viewBtn.addEventListener("click", () => openMessage(m, viewBtn, holder));
          return el("tr", {}, to, el("td", {}, meterList(m.meters)), el("td", { text: String(m.subject || "") }), status,
            el("td", { class: "mr-when", text: m.sent_at ? when(m.sent_at) : "–" }), el("td", {}, viewBtn));
        })), holder);
    }
    async function openMessage(m, btn, holder) {
      const n = view, s0 = sess;
      btn.disabled = true;
      try {
        const r = await api("mr_view", { message_id: m.message_id });
        if (!onView(n, s0) || !holder.isConnected) return;
        if (!r || typeof r.html !== "string") throw { message: "That email could not be read." };
        holder.textContent = "";
        holder.append(emailFrame(r.subject, r.html, "The email as it was sent"));
        holder.scrollIntoView({ block: "nearest" });
      } catch (err) {
        if (!onView(n, s0) || (err && err.signedOut) || !holder.isConnected) return;
        holder.textContent = "";
        holder.append(el("div", { class: "msg refused", text: explain(err) }));
      } finally {
        btn.disabled = false;
      }
    }

    // On sign-out nothing read here stays in the page: showSignIn has emptied #main; the loaded rows,
    // the check, the sends and the emails are dropped, and answers on their way are not drawn.
    function reset() { sess++; view++; upload = null; sending = false; recent = null; batch = null; root = null; parts = null; }
    return { show, reset };
  })();
