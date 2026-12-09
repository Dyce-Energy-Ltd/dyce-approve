// Render the Commission Engine's pages into tools/preview-stub.js, for the hub's preview.
//
//     node tools/ce-preview-pages.mjs <function folder>
//
// <function folder> is supabase/functions/commission-engine in a dyce-spine checkout. The pages are
// drawn by that function's own views (page.ts VIEWS), run here in Node over a stand-in database
// holding invented values only: the invented run of the function's golden/fixtures.json
// ("exceptions": its lines, exceptions, deals, brokers and billing findings), and the runs,
// customers and decisions below, made up for the preview. Nothing connects to a database or reads
// a credential. Each request's answer, or its refusal (a 404 sentence), becomes one entry of the
// stub's CE_PAGES; requests that give the same page share an entry. The lines between the BEGIN and
// END markers in the stub are replaced; nothing else in it changes. Run it again when the views or
// the fixtures change. Node 24 runs the function's .ts modules as they are.
//
// Piece 2 (deciding): every page is drawn twice, for a person who can decide (the stub's Admin
// Example, as Phil Brook before sign-off) and for one who can only view; where the two differ, each
// entry says which it is for ("who"). The deciding pages (/decide, /set-broker, /choose-broker,
// /resolve) are drawn for the decider, at the addresses the drawn Lines and Exceptions pages link and
// submit to, so the preview follows them, and so are the pages their forms go back to. CE_SAY holds
// the function's own sentences (deciding.ts) for the stub's act answers, made here so the stub does
// not copy them by hand.
//
// Piece 3 (building): every page is drawn for four people: one who can decide and build (the stub's
// Admin Example), one who can only decide, one who can only view and one who can only build; an
// entry drawn differently for some of them lists them in "who" ("decide" or "view", with "+build").
// Availability is drawn over the invented reads of the function's own golden grid
// (golden/availability-cases.json, gridRows' first case), with Load set up (an invented stand-in
// token that is never sent anywhere), and each month it links to. The build's and the load's pages
// are drawn in steps ("step" on the request), as the stub answers successive asks: build 41 (June26)
// from Topping up brokers to Finished, build 42 staying live, and load 7 from waiting for GitHub to
// every load ended, its GitHub answers invented here (no request leaves Node).
//
// Piece 5 (Not paid): a sixth person, who can view and record Not paid (the stub's Nia Example), and the Admin Example
// can too ("+notpaid" in "who"). May26, the approved run, carries invented decisions (a current one, one replaced, one
// withdrawn) over the invented lines' ids as its Finance file; the Not paid and record pages are drawn over them, and
// every record page they link to. CE_SAY gains the function's recorded, withdrawn and refusal sentences.
//
// Piece 4 (approving): a fifth person, who can view, check and approve (the stub's Fin Example), and the
// Admin Example can check and approve too ("+approve" in "who"). The Finance checks grid for June26 is drawn
// over invented recompute reads (the ID625 deltas made up from the lines), each line's check form at the
// address the grid links to, line 503's in two steps (its decision 7001, then 7005, as if someone decided it
// again while the form was open), and Finalise for June26 with every gate passing (an invented clear
// gate_findings), its confirm panel included. CE_FILES holds the file op's answers, made by the function's
// own exports.ts over the same invented lines, for each month and both downloads; CE_SAY gains the
// approving sentences and the pin each line's check must carry.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const STUB = join(dirname(fileURLToPath(import.meta.url)), 'preview-stub.js');
const BEGIN = '  // BEGIN COMMISSION ENGINE PAGES';
const END = '  // END COMMISSION ENGINE PAGES';
const NOW = new Date('2026-11-13T10:00:00Z');

if (process.argv.length !== 3) {
  console.error('usage: node tools/ce-preview-pages.mjs <dyce-spine>/supabase/functions/commission-engine');
  process.exit(2);
}
const folder = resolve(process.argv[2]);
const load = (name) => import(pathToFileURL(join(folder, name)).href);
const { VIEWS } = await load('page.ts');
const { UserError } = await load('core.ts');
const { LINES_PAGE_SIZE } = await load('db.ts');
const { dealsFromRows, makeResolver } = await load('exceptions-data.ts');
const { lineMatches, searchTerms } = await load('filters.ts');
const { sumDec } = await load('format.ts');
const say = await load('deciding.ts');
const { goldenCases } = await load('golden-cases.ts');
const { makeAvailabilityView } = await load('availability.ts');
const { makeLoadJobView, newRun, WORKFLOWS, LIVE: LOAD_LIVE, hhmm } = await load('load.ts');
const { STARTED } = await load('build-job.ts');
const { files: fileAnswer } = await load('exports.ts');
const { checkRecordedMessage, CHECK_STALE } = await load('writes.ts');
const { CHOOSE_OUTCOME_REFUSAL, NOTE_REQUIRED_REFUSAL } = await load('recompute.ts');
const { checkOutcome } = await load('billing.ts');
const { approvedMessage, countsMovedRefusal } = await load('finalise.ts');
const { npRecorded, npWithdrawn, NP_NO_REASON, NP_NO_LINES, NP_STALE } = await load('writes.ts');
const FIX = JSON.parse(readFileSync(join(folder, 'golden', 'fixtures.json'), 'utf8')).exceptions;

const copy = (v) => JSON.parse(JSON.stringify(v));

// Who the pages are drawn for, each with the stub's name for them: the stub's Admin Example, who can
// decide and build, someone who can only decide, someone who can only view and someone who can only build.
// Piece 4: the approving flags (canFinanceCheck, canApprove, canDownload) for the Admin Example and Fin Example.
// canView, canOpenFinance and canOpenFinalise are core.ts whoFor's answers for each person's ticks in the stub,
// where viewing, deciding, building and approving all count as signed off (preview-stub.js ceSignedOff):
// Lines and Exceptions open with view or decide, Finance checks with view or Finance check, Finalise with view
// or Approve. Bea Example holds Build alone, so none of the three opens for her.
// Piece 5 (Not paid): canRecordNotPaid (the tick, and the piece signed off, which the stub counts it as) and
// canOpenNotPaid (View or the tick) for each person; only Admin Example and Nia Example hold the tick.
const NO_NP = { canRecordNotPaid: false, canOpenNotPaid: false };
const NO_APPROVING = { canFinanceCheck: false, canApprove: false, canDownload: false };
const APPROVING = { canFinanceCheck: true, canApprove: true, canDownload: true };
const OPENS_ALL = { canView: true, canOpenFinance: true, canOpenFinalise: true };
const ADMIN = { email: 'admin.example@dyce-energy.co.uk', canDecide: true, canBuild: true, ...APPROVING, ...OPENS_ALL,
  canRecordNotPaid: true, canOpenNotPaid: true };
const PEOPLE = [['decide+build+approve+notpaid', ADMIN], ['decide', { email: 'dee.example@dyce-energy.co.uk', canDecide: true, canBuild: false,
    ...NO_APPROVING, ...NO_NP, canView: true, canOpenFinance: false, canOpenFinalise: false }],
  ['view', { email: 'cy.example@dyce-energy.co.uk', canDecide: false, canBuild: false, ...NO_APPROVING, ...OPENS_ALL, canOpenNotPaid: true, canRecordNotPaid: false }],
  ['view+build', { email: 'bea.example@dyce-energy.co.uk', canDecide: false, canBuild: true, ...NO_APPROVING,
    ...NO_NP, canView: false, canOpenFinance: false, canOpenFinalise: false }],
  ['view+approve', { email: 'fin.example@dyce-energy.co.uk', canDecide: false, canBuild: false, ...APPROVING, ...OPENS_ALL,
    canOpenNotPaid: true, canRecordNotPaid: false }],
  ['view+notpaid', { email: 'nia.example@dyce-energy.co.uk', canDecide: false, canBuild: false, ...NO_APPROVING, ...OPENS_ALL,
    canOpenNotPaid: true, canRecordNotPaid: true }]];

// ---- the invented runs: June26 is the fixtures' run; Mar26 records the wrong usage month.
const JUNE = '11111111-1111-4111-8111-111111111111';
const run = (o) => ({ consumption_month: null, id625_source_month: null, source_files: [], built_by: 'builder',
  approved_by: null, approved_at: null, ...o });
const RUNS = [
  run({ run_id: JUNE, month_token: 'June26', revision: 2, consumption_month: 'June 2026', id625_source_month: '2026-06-15',
    status: 'draft', built_at: '2026-07-02T09:30:00.000Z',
    source_files: [{ name: 'ID625 June 2026 example.xlsx', size: 48211, sha256: '5f0c0a7e1c9b4d2a8e6f3b1d0c9a8e7f6d5c4b3a2918f7e6d5c4b3a291807f6e' }] }),
  run({ run_id: '11111111-1111-4111-8111-111111111110', month_token: 'June26', revision: 1, consumption_month: 'June 2026',
    id625_source_month: '2026-06-15', status: 'in_review', built_at: '2026-07-01T16:05:00.000Z' }),
  run({ run_id: '22222222-2222-4222-8222-222222222222', month_token: 'May26', revision: 1, consumption_month: 'May 2026',
    id625_source_month: '2026-05-15', status: 'approved', built_at: '2026-06-02T10:00:00.000Z',
    approved_by: 'ana@example.test', approved_at: '2026-06-05T14:10:00.000Z' }),
  run({ run_id: '33333333-3333-4333-8333-333333333333', month_token: 'Apr26', revision: 1, consumption_month: 'April 2026',
    id625_source_month: '2026-04-15', status: 'sent', built_at: '2026-05-01T09:15:00.000Z',
    approved_by: 'ana@example.test', approved_at: '2026-05-06T11:00:00.000Z' }),
  run({ run_id: '44444444-4444-4444-8444-444444444444', month_token: 'Mar26', revision: 1, consumption_month: 'February 2026',
    id625_source_month: '2026-03-16', status: 'invoiced', built_at: '2026-04-01T09:00:00.000Z',
    approved_by: 'pat@example.test', approved_at: '2026-04-03T15:30:00.000Z' }),
];
const newestFirst = (a, b) => (a.built_at < b.built_at ? 1 : a.built_at > b.built_at ? -1 : 0);

// ---- the June26 lines: the fixtures' lines with the columns the Lines page adds, made up.
const CUSTOMERS = ['Example Bakery Ltd', 'Example Joinery Ltd', 'Example Dental Care', 'Example Florists', 'Example Garage Ltd',
  'Example Print Shop', 'Example Cafe Ltd', 'Example Vets', 'Example Hardware', 'Example Opticians', 'Example Pharmacy',
  'Example Salon', 'Example Laundry', 'Example Butchers', 'Example Fitness Ltd', 'Example Books', 'Example Farm Shop',
  'Example Studio', 'Example Tiles Ltd'];
const DECIDED_AT = { 7001: '2026-07-03T10:12:00.000Z', 7002: '2026-07-03T10:20:00.000Z', 7003: '2026-07-04T08:45:00.000Z',
  7004: '2026-07-04T09:05:00.000Z' };
const LINES = FIX.lines.map((l, i) => ({
  line_id: l.line_id, run_id: JUNE, run_month_token: 'June26', run_revision: 2, run_status: 'draft', source: l.source,
  supplier_id: l.supplier_id, line_ref: l.line_ref, contract_id: l.contract_id, mpxn: l.mpxn, customer_name: CUSTOMERS[i],
  broker_name: l.effective_broker_name, broker_id: l.broker_id, account_number: `ACC-${l.line_id}`, fuel: 'Electricity',
  contract_start: l.contract_start, contract_end: l.contract_end, usage_kwh_in_month: l.usage_kwh_in_month,
  contract_days_in_month: '30', contract_days_accumulated: '456', uplift_ur_ppkwh: l.uplift_ur_ppkwh,
  uplift_sc_ppday: l.uplift_sc_ppday, broker_due_gbp: l.broker_due_gbp, rule_pay: l.rule_pay, rule_comments: l.rule_comments,
  flags: 'OK', current_decision_id: l.current_decision_id, decided_pay: l.decided_pay, decided_by: l.decided_by,
  decided_at: l.current_decision_id ? DECIDED_AT[l.current_decision_id] : null, decided_reason: l.decided_reason,
  effective_broker_id: l.effective_broker_id, effective_broker_name: l.effective_broker_name,
}));
const DECISIONS = LINES.filter((l) => l.current_decision_id).map((l) => ({
  decision_id: l.current_decision_id, line_id: l.line_id, line_text: `${l.supplier_id} ${l.line_ref}`, decided_pay: l.decided_pay,
  reason: l.decided_reason ?? (l.decided_pay === 'Yes' ? 'Checked against the deal.' : 'Not due this month.'),
  decided_by: l.decided_by ?? 'sam@example.test', decided_at: DECIDED_AT[l.current_decision_id], supersedes: null,
})).sort((a, b) => (a.decided_at < b.decided_at ? 1 : -1));

// ---- the stand-in database, answering as db.ts does over these values.
const linesOf = (runId) => (runId === JUNE ? LINES : []);
const found = (line, search) => searchTerms(search).every((term) => [line.contract_id, line.mpxn, line.customer_name,
  line.effective_broker_name, line.line_ref, line.account_number].some((v) => (v ?? '').toLowerCase().includes(term.toLowerCase())));
const picked = (runId, sel, search) => linesOf(runId).filter((l) => lineMatches(l, sel) && found(l, search));
const byLineId = (a, b) => Number(a.line_id) - Number(b.line_id);
function ordered(rows, order) {
  const keys = [...order, { column: 'effective_broker_name', desc: false }, { column: 'line_ref', desc: false }];
  return rows.slice().sort((a, b) => {
    for (const k of keys) {
      const x = a[k.column] ?? '', y = b[k.column] ?? '';
      if (x !== y) return (x < y ? -1 : 1) * (k.desc ? -1 : 1);
    }
    return Number(b.line_id) - Number(a.line_id);
  });
}
const currentRun = (token) => RUNS.filter((r) => r.month_token === token).sort((a, b) => b.revision - a.revision)[0] ?? null;
const db = {
  runs: async ({ status, search, page }) => {
    const words = search.split(/\s+/).filter(Boolean).map((w) => w.toLowerCase());
    const rows = RUNS.filter((r) => (!status || r.status === status) && words.every((w) => r.month_token.toLowerCase().includes(w)))
      .sort(newestFirst);
    return { rows: copy(rows.slice((page - 1) * 100, page * 100)), count: rows.length };
  },
  runUsageRows: async () => RUNS.slice().sort(newestFirst).map((r) => ({ monthToken: r.month_token, consumptionMonth: r.consumption_month })),
  run: async (id) => copy(RUNS.find((r) => r.run_id === id) ?? null),
  selectedToken: async (q) => {
    const asked = q.run && q.run.length ? q.run[q.run.length - 1] : '';
    return asked || RUNS.slice().sort(newestFirst)[0].month_token;
  },
  monthTokens: async () => [...new Set(RUNS.slice().sort(newestFirst).map((r) => r.month_token))],
  currentRun: async (token) => copy(currentRun(token)),
  lineChoices: async (runId) => {
    const rows = linesOf(runId);
    return { reasons: rows.map((l) => l.rule_comments), brokers: rows.map((l) => ({ id: l.effective_broker_id, name: l.effective_broker_name })),
      sources: rows.map((l) => l.source) };
  },
  lines: async (runId, sel, search, order, page) =>
    copy(ordered(picked(runId, sel, search), order).slice((page - 1) * LINES_PAGE_SIZE, page * LINES_PAGE_SIZE)),
  lineAmounts: async (runId, sel, search) => picked(runId, sel, search).map((l) => l.broker_due_gbp),
  payableRows: async (runId) => linesOf(runId).map((l) => ({ rulePay: l.rule_pay, decidedPay: l.decided_pay, due: l.broker_due_gbp })),
  line: async (id) => copy(LINES.find((l) => l.line_id === id) ?? null),
  decisions: async ({ pay, page }) => {
    const rows = DECISIONS.filter((d) => !pay || d.decided_pay === pay);
    return { rows: copy(rows.slice((page - 1) * 100, page * 100)), count: rows.length };
  },
  decision: async (id) => copy(DECISIONS.find((d) => d.decision_id === id) ?? null),
  runExceptions: async (runId) => (runId === JUNE ? copy(FIX.exceptions) : []),
  runLines: async (runId) => (runId === JUNE ? FIX.lines.map((l) => ({ ...copy(l), entered_uplift: null })) : []),
  enteredUplifts: async () => copy(FIX.enteredUplifts),
  dealsByMeter: async () => dealsFromRows(copy(FIX.deals)),
  brokerResolver: async () => makeResolver(copy(FIX.brokers), copy(FIX.aliases)),
  billingFacts: async () => copy(FIX.billing),
  // Deciding (piece 2): the reads the /decide, /set-broker, /choose-broker and /resolve pages make.
  decideScope: async (token, sel, search) => {
    const r = currentRun(token);
    return (r ? picked(r.run_id, sel, search) : []).slice().sort(byLineId)
      .map((l) => ({ lineId: l.line_id, decisionId: l.current_decision_id }));
  },
  decideRows: async (ids) => LINES.filter((l) => ids.includes(l.line_id)).sort(byLineId).map((l) => ({
    line_id: l.line_id, line_ref: l.line_ref, run_id: l.run_id, month_token: l.run_month_token, run_status: l.run_status,
    superseded: false, broker_due_gbp: l.broker_due_gbp, rule_pay: l.rule_pay, decided_pay: l.decided_pay,
    decided_by: l.decided_by, current_decision_id: l.current_decision_id })),
  payableNow: async (token) => {
    const r = currentRun(token);
    return sumDec(['0.00', ...(r ? linesOf(r.run_id) : []).filter((l) => l.broker_due_gbp !== null &&
      (l.decided_pay || l.rule_pay) === 'Yes').map((l) => l.broker_due_gbp)]);
  },
  exceptionForFix: async (id, code) => {
    const e = FIX.exceptions.find((x) => x.exception_id === id && x.code === code);
    if (!e) return null;
    const l = LINES.find((x) => x.line_ref === e.subject);
    return copy({ exception_id: e.exception_id, code: e.code, subject: e.subject, detail: e.detail ?? null,
      resolved_at: e.resolved_at ?? null, resolved_by: e.resolved_by ?? null, resolution: e.resolution ?? null,
      run_id: JUNE, month_token: 'June26', run_status: 'draft',
      line: l ? { line_id: l.line_id, line_ref: l.line_ref, supplier_id: l.supplier_id, contract_id: l.contract_id,
        mpxn: l.mpxn, customer_name: l.customer_name, contract_start: l.contract_start, broker_due_gbp: l.broker_due_gbp,
        effective_broker_id: l.effective_broker_id, effective_broker_name: l.effective_broker_name } : null });
  },
  // One invented snapshot deal on any meter.
  dealsOnMeter: async () => [{ hubspot_id: '90000004', contract_start_date: '2026-04-01', contract_end_date: '2028-03-31',
    live_status: 'Live', broker_name: 'Example Brokers Ltd' }],
  brokerChoices: async () => FIX.brokers.filter(([, id]) => id !== null).map(([key, id, name]) => ({ key, id, name }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)),
  exceptionsByIds: async (ids) => FIX.exceptions.filter((e) => ids.includes(e.exception_id))
    .sort((a, b) => Number(a.exception_id) - Number(b.exception_id))
    .map((e) => ({ exception_id: e.exception_id, resolved_at: e.resolved_at ?? null, month_token: 'June26' })),
  // Building (piece 3): the Availability reads, the build jobs and the load job (below).
  availabilityArrears: async () => copy(READS.arrears),
  availabilityUpfront: async () => copy(READS.upfront),
  availabilityVoltx: async () => copy(READS.voltx),
  availabilityContractBook: async () => copy(READS.contract_book),
  availabilityUpfrontList: async () => copy(READS.upfront_list),
  availabilityRuns: async () => copy(READS.runs),
  liveLoad: async () => null,
  buildJob: async (id) => copy(BUILD_JOBS[id] ?? null),
  loadJob: async (id) => copy(LOAD_JOBS[id] ?? null),
  // Approving (piece 4): the Finance checks reads, Finalise's clear gate, and the downloads' reads.
  recomputeInputs: async (runId) => ({ missing: null,
    spine: linesOf(runId).map((l) => ({ line_id: l.line_id, in_arrears: l.source === 'Yu Energy', in_upfront: false,
      usage_kwh_delta: DELTAS[l.line_id] ?? l.usage_kwh_in_month, days_delta: l.usage_kwh_in_month === null ? null : '30' })),
    lines: linesOf(runId).map((l) => ({ line_id: l.line_id, run_id: l.run_id, source: l.source, broker_due_gbp: l.broker_due_gbp,
      rule_pay: l.rule_pay, rule_comments: l.rule_comments, contract_end: l.contract_end, effective_broker_id: l.effective_broker_id,
      effective_broker_name: l.effective_broker_name, customer_name: l.customer_name, mpxn: l.mpxn, uplift_ur_ppkwh: l.uplift_ur_ppkwh,
      uplift_sc_ppday: l.uplift_sc_ppday, current_decision_id: l.current_decision_id, decided_pay: l.decided_pay,
      decided_by: l.decided_by, decided_reason: l.decided_reason })) }),
  financeChecks: async () => [],
  lineChecks: async (runId, lineId) => (lineId === '503' ? copy(LINE_503_CHECKS) : []),
  gateFindings: async (runId) => (RUNS.some((r) => r.run_id === runId) ? copy(CLEAR_GATE) : null),
  gateCounts: async (runId) => (RUNS.some((r) => r.run_id === runId) ? { undecided_maybe: 0, blocking: 0 } : null),
  brokerNames: async (ids) => new Map(LINES.filter((l) => ids.includes(l.effective_broker_id)).map((l) => [l.effective_broker_id, l.effective_broker_name])),
  finaliseLookups: async () => ({ labels: [], exceptions: [], brokerKeys: new Map(), lineIds: [] }),
  exportLines: async (runId) => (runId === JUNE || runId === MAY ? LINES.slice().sort((a, b) =>
    (a.source < b.source ? -1 : a.source > b.source ? 1 : a.line_ref < b.line_ref ? -1 : a.line_ref > b.line_ref ? 1 : 0))
    .map((l) => ({ contract_id: l.contract_id, mpxn: l.mpxn, customer_name: l.customer_name, account_number: l.account_number,
      contract_start: l.contract_start, contract_end: l.contract_end, usage_kwh_in_month: l.usage_kwh_in_month,
      contract_days_in_month: l.contract_days_in_month, contract_days_accumulated: l.contract_days_accumulated,
      uplift_ur_ppkwh: l.uplift_ur_ppkwh, uplift_sc_ppday: l.uplift_sc_ppday, fuel: l.fuel, flags: l.flags, source: l.source,
      broker_due_gbp: l.broker_due_gbp, rule_pay: l.rule_pay, rule_comments: l.rule_comments, decided_pay: l.decided_pay,
      decided_by: l.decided_by, decided_at: l.decided_at, effective_broker_id: l.effective_broker_id })) : []),
  currentInvoices: async () => [],
  // Not paid (piece 5): May26, the approved run, has the invented decisions below, over the invented lines' ids as its
  // Finance file; no other run has any, so no other page changes.
  notPaid: async (runId) => copy(runId === MAY ? NOT_PAID : []),
  notPaidLines: async () => new Map(),
  financeFileLines: async (runId) => (runId === MAY ? LINES.filter((l) => l.effective_broker_id !== null)
    .map((l) => ({ line_id: l.line_id, effective_broker_id: l.effective_broker_id, amount_gbp: l.broker_due_gbp })) : []),
  loadUpdate: async (id, loads, finished, message) => {
    const j = LOAD_JOBS[id];
    if (loads !== null) j.loads = copy(loads);
    if (finished && j.finished_at === null) j.finished_at = NOW.toISOString();
    if (message !== null) j.message = message;
    return { outcome: 'written' };
  },
};

// ---- approving (piece 4): invented recompute deltas (a few lines differ from the run), an earlier check on
// line 503, and a gate with nothing outstanding. May26's downloads read the same invented lines.
const MAY = '22222222-2222-4222-8222-222222222222';
const NP_LINE = (id) => { const l = LINES.find((x) => x.line_id === id); return { line_id: id, line_ref: l.line_ref, amount_gbp: l.broker_due_gbp }; };
const NOT_PAID = [
  { not_paid_id: '9001', broker_id: 12, reason: 'Broker agreement ended; Finance confirmed by email.', withdraws: false, supersedes: null,
    recorded_by: 'phil@example.test', recorded_at: '2026-06-06T09:00:00.000Z', current: true, lines: ['501', '505'].map(NP_LINE) },
  { not_paid_id: '9002', broker_id: 31, reason: 'Held pending a contract query.', withdraws: false, supersedes: null,
    recorded_by: 'phil@example.test', recorded_at: '2026-06-06T09:05:00.000Z', current: false, lines: ['503'].map(NP_LINE) },
  { not_paid_id: '9003', broker_id: 31, reason: 'Contract query not resolved; still held.', withdraws: false, supersedes: '9002',
    recorded_by: 'phil@example.test', recorded_at: '2026-06-07T10:30:00.000Z', current: true, lines: ['503'].map(NP_LINE) },
  { not_paid_id: '9004', broker_id: 7, reason: 'Duplicate of an earlier payment.', withdraws: false, supersedes: null,
    recorded_by: 'phil@example.test', recorded_at: '2026-06-06T09:10:00.000Z', current: false, lines: ['511'].map(NP_LINE) },
  { not_paid_id: '9005', broker_id: 7, reason: 'Duplicate was a different month; pay it.', withdraws: true, supersedes: '9004',
    recorded_by: 'phil@example.test', recorded_at: '2026-06-07T11:00:00.000Z', current: false, lines: [] },
];
const DELTAS = { 505: '12000.000000', 507: '1000.000000', 512: '1100.000000' };
const LINE_503_CHECKS = [{ check_id: '8001', check_type: 'recompute', outcome: 'queried', reported_value: '18.520000',
  recomputed_value: '18.517500', variance: '0.002500', note: 'Asked Yu for the July statement.', checked_by: 'fin.example@dyce-energy.co.uk',
  checked_at: '2026-11-12T09:30:00.000000Z' }];
// The decision each line's check must pin, as the stub checks it (line 503's moves in its second step).
const CHECK_PINS = Object.fromEntries(LINES.map((l) => [l.line_id, l.current_decision_id ?? '']));
const CLEAR_GATE = { undecided_maybe: 0, other_blocking: 0, billing: { missing: [], no_prefix: [], no_figure: [] }, unbrokered: [], open: {} };

// ---- building (piece 3): the golden grid's invented reads, two builds and a load, all made up.
const READS = goldenCases('gridRows', 'availability-cases.json')[0].args[1];
const at = (seconds) => new Date(NOW.getTime() - seconds * 1000).toISOString();
const job = (o) => ({ build_job_id: '41', month_token: 'June26', requested_by: ADMIN.email, requested_at: at(20),
  started_at: at(19), heartbeat_at: at(2), finished_at: null, status: 'running', stage: null, stage_detail: null, message: null,
  run_id: null, revision: null, counts: null, ...o });
const BUILD_STEPS = [
  job({ stage: 'Topping up brokers', stage_detail: '' }),
  job({ stage: 'Reading the ID625 statements', stage_detail: '' }),
  job({ stage: 'Saving', stage_detail: '1,234 lines' }),
  job({ status: 'succeeded', stage: 'Saving', stage_detail: '1,234 lines', finished_at: at(1), run_id: '55555555-5555-4555-8555-555555555555',
    revision: 3, counts: { yu: { Yes: 812, No: 41, Maybe: 156 }, voltx: { Yes: 198, No: 6, Maybe: 21 } } }),
];
const BUILD_JOBS = { 42: job({ build_job_id: '42', stage: 'Reading HubSpot deals', stage_detail: '' }) };
const LOADER = 'example-loader';
const LOAD_JOBS = { 7: { load_job_id: '7', month_token: 'June26', requested_by: ADMIN.email, requested_at: at(120),
  loads: WORKFLOWS.map((w) => newRun(w, '2026-06-01', at(119), LOADER)), finished_at: null, message: null } };
// GitHub as the load's page sees it at each step: no run yet, running, ended (one workflow since dyce-spine #300).
let loadStep = 0;
const RUN_IDS = { 'Dyce-Energy-Ltd/dyce-data-pipelines': 9100000001 };
const runOf = (repo, status, conclusion) => ({ id: RUN_IDS[repo], created_at: at(110).slice(0, 19) + 'Z', event: 'workflow_dispatch',
  html_url: `https://github.com/${repo}/actions/runs/${RUN_IDS[repo]}`, triggering_actor: { login: LOADER }, status, conclusion });
const GITHUB = {
  token: () => 'preview-stand-in',
  fetch: async (url) => {
    const m = /^https:\/\/api\.github\.com\/repos\/([^/]+\/[^/]+)\/actions\/(workflows\/[^/]+\/runs|runs\/\d+)/.exec(url);
    if (!m) return { status: 404, text: async () => '' };
    const body = m[2].startsWith('workflows') ? { workflow_runs: loadStep === 0 ? [] : [runOf(m[1], 'in_progress', null)] }
      : runOf(m[1], 'completed', 'success');
    return { status: 200, text: async () => JSON.stringify(body) };
  },
};

// ---- the requests the preview answers: the four pages, a filter, a month, and the details.
const REQUESTS = [
  ['/runs', {}], ['/runs', { status: ['approved'] }],
  ['/run', { id: [JUNE] }], ['/run', { id: ['44444444-4444-4444-8444-444444444444'] }],
  ['/run', { id: ['22222222-2222-4222-8222-222222222222'] }],
  ['/lines', {}], ['/lines', { run: ['June26'] }], ['/lines', { run: ['June26'], outcome: ['Maybe', 'Yes'] }],
  ['/lines', { run: ['May26'] }],
  ['/line', { id: ['501'] }], ['/line', { id: ['512'] }],
  ['/exceptions', {}], ['/exceptions', { run: ['June26'] }],
  ['/decisions', {}], ['/decisions', { decided_pay: ['Yes'] }],
  ['/decision', { id: ['7003'] }],
  ['/line', { id: ['999'] }],
  ['/finance', {}], ['/finance', { run: ['June26'], p: ['1'] }], ['/finance', { run: ['May26'] }],
  ['/finalise', {}], ['/finalise', { run: ['June26'] }], ['/finalise', { run: ['June26'], confirm: ['1'] }],
  ['/finalise', { run: ['May26'] }],
  ['/not-paid', {}], ['/not-paid', { run: ['June26'] }], ['/not-paid', { run: ['May26'] }],
  ['/not-paid-record', { run: ['May26'] }], ['/not-paid-record', { run: ['June26'] }],
];

// A request's query from an address's or a form's pairs, every value kept.
function queryOf(pairs) {
  const q = {};
  for (const [k, v] of pairs) (q[k] ??= []).push(v);
  return q;
}
// The five entities esc() writes, back to text.
const unesc = (v) => v.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>')
  .replaceAll('&amp;', '&');

// The views drawn here with a stand-in for GitHub: Availability (Load set up) and the load's page.
const VIEW = { ...VIEWS, '/availability': makeAvailabilityView(GITHUB), '/load-job': makeLoadJobView(GITHUB) };
async function draw(path, query, who) {
  try {
    const page = await VIEW[path](db, query, NOW, who);
    return { status: 200, title: page.title, html: page.html };
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    return { status: e.status, error: e.message };
  }
}

const answers = [];
const asked = new Set();
function keep(path, query, answer, step) {
  const who = JSON.stringify(answer.who ?? null);
  const same = answers.find((a) => JSON.stringify(a.who ?? null) === who && a.status === answer.status && a.title === answer.title &&
    a.html === answer.html && a.error === answer.error);
  const request = step === undefined ? { path, query } : { path, query, step };
  if (same) same.requests.push(request);
  else answers.push(answer.who ? { who: answer.who, requests: [request], ...answer } : { requests: [request], ...answer });
}
// A page for the four people: one entry when they all see the same, else one for each page seen,
// listing who sees it.
async function both(path, query) {
  const key = path + JSON.stringify(query);
  if (asked.has(key)) return null;
  asked.add(key);
  const seen = [];
  for (const [label, who] of PEOPLE) {
    const page = await draw(path, query, who);
    const same = seen.find((x) => x.page.html === page.html && x.page.error === page.error && x.page.status === page.status);
    if (same) same.who.push(label); else seen.push({ page, who: [label] });
  }
  if (seen.length === 1) keep(path, query, seen[0].page);
  else for (const x of seen) keep(path, query, { ...x.page, who: x.who });
  return seen[0].page;
}

const drawn = [];
for (const [path, query] of REQUESTS) {
  const page = await both(path, query);
  if (page && page.html) drawn.push(page.html);
}

// Not paid: every record page the drawn Not paid pages link to (a broker's lines, a decision replaced), and the pages
// those link to, for the people who can record (the others are refused, which is kept too).
for (let pass = 0; pass < 3; pass++) {
  for (const html of drawn.slice()) {
    for (const m of html.matchAll(/href="(\/not-paid(?:-record)?\?[^"]*)"/g)) {
      const u = new URL(unesc(m[1]), 'https://ce.invalid');
      const page = await both(u.pathname, queryOf(u.searchParams));
      if (page && page.html) drawn.push(page.html);
    }
  }
}

// The deciding pages, at the addresses the decider's pages lead to: every link to one of them, the
// bulk form's /decide for the first two lines (Yes) and for all the lines (No), and Choose broker by
// its address (nothing links to it: the Exceptions page posts its own form).
const deciding = new Map();
const add = (path, query) => deciding.set(path + JSON.stringify(query), [path, query]);
for (const html of drawn) {
  for (const m of html.matchAll(/href="(\/(?:set-broker|choose-broker|resolve|decide)\?[^"]*)"/g)) {
    const u = new URL(unesc(m[1]), 'https://ce.invalid');
    add(u.pathname, queryOf(u.searchParams));
  }
  const bulk = /<form method="get" action="\/decide" class="ce-bulk">(.*?)<div class="ce-bulk-acts">/.exec(html);
  if (bulk) {
    const fields = [...bulk[1].matchAll(/<input type="hidden" name="([^"]*)" value="([^"]*)">/g)].map((h) => [h[1], unesc(h[2])]);
    add('/decide', queryOf([...fields, ['line', '501'], ['line', '502'], ['pay', 'Yes']]));
    add('/decide', queryOf([...fields, ['all', '1'], ['pay', 'No']]));
  }
}
add('/choose-broker', { exception: ['9001'], next: ['/exceptions?run=June26'] });
for (const [path, query] of deciding.values()) {
  const page = await draw(path, query, ADMIN);
  keep(path, query, page);
  // Where its forms and links go back to, so the preview can follow them.
  for (const m of (page.html ?? '').matchAll(/name="next" value="([^"]*)"/g)) {
    const u = new URL(unesc(m[1]), 'https://ce.invalid');
    await both(u.pathname, queryOf(u.searchParams));
  }
}
// After Exceptions' own forms, the page goes to their `next`.
for (const html of drawn) {
  for (const m of html.matchAll(/<form method="post" action="[^"]*">(?:<input type="hidden" name="[^"]*" value="[^"]*">)*/g)) {
    for (const n of m[0].matchAll(/name="next" value="([^"]*)"/g)) {
      const u = new URL(unesc(n[1]), 'https://ce.invalid');
      await both(u.pathname, queryOf(u.searchParams));
    }
  }
}

// Building: Availability, each month it links to, and the job pages step by step.
const availability = await both('/availability', {});
for (const m of (availability.html ?? '').matchAll(/href="(\/availability-month\?[^"]*)"/g)) {
  const u = new URL(unesc(m[1]), 'https://ce.invalid');
  await both(u.pathname, queryOf(u.searchParams));
}
for (const [i, b] of BUILD_STEPS.entries()) {
  BUILD_JOBS[41] = b;
  keep('/build-job', { id: ['41'] }, await draw('/build-job', { id: ['41'] }, ADMIN), i);
}
keep('/build-job', { id: ['42'] }, await draw('/build-job', { id: ['42'] }, ADMIN), 0);
for (loadStep = 0; loadStep < 3; loadStep++) {
  keep('/load-job', { id: ['7'] }, await draw('/load-job', { id: ['7'] }, ADMIN), loadStep);
}

// Approving: each line's check form, at the address the Check links on the grid give, for the person who
// can check; line 503's in two steps, its decision moved to 7005 between them.
const finance = answers.find((a) => a.requests.some((r) => r.path === '/finance' && JSON.stringify(r.query) === '{}') &&
  (a.who ?? []).includes('decide+build+approve+notpaid'));
for (const m of (finance?.html ?? '').matchAll(/href="(\/finance-check\?[^"]*)"/g)) {
  const u = new URL(unesc(m[1]), 'https://ce.invalid');
  const query = queryOf(u.searchParams);
  if (query.line[0] !== '503') { keep(u.pathname, query, await draw(u.pathname, query, ADMIN)); continue; }
  keep(u.pathname, query, await draw(u.pathname, query, ADMIN), 0);
  const l = LINES.find((x) => x.line_id === '503');
  const was = { ...l };
  Object.assign(l, { current_decision_id: '7005', decided_pay: 'No', decided_by: 'sam@example.test', decided_reason: 'Not due this month.' });
  keep(u.pathname, query, await draw(u.pathname, query, ADMIN), 1);
  CHECK_PINS['503'] = '7005';
  Object.assign(l, was);
}
// The file op's answers: exports.ts over the stand-in reads, for every month and both downloads.
const FILES = {};
for (const token of [...new Set(RUNS.map((r) => r.month_token))]) {
  for (const kind of ['workbook', 'finance']) {
    try {
      FILES[`${kind}|${token}`] = { status: 200, ...await fileAnswer({ db, session: null, body: {}, kind, run: token }) };
    } catch (e) {
      if (!(e instanceof UserError)) throw e;
      FILES[`${kind}|${token}`] = { status: e.status, error: e.message };
    }
  }
}

// The function's own sentences, for the stub's act answers.
const SAY = {
  noReason: say.validate('No', ''),
  noNote: say.validateResolution(''),
  stale: say.staleMessage([{ lineId: '512', lineRef: 'YU-9100000012-2026-06', decidedBy: 'sam@example.test',
    decidedAt: '2026-11-13T09:58:00.000Z' }]),
  settled: say.alreadySettledRefusal(44, '<img src=x onerror=alert(1)>'),
  fixSaved: say.fixSavedMessage(true),
  chosen1: say.chosenMessage(1),
  uplift15: say.upliftSavedMessage('1.5', '0'),
  marked1Yes: say.markedMessage(1, 'Yes'), marked1No: say.markedMessage(1, 'No'),
  marked2Yes: say.markedMessage(2, 'Yes'), marked2No: say.markedMessage(2, 'No'),
  resolved1: say.resolvedMessage(1, 0), resolved2: say.resolvedMessage(2, 0),
  buildStarted: STARTED,
  loadLive: LOAD_LIVE.replace('{at}', hhmm(LOAD_JOBS[7].requested_at)).replace('{who}', ADMIN.email),
  checkChoose: CHOOSE_OUTCOME_REFUSAL,
  checkNote: NOTE_REQUIRED_REFUSAL,
  checkStale: CHECK_STALE,
  checkRecorded: checkRecordedMessage('{line}'),
  checkPins: CHECK_PINS,
  rechecked: checkOutcome('June26', {}, {}),
  countsMoved: countsMovedRefusal([0, 0]),
  approved: approvedMessage('June26', '{email}'),
  npNoReason: NP_NO_REASON, npNoLines: NP_NO_LINES, npStale: NP_STALE,
  npRecorded: npRecorded('{broker}', 1, '{money}'), npWithdrawn: npWithdrawn('{broker}'),
};

// ASCII only, and no "</" or "<!", so the stub is safe inside the page's <script>.
const safe = (v) => JSON.stringify(v).replace(/[^\x00-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))
  .replaceAll('</', '<\\/').replaceAll('<!', '<\\u0021');
const lines = answers.map((a) => '    ' + safe(a) + ',');
const fileLines = Object.entries(FILES).map(([k, v]) => `    ${safe(k)}: ${safe(v)}`);
const sayLines = Object.entries(SAY).map(([k, v]) => `    ${k}: ${safe(v)}`);
const stub = readFileSync(STUB, 'utf8');
const start = stub.indexOf(BEGIN), end = stub.indexOf(END);
if (start < 0 || end < start) throw new Error(`${STUB} has no ${BEGIN.trim()} ... ${END.trim()} block`);
const head = stub.slice(0, start) + BEGIN + ": made by tools/ce-preview-pages.mjs from dyce-spine's commission-engine function. Do not edit by hand.\n";
writeFileSync(STUB, head + '  var CE_PAGES = [\n' + lines.join('\n') + '\n  ];\n' +
  '  var CE_SAY = {\n' + sayLines.join(',\n') + '\n  };\n' +
  '  var CE_FILES = {\n' + fileLines.join(',\n') + '\n  };\n' + stub.slice(end), 'utf8');
const count = answers.reduce((n, a) => n + a.requests.length, 0);
console.log(`wrote ${answers.length} answers for ${count} requests, ${Object.keys(SAY).length} sentences and ${Object.keys(FILES).length} file answers into ${STUB}`);
