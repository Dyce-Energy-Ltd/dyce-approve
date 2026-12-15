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
// Not paid (its own piece): a sixth person, who can view and record Not paid (the stub's Nia Example), and the Admin Example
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
//
// Piece 5 (Invoices and sending): a seventh person, who can view and invoice (the stub's Ivy Example, an example.test
// address), and the Admin Example can invoice too ("+invoice" in "who"). Mar26 (invoiced) and Apr26 (sent) carry two
// invented invoices each, over the invented lines, their nets the Finance file's own for the same brokers, so no
// mismatch shows. Mar26's Invoices page is drawn in two steps ("step"): one invoice's files still to save (the
// continue form), then every file saved; the stub moves on a step for each saved round of invoice_files. Apr26 has a
// finished send whose two emails need attention (one failed three times, one of unknown outcome). May26 (approved, no
// invoices) has Generate and its confirm panel; Schedule send and Reopen are drawn for Mar26. The sending switches
// hold commission-send's own only recipient, read from the function folder and never written here; every address the
// pages show is invented. CE_SAY gains the piece's sentences.
//
// Piece 6 (ad-hoc invoices and credits): an eighth person, who can view and make ad-hoc invoices (the stub's Ada Example,
// an example.test address), and the Admin Example can too ("+adhoc" in "who"). Two invented documents: 7001, a draft for
// broker 12 with a meter line and a line picked from May26's Not paid decision 9001, drawn in two steps ("step"): the
// meter line's suggestion not worked out yet (the Work out suggestions continue form), then worked out; the stub moves
// on a step for each adhoc_suggest act. 7002, made ready for broker 31 from Not paid decision 9003, its PDF saved and
// nothing scheduled, so May26's Not paid page marks line 503 as paid by it. CE_SAY gains the piece's sentences.
//
// Piece 7 (Brokers): a ninth person, who can view and keep brokers' billing records and the no-pay list (the stub's Bri
// Example, an example.test address), and the Admin Example can too ("+brokers" in "who"); everyone who holds View reads the
// eight pages, without the forms. Four invented brokers (a record with VAT, a record without, one with no record, one with no
// broker number and no record), two billing changes, three contracts and two no-pay entries (11 open-ended, 12 closed), all
// invented. CE_SAY gains the function's broker sentences and brokerRefusedPage: broker 1's edit form drawn again, by the
// function's own view, after a VAT rate that is not a number, with the rate left as the marker the stub swaps for what was typed.
//
// Piece 8 (Home and Audit): no new person. Home is drawn for every person above (canOpenAudit added to each: View alone opens
// By meter), over invented reads: every run (homeRuns), June26's Finance count facts (no line checked, as the Finance
// checks grid), no invoice on May26, the approved run (invoicedRunIds), and chart rows for the four months (June26's from its
// lines, the others made up), so For you, the glance and both charts draw. By meter and the meters it links to are drawn over
// invented audit rows on May26 and June26 (meters 1000000000001 to 1000000000003): one meter with a line on June26's current
// run, one whose line has no customer, and one with no line (an en dash); a meter with no audit row is the 404 sentence.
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
const { financeByBroker } = await load('exports.ts');
const { pdfName, xlsxName } = await load('invoice-files.ts');
const { generatedMessage, fileRenderRefusal, filesBatchMessage } = await load('invoicing-writes.ts');
const sending = await load('sending.ts');
const { NO_SUCH_INVOICE, NO_SUCH_EMAIL } = await load('invoice-downloads.ts');
const { MESSAGE_GONE_REFUSAL } = await load('invoicing-writes.ts');
const adhocSay = await load('adhoc-writes.ts');
const brokerRules = await load('broker-billing-rules.ts');
const noPayRules = await load('no-pay-rules.ts');
const { billingRecordView } = await load('broker-pages.ts');
const { ADHOC_SENTENCES } = await load('adhoc.ts');
const { ONLY_RECIPIENT } = await import(pathToFileURL(join(folder, '..', 'commission-send', 'guard.ts')).href);
const FIX = JSON.parse(readFileSync(join(folder, 'golden', 'fixtures.json'), 'utf8')).exceptions;

const copy = (v) => JSON.parse(JSON.stringify(v));

// Who the pages are drawn for, each with the stub's name for them: the stub's Admin Example, who can
// decide and build, someone who can only decide, someone who can only view and someone who can only build.
// Piece 4: the approving flags (canFinanceCheck, canApprove, canDownload) for the Admin Example and Fin Example.
// canView, canOpenFinance and canOpenFinalise are core.ts whoFor's answers for each person's ticks in the stub,
// where viewing, deciding, building and approving all count as signed off (preview-stub.js ceSignedOff):
// Lines and Exceptions open with view or decide, Finance checks with view or Finance check, Finalise with view
// or Approve. Bea Example holds Build alone, so none of the three opens for her.
// Not paid: canRecordNotPaid (the tick, and the piece signed off, which the stub counts it as) and
// canOpenNotPaid (View or the tick) for each person; only Admin Example and Nia Example hold the tick.
// Piece 5: canInvoice and canOpenInvoices (the Invoices tick, the invoicing piece counted as signed off); only Admin
// Example and Ivy Example hold the tick.
// Piece 6: canAdhoc and canOpenAdhoc (the Ad-hoc tick, the adhoc piece counted as signed off); only Admin Example and
// Ada Example hold the tick.
// Piece 7: canBrokers (the Brokers tick, the piece counted as signed off) and canOpenBrokers (View or the tick, so everyone
// here but the two who hold neither); only Admin Example and Bri Example hold the tick.
const NO_ADHOC = { canAdhoc: false, canOpenAdhoc: false };
const ADHOC = { canAdhoc: true, canOpenAdhoc: true };
const NO_BROKERS = { canBrokers: false, canOpenBrokers: true };
const NO_OPEN_BROKERS = { canBrokers: false, canOpenBrokers: false };
const BROKERS = { canBrokers: true, canOpenBrokers: true };
const NO_NP = { canRecordNotPaid: false, canOpenNotPaid: false };
const NO_INVOICE = { canInvoice: false, canOpenInvoices: false };
const INVOICE = { canInvoice: true, canOpenInvoices: true };
const NO_APPROVING = { canFinanceCheck: false, canApprove: false, canDownload: false };
const APPROVING = { canFinanceCheck: true, canApprove: true, canDownload: true };
const OPENS_ALL = { canView: true, canOpenFinance: true, canOpenFinalise: true };
// Piece 8: canOpenAudit (View alone opens By meter, the home piece counted as signed off), so everyone but Dee and Bea.
const AUDIT = { canOpenAudit: true };
const NO_AUDIT = { canOpenAudit: false };
const ADMIN = { email: 'admin.example@dyce-energy.co.uk', canDecide: true, canBuild: true, ...APPROVING, ...OPENS_ALL,
  canRecordNotPaid: true, canOpenNotPaid: true, ...INVOICE, ...ADHOC, ...BROKERS, ...AUDIT };
const ADMIN_WHO = 'decide+build+approve+notpaid+invoice+adhoc+brokers';
const PEOPLE = [[ADMIN_WHO, ADMIN], ['decide', { email: 'dee.example@dyce-energy.co.uk', canDecide: true, canBuild: false,
    ...NO_APPROVING, ...NO_NP, ...NO_INVOICE, ...NO_ADHOC, ...NO_OPEN_BROKERS, ...NO_AUDIT, canView: true, canOpenFinance: false, canOpenFinalise: false }],
  ['view', { email: 'cy.example@dyce-energy.co.uk', canDecide: false, canBuild: false, ...NO_APPROVING, ...OPENS_ALL, canOpenNotPaid: true, canRecordNotPaid: false,
    ...NO_INVOICE, ...NO_ADHOC, ...NO_BROKERS, ...AUDIT }],
  ['view+build', { email: 'bea.example@dyce-energy.co.uk', canDecide: false, canBuild: true, ...NO_APPROVING,
    ...NO_NP, ...NO_INVOICE, ...NO_ADHOC, ...NO_OPEN_BROKERS, ...NO_AUDIT, canView: false, canOpenFinance: false, canOpenFinalise: false }],
  ['view+approve', { email: 'fin.example@dyce-energy.co.uk', canDecide: false, canBuild: false, ...APPROVING, ...OPENS_ALL,
    canOpenNotPaid: true, canRecordNotPaid: false, ...NO_INVOICE, ...NO_ADHOC, ...NO_BROKERS, ...AUDIT }],
  ['view+notpaid', { email: 'nia.example@dyce-energy.co.uk', canDecide: false, canBuild: false, ...NO_APPROVING, ...OPENS_ALL,
    canOpenNotPaid: true, canRecordNotPaid: true, ...NO_INVOICE, ...NO_ADHOC, ...NO_BROKERS, ...AUDIT }],
  ['view+invoice', { email: 'ivy.example@example.test', canDecide: false, canBuild: false, ...NO_APPROVING, ...OPENS_ALL,
    canOpenNotPaid: true, canRecordNotPaid: false, ...INVOICE, ...NO_ADHOC, ...NO_BROKERS, ...AUDIT }],
  ['view+adhoc', { email: 'ada.example@example.test', canDecide: false, canBuild: false, ...NO_APPROVING, ...OPENS_ALL,
    canOpenNotPaid: true, canRecordNotPaid: false, ...NO_INVOICE, ...ADHOC, ...NO_BROKERS, ...AUDIT }],
  ['view+brokers', { email: 'bri.example@example.test', canDecide: false, canBuild: false, ...NO_APPROVING, ...OPENS_ALL,
    canOpenNotPaid: true, canRecordNotPaid: false, ...NO_INVOICE, ...NO_ADHOC, ...BROKERS, ...AUDIT }]];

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
// ---- Brokers (piece 7): four invented brokers, two with a billing record, and the reads the eight pages make over them. No
// email column, no upfront figure and no real name or address: example.test only.
const BROKERS_LIST = [
  { broker_key: 1, broker_id: 101, broker_name: 'Example Brokers Ltd', status: 'active' },
  { broker_key: 2, broker_id: 102, broker_name: 'Sample Partners', status: 'active' },
  { broker_key: 3, broker_id: 103, broker_name: 'Illustrative Energy Brokers', status: 'active' },
  { broker_key: 4, broker_id: null, broker_name: 'Specimen Agents', status: 'no_id' },
];
const BILLING_RECORDS = {
  1: { broker_key: 1, sage_account_ref: '00000101', vat_registered: true, vat_number: 'GB000000001', vat_rate: '0.2000',
    invoice_ref_prefix: 'EXAMPLEBR', created_at: '2026-12-01T10:30:00+00:00', created_by: 'maker.example@example.test',
    updated_at: '2026-12-10T09:15:00+00:00', updated_by: 'phil.example@example.test', seen: '2026-12-10 09:15:00.123456+00' },
  2: { broker_key: 2, sage_account_ref: null, vat_registered: false, vat_number: null, vat_rate: '0.0000',
    invoice_ref_prefix: 'SAMPLEPT', created_at: '2026-12-02T11:00:00+00:00', created_by: 'maker.example@example.test',
    updated_at: '2026-12-02T11:00:00+00:00', updated_by: 'maker.example@example.test', seen: '2026-12-02 11:00:00.654321+00' },
};
const BILLING_CONTACTS = { 1: 'accounts@example.test' };
const BILLING_HISTORY = [
  { history_id: '2', broker_key: 1, broker_name: 'Example Brokers Ltd', changed_at: '2026-12-10T09:15:00+00:00', changed_by: 'phil.example@example.test',
    field: 'vat_number', old_value: null, new_value: 'GB000000001' },
  { history_id: '1', broker_key: 1, broker_name: 'Example Brokers Ltd', changed_at: '2026-12-09T14:00:00+00:00', changed_by: 'phil.example@example.test',
    field: 'vat_registered', old_value: 'false', new_value: 'true' },
];
const CONTRACT_ROWS = [
  { hubspot_id: '90000001', broker_name: 'Example Brokers Ltd', fuel: 'Electricity', mpxn: '1900000000017', selected_supplier: 'Invented Supply',
    contract_start_date: '2026-04-01', contract_end_date: '2028-03-31', contract_id: 'C-1001' },
  { hubspot_id: '90000002', broker_name: 'Sample Partners', fuel: 'Gas', mpxn: '4500000001', selected_supplier: 'Invented Supply',
    contract_start_date: '2026-02-01', contract_end_date: null, contract_id: 'C-1002' },
  { hubspot_id: '90000003', broker_name: 'Example Brokers Ltd', fuel: 'Electricity', mpxn: '1900000000025', selected_supplier: 'Sample Power',
    contract_start_date: '2025-11-15', contract_end_date: '2027-11-14', contract_id: null },
];
const NO_PAY_CURRENT = [
  { broker_no_pay_id: '11', broker_id: 101, broker_name: 'Example Brokers Ltd', from_month: '2026-03-01', to_month: null,
    reason: 'Clawback pending', set_by: 'phil.example@example.test', set_at: '2026-12-02T08:00:00+00:00' },
  { broker_no_pay_id: '12', broker_id: 102, broker_name: 'Sample Partners', from_month: '2026-01-01', to_month: '2026-03-01',
    reason: 'Contract dispute', set_by: 'phil.example@example.test', set_at: '2026-12-03T09:30:00+00:00' },
];
const NO_PAY_HISTORY = [
  { ...NO_PAY_CURRENT[1], is_withheld: true, note: null, supersedes: '9' },
  { ...NO_PAY_CURRENT[0], is_withheld: true, note: null, supersedes: null },
  { broker_no_pay_id: '9', broker_id: 102, broker_name: 'Sample Partners', from_month: '2026-01-01', to_month: null, reason: 'Contract dispute',
    set_by: 'phil.example@example.test', set_at: '2026-12-01T09:00:00+00:00', is_withheld: false, note: 'Period now closed', supersedes: null },
];
const BROKER_DB = {
  billingList: async ({ q, vat }) => {
    const rows = BROKERS_LIST.filter((b) => BILLING_RECORDS[b.broker_key]).map((b) => { const r = BILLING_RECORDS[b.broker_key];
      return { ...b, sage_account_ref: r.sage_account_ref, invoice_ref_prefix: r.invoice_ref_prefix, vat_registered: r.vat_registered,
        vat_number: r.vat_number, vat_rate: r.vat_rate, updated_by: r.updated_by, updated_at: r.updated_at }; })
      .filter((r) => (vat === null || r.vat_registered === vat) && searchTerms(q ?? '').every((w) => [r.broker_name, r.sage_account_ref,
        r.invoice_ref_prefix, r.vat_number].some((v) => (v ?? '').toLowerCase().includes(w.toLowerCase()))));
    return { rows: copy(rows), total: rows.length };
  },
  billingRecord: async (key) => {
    const broker = BROKERS_LIST.find((b) => b.broker_key === key) ?? null;
    const record = BILLING_RECORDS[key] ?? null;
    return copy({ record, broker, contact: BILLING_CONTACTS[key] ?? null, history: BILLING_HISTORY.filter((h) => h.broker_key === key),
      taken: Object.values(BILLING_RECORDS).filter((r) => r.broker_key !== key).map((r) => r.invoice_ref_prefix) });
  },
  billingMissing: async () => copy(BROKERS_LIST.filter((b) => !BILLING_RECORDS[b.broker_key])),
  billingChanges: async ({ field }) => {
    const rows = BILLING_HISTORY.filter((h) => !field || h.field === field);
    return { rows: copy(rows), total: rows.length, fields: [...new Set(BILLING_HISTORY.map((h) => h.field))].sort() };
  },
  contracts: async () => ({ rows: copy(CONTRACT_ROWS), more: false, copied_at: '2026-11-13T07:05:00+00:00',
    choices: { fuel: ['Electricity', 'Gas'], live_status: ['Live'], supplier: ['Invented Supply', 'Sample Power'], channel: ['Broker'] } }),
  noPay: async () => copy({ current: NO_PAY_CURRENT, history: NO_PAY_HISTORY,
    brokers: BROKERS_LIST.filter((b) => b.broker_id !== null).map((b) => ({ broker_id: b.broker_id, broker_name: b.broker_name })) }),
  noPayEntry: async (id) => copy(NO_PAY_CURRENT.find((e) => e.broker_no_pay_id === id) ?? null),
};
const db = {
  ...BROKER_DB,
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
  exportLines: async (runId) => (runId === JUNE || runId === MAY || runId === MAR || runId === APR ? LINES.slice().sort((a, b) =>
    (a.source < b.source ? -1 : a.source > b.source ? 1 : a.line_ref < b.line_ref ? -1 : a.line_ref > b.line_ref ? 1 : 0))
    .map((l) => ({ contract_id: l.contract_id, mpxn: l.mpxn, customer_name: l.customer_name, account_number: l.account_number,
      contract_start: l.contract_start, contract_end: l.contract_end, usage_kwh_in_month: l.usage_kwh_in_month,
      contract_days_in_month: l.contract_days_in_month, contract_days_accumulated: l.contract_days_accumulated,
      uplift_ur_ppkwh: l.uplift_ur_ppkwh, uplift_sc_ppday: l.uplift_sc_ppday, fuel: l.fuel, flags: l.flags, source: l.source,
      broker_due_gbp: l.broker_due_gbp, rule_pay: l.rule_pay, rule_comments: l.rule_comments, decided_pay: l.decided_pay,
      decided_by: l.decided_by, decided_at: l.decided_at, effective_broker_id: l.effective_broker_id })) : []),
  // The current (not withdrawn) invented invoices, as db.ts reads them: broker_id and net_gbp only, so the Finance file
  // of a run with invoices (Mar26 invoiced, Apr26 sent) is checked against invoices that match it.
  currentInvoices: async (runId) => (INVOICES[runId] ?? []).filter((i) => !i.withdrawn_at)
    .map((i) => ({ broker_id: Number(i.broker_id), net_gbp: String(i.net_gbp) })),
  // Not paid (its own piece): May26, the approved run, has the invented decisions below, over the invented lines' ids as its
  // Finance file; no other run has any, so no other page changes.
  notPaid: async (runId) => copy(runId === MAY ? NOT_PAID : []),
  notPaidLines: async () => new Map(),
  financeFileLines: async (runId) => (runId === MAY ? LINES.filter((l) => l.effective_broker_id !== null)
    .map((l) => ({ line_id: l.line_id, effective_broker_id: l.effective_broker_id, amount_gbp: l.broker_due_gbp })) : []),
  // Invoices and sending (piece 5): Mar26's and Apr26's invented invoices, their files (Mar26's by step), Apr26's send
  // and its emails, the invented billing records and Dyce details that Generate reads for May26, and the switches.
  invoicesOf: async (runId) => copy(INVOICES[runId] ?? []),
  invoiceFileStatus: async (runId) => copy(runId === MAR ? MAR_FILES[marStep] : runId === APR ? APR_FILES : []),
  sendSchedules: async (runId) => copy(runId === APR ? [APR_SCHEDULE] : []),
  sendMessages: async (runId) => copy(runId === APR ? APR_MESSAGES : []),
  runReopens: async () => [],
  invoiceBilling: async (ids) => new Map(ids.map((id) => [id, { invoice_ref_prefix: `EX${id}`, sage_account_ref: null, vat_registered: false,
    vat_number: null, vat_rate: '0.00' }])),
  dyceDetails: async () => ({ dyce_address: 'Example House, 1 Example Street, Exampletown EX1 1EX', dyce_vat_number: 'GB000000000' }),
  sendControl: async () => ({ mode: 'live', deliver_to_brokers: false, only_recipient: ONLY_RECIPIENT }),
  commissionEmails: async (ids) => new Map(ids.map((id) => [id, `broker${id}@example.test`])),
  // Ad-hoc invoices and credits (piece 6): the two invented documents below, their lines (7001's by step), no emails, the
  // broker's Not paid lines no document settles, and the May26 line the ready document settles.
  adhocList: async (f) => {
    const digits = (v) => String(v ?? '').replace(/[^0-9]/g, '');
    return ADHOC_DOCS().filter((d) => (f.broker === undefined || d.broker_id === f.broker) &&
      (f.status === undefined || d.status === f.status) &&
      (f.meter === undefined || digits(f.meter) === '' || adhocLinesOf(d.adhoc_invoice_id).some((l) => digits(l.mpxn) === digits(f.meter))))
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .map((d) => ({ adhoc_invoice_id: d.adhoc_invoice_id, broker_id: d.broker_id, broker_name: d.broker_name, status: d.status,
        title: d.title, reference: d.reference, total_gbp: d.total_gbp, line_count: adhocLinesOf(d.adhoc_invoice_id).length,
        message_status: null, created_at: d.created_at, readied_at: d.readied_at }));
  },
  adhocInvoice: async (id) => copy(ADHOC_DOCS().find((d) => d.adhoc_invoice_id === id) ?? null),
  adhocLines: async (id) => copy(adhocLinesOf(id)),
  adhocMessages: async () => [],
  adhocNotPaidChoices: async (brokerId) => {
    const taken = new Set(ADHOC_DOCS().flatMap((d) => adhocLinesOf(d.adhoc_invoice_id)).map((l) => l.settles_line_id).filter(Boolean));
    return NOT_PAID.filter((n) => n.broker_id === brokerId && n.current && !n.withdraws).map((n) => ({
      not_paid_id: n.not_paid_id, run_id: MAY, month_token: 'May26', revision: 1, reason: n.reason, recorded_by: n.recorded_by,
      recorded_at: n.recorded_at, lines: n.lines.filter((l) => !taken.has(l.line_id)).map((l) => {
        const line = LINES.find((x) => x.line_id === l.line_id);
        return { line_id: l.line_id, line_ref: l.line_ref, mpxn: line.mpxn, customer_name: line.customer_name, amount_gbp: l.amount_gbp };
      }) })).filter((c) => c.lines.length);
  },
  adhocSettled: async (runId) => (runId === MAY ? ADHOC_DOCS().filter((d) => d.status === 'ready')
    .flatMap((d) => adhocLinesOf(d.adhoc_invoice_id).filter((l) => l.settles_line_id).map((l) => ({ line_id: l.settles_line_id, reference: d.reference }))) : []),
  // Home and Audit (piece 8): every run, June26's Finance count facts, the invoiced runs, the charts' rows, the audit rows and
  // each audited meter's line on the newest audited month's current run.
  homeRuns: async () => RUNS.slice().sort((a, b) => -newestFirst(a, b)).map((r) => ({ run_id: r.run_id, month_token: r.month_token,
    revision: r.revision, status: r.status, built_at: r.built_at })),
  financeCountFacts: async (runId) => (runId === JUNE ? LINES.map((l) => ({ source: l.source, broker_due_gbp: l.broker_due_gbp,
    in_arrears: l.source === 'Yu Energy', in_upfront: false, checked: false })) : []),
  invoicedRunIds: async (ids) => new Set(ids.filter((id) => (INVOICES[id] ?? []).some((i) => !i.withdrawn_at))),
  chartRows: async (months) => copy(CHART_ROWS.filter((r) => months.includes(r.month_token))),
  auditIssues: async () => copy(AUDIT_ROWS),
  auditLines: async (runId, meters) => new Map(runId === JUNE ? meters.filter((m) => AUDIT_LINES[m]).map((m) => [m, copy(AUDIT_LINES[m])]) : []),
  loadUpdate: async (id, loads, finished, message) => {
    const j = LOAD_JOBS[id];
    if (loads !== null) j.loads = copy(loads);
    if (finished && j.finished_at === null) j.finished_at = NOW.toISOString();
    if (message !== null) j.message = message;
    return { outcome: 'written' };
  },
};

// ---- Home and Audit (piece 8). The charts' rows: June26's from its invented lines (the effective outcome, the decision
// else the rule), the three months before it made up. A month with no lines would have no row.
const CHART_ROWS = (() => {
  const june = new Map();
  for (const l of LINES) {
    const outcome = l.decided_pay ?? l.rule_pay;
    const row = june.get(outcome) ?? { month_token: 'June26', outcome, lines: 0, dues: [] };
    row.lines += 1;
    if (l.broker_due_gbp !== null) row.dues.push(l.broker_due_gbp);
    june.set(outcome, row);
  }
  const made = (month_token, outcome, lines, payable) => ({ month_token, outcome, lines, payable });
  return [
    made('Mar26', 'Yes', 14, '38.40'), made('Mar26', 'No', 3, '4.10'), made('Mar26', 'Maybe', 1, '1.20'),
    made('Apr26', 'Yes', 15, '45.75'), made('Apr26', 'No', 2, '2.30'),
    made('May26', 'Yes', 16, '52.30'), made('May26', 'No', 3, '3.65'),
    ...[...june.values()].map((r) => made('June26', r.outcome, r.lines, r.dues.length ? sumDec(r.dues) : null)),
  ];
})();
// The audit rows, in audit_issue_id order: meter 1000000000001 flagged on May26 and twice on June26, 1000000000002 once on
// June26, and 1000000000003 (a Missing MPXN row, no mpxn of its own, keyed on its digits) once on May26. All invented.
const AUDIT_ROWS = [
  { audit_issue_id: '1', issue_key: '1000000000001|Incorrect Pricing|May26', mpxn: '1000000000001', issue_type: 'Incorrect Pricing',
    detail: 'Unit rate on the statement differs from the contract.', month_token: 'May26' },
  { audit_issue_id: '2', issue_key: '1000000000001|Incorrect Pricing|June26', mpxn: '1000000000001', issue_type: 'Incorrect Pricing',
    detail: 'Unit rate on the statement differs from the contract.', month_token: 'June26' },
  { audit_issue_id: '3', issue_key: '1000000000001|Consumption Mismatch|June26', mpxn: '1000000000001', issue_type: 'Consumption Mismatch',
    detail: null, month_token: 'June26' },
  { audit_issue_id: '4', issue_key: '1000000000002|Held Back for Debt|June26', mpxn: '1000000000002', issue_type: 'Held Back for Debt',
    detail: 'Held back pending an invented debt review.', month_token: 'June26' },
  { audit_issue_id: '5', issue_key: '1000000000003|Missing MPXN|May26', mpxn: null, issue_type: 'Missing MPXN',
    detail: 'No meter on the statement row.', month_token: 'May26' },
];
// Each audited meter's line on June26's current run: 1000000000001 a priced line of broker 12, 1000000000002 a line with no
// customer (shown blank) of broker 31; 1000000000003 has none (an en dash).
const AUDIT_LINES = {
  '1000000000001': { contract_id: 'C-1001', line_ref: 'YU-1000000000001-2026-06', customer_name: 'Example Bakery Ltd', effective_broker_id: 12 },
  '1000000000002': { contract_id: null, line_ref: 'VX-1000000000002-2026-06', customer_name: null, effective_broker_id: 31 },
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

// ---- invoices and sending (piece 5): two invented invoices on Mar26 (invoiced) and on Apr26 (sent), for the two brokers
// with payable lines, each net the Finance file's own total for the broker (financeByBroker over the same lines).
const MAR = '44444444-4444-4444-8444-444444444444';
const APR = '33333333-3333-4333-8333-333333333333';
const RUN_OF = (id) => RUNS.find((r) => r.run_id === id);
const NAMES = new Map(LINES.filter((l) => l.effective_broker_id !== null).map((l) => [l.effective_broker_id, l.effective_broker_name]));
const invoice = (runId, invoiceId, brokerId, ref, invoiceDate, due) => {
  const net = financeByBroker(LINES, RUN_OF(runId).consumption_month, NAMES).get(brokerId);
  return { invoice_id: invoiceId, run_id: runId, broker_id: brokerId, invoice_ref: ref, invoice_date: invoiceDate, due_date: due,
    description: 'Invented-Usage', net_gbp: net, vat_rate: '0.00', vat_gbp: '0.00', total_gbp: net,
    line_count: LINES.filter((l) => l.effective_broker_id === brokerId).length, broker_name: NAMES.get(brokerId),
    sage_account_ref: null, vat_registered: false, vat_number: null, dyce_address: 'Example House, 1 Example Street, Exampletown EX1 1EX',
    dyce_vat_number: 'GB000000000', payment_terms_days: 30, generated_by: 'phil@example.test', generated_at: '2026-11-02T09:00:00.000Z',
    withdrawn_at: null, withdrawn_by: null, reopen_id: null };
};
const INVOICES = {
  [MAR]: [invoice(MAR, '3101', 12, 'EX12Mar26', '2026-11-02', '2026-11-30'), invoice(MAR, '3102', 31, 'EX31Mar26', '2026-11-02', '2026-11-30')],
  [APR]: [invoice(APR, '3201', 12, 'EX12Apr26', '2026-10-01', '2026-10-30'), invoice(APR, '3202', 31, 'EX31Apr26', '2026-10-01', '2026-10-30')],
};
const fileRow = (inv, kind, uploaded) => ({ file_id: `${inv.invoice_id}${kind === 'invoice' ? 1 : 2}`, invoice_id: inv.invoice_id, kind,
  folder: kind === 'invoice' ? 'Invoices' : 'Reports', file_name: kind === 'invoice' ? pdfName(inv.invoice_ref) : xlsxName(inv.invoice_ref),
  content_type: kind === 'invoice' ? 'application/pdf' : WORKBOOK, created_at: '2026-11-02T09:05:00.000Z',
  uploaded_at: uploaded ? '2026-11-02T09:20:00.000Z' : null, sharepoint_url: null, upload_error: null, upload_attempted_at: null });
const WORKBOOK = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const bothFiles = (inv, uploaded) => [fileRow(inv, 'invoice', uploaded), fileRow(inv, 'report', uploaded)];
// Mar26 by step: invoice 3101's files saved and 3102's not (the continue form), then both saved, none yet in SharePoint.
const MAR_FILES = [bothFiles(INVOICES[MAR][0], false), [...bothFiles(INVOICES[MAR][0], false), ...bothFiles(INVOICES[MAR][1], false)]];
let marStep = 0;
const APR_FILES = INVOICES[APR].flatMap((i) => bothFiles(i, true));
const APR_SCHEDULE = { schedule_id: '4100', run_id: APR, send_at: '2026-10-03T08:00:00.000Z', scheduled_by: 'phil@example.test',
  scheduled_at: '2026-10-02T15:00:00.000Z', cancelled_by: null, cancelled_at: null, finished_at: '2026-10-03T08:30:00.000Z' };
const message = (id, inv, status, attempts, lastError) => ({ message_id: id, schedule_id: '4100', invoice_id: inv.invoice_id,
  broker_id: inv.broker_id, from_address: 'commissions@example.test', subject: 'Invented subject', intended_to: `broker${inv.broker_id}@example.test`,
  intended_cc: [], actual_to: 'phil@example.test', actual_cc: [], status, attempts, next_attempt_at: null, last_error: lastError,
  sending_started_at: '2026-10-03T08:00:05.000Z', sent_at: null, resolved_by: null, resolved_at: null, created_at: '2026-10-02T15:00:00.000Z',
  invoice_ref: inv.invoice_ref });
// Apr26's emails: 4201 failed three times (Retry), 4202 of unknown outcome (It went, It didn't go).
const APR_MESSAGES = [message('4201', INVOICES[APR][0], 'failed', 3, 'Invented refusal from the mail service.'),
  message('4202', INVOICES[APR][1], 'unknown', 1, null)];
// ---- ad-hoc invoices and credits (piece 6): two invented documents over the invented lines and Not paid decisions.
// 7001 is a draft for broker 12: a meter line on an invented meter (its suggestion worked out at step 1), and May26's line
// 505 picked from Not paid decision 9001 (chosen at the amount Not paid recorded). 7002 was made ready for broker 31 from
// decision 9003's line 503, its PDF saved, nothing scheduled.
let adhocStep = 1;
const npLine = (id) => { const l = LINES.find((x) => x.line_id === id); return { mpxn: l.mpxn, customer_name: l.customer_name, amount: l.broker_due_gbp }; };
const fromNotPaid = (lineId, docId, notPaidId, reason) => {
  const l = npLine(lineId);
  return { adhoc_line_id: `8${docId.slice(1)}${lineId.slice(-1)}`, adhoc_invoice_id: docId, mpxn: l.mpxn, month_token: 'May26',
    customer_name: l.customer_name, reason, chosen_gbp: l.amount, chosen_from: 'suggestion', suggested_gbp: l.amount,
    workings: { kind: 'not_paid', month_token: 'May26', revision: 1, not_paid_id: notPaidId, amount_gbp: l.amount },
    suggested_at: '2026-11-12T09:04:00.000000Z', settles_line_id: lineId, from_not_paid_id: notPaidId, warning: null };
};
const meterLine = (worked) => ({ adhoc_line_id: '8100', adhoc_invoice_id: '7001', mpxn: '9900000000201', month_token: 'September26',
  customer_name: 'Example Bakery Ltd', reason: 'Missed from the September26 run.', chosen_gbp: null, chosen_from: null,
  suggested_gbp: worked ? '42.10' : null, suggested_at: worked ? '2026-11-13T09:59:00.000000Z' : null, settles_line_id: null,
  from_not_paid_id: null, warning: null,
  workings: worked ? { kind: 'engine', month_token: 'September26', due_gbp: '42.10',
    due_lines: [{ line_ref: 'YU-9900000201-2026-09', source: 'Yu Energy', amount_gbp: '42.10' }], undecided: [], paid_run: null,
    not_paid_gbp: '0.00', adhoc: [], paid_gbp: '0.00', suggested_gbp: '42.10' } : null });
const adhocLinesOf = (id) => (id === '7001' ? [meterLine(adhocStep > 0), fromNotPaid('505', '7001', '9001', null)]
  : id === '7002' ? [fromNotPaid('503', '7002', '9003', 'Contract query resolved; paid separately from the monthly run.')] : []);
const adhocDoc = (o) => ({ title: null, reference: null, invoice_date: null, due_date: null, payment_terms_days: null,
  sage_account_ref: null, vat_registered: null, vat_number: null, vat_rate: null, dyce_address: null, dyce_vat_number: null,
  net_gbp: null, vat_gbp: null, total_gbp: null, created_by: 'phil@example.test', readied_by: null, readied_at: null,
  withdrawn_by: null, withdrawn_at: null, withdraw_reason: null, pdf_saved: false, live_send_at: null, ...o });
const ADHOC_DOCS = () => [
  adhocDoc({ adhoc_invoice_id: '7001', broker_id: 12, broker_name: NAMES.get(12), status: 'draft',
    created_at: '2026-11-12T09:00:00.000000Z', updated_at: adhocStep > 0 ? '2026-11-13T09:59:00.654321Z' : '2026-11-12T09:05:00.123456Z' }),
  adhocDoc({ adhoc_invoice_id: '7002', broker_id: 31, broker_name: NAMES.get(31), status: 'ready', title: 'Self Bill Invoice',
    reference: 'AdHoc-EX31-Nov26', invoice_date: '2026-11-10', due_date: '2026-12-10', payment_terms_days: 30, vat_registered: false,
    vat_rate: '0.00', dyce_address: 'Example House, 1 Example Street, Exampletown EX1 1EX', dyce_vat_number: 'GB000000000',
    net_gbp: npLine('503').amount, vat_gbp: '0.00', total_gbp: npLine('503').amount, created_at: '2026-11-10T10:30:00.000000Z',
    updated_at: '2026-11-10T11:00:00.000000Z', readied_by: 'phil@example.test', readied_at: '2026-11-10T11:00:00.000000Z', pdf_saved: true }),
];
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
  ['/finalise', { run: ['Mar26'] }],
  ['/invoices', {}], ['/invoices', { run: ['May26'] }], ['/invoices', { run: ['Apr26'] }],
  ['/invoice-generate', { run: ['May26'] }], ['/invoice-generate', { run: ['May26'], confirm: ['1'] }],
  ['/send-schedule', { run: ['Mar26'] }], ['/send-schedule', { run: ['Mar26'], send_at: ['2026-11-20T10:00'] }],
  ['/run-reopen', { run: ['Mar26'] }],
  ['/adhoc', {}], ['/adhoc', { status: ['ready'] }],
  ['/adhoc-invoice', { id: ['7001'], confirm: ['1'] }], ['/adhoc-not-paid', { id: ['7001'] }],
  ['/adhoc-invoice', { id: ['7002'] }], ['/adhoc-schedule', { id: ['7002'] }],
  ['/adhoc-schedule', { id: ['7002'], confirm: ['1'], send_at: ['2026-11-20T10:00'] }],
  ['/adhoc-invoice', { id: ['7099'] }],
  ['/billing', {}], ['/billing', { vat: ['yes'] }], ['/billing-record', { broker: ['1'] }], ['/billing-record', { broker: ['2'] }],
  ['/billing-record', { broker: ['3'] }], ['/billing-record', { broker: ['99'] }],
  ['/billing-missing', {}], ['/billing-add', { broker: ['3'] }], ['/billing-add', { broker: ['4'] }], ['/billing-add', { broker: ['1'] }],
  ['/billing-changes', {}], ['/contracts', {}], ['/no-pay', {}], ['/no-pay-entry', { id: ['11'] }], ['/no-pay-entry', { id: ['99'] }],
  ['/home', {}], ['/audit', {}], ['/audit-meter', { meter: ['1000000000009'] }],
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
async function both(path, query, step) {
  const key = path + JSON.stringify(query) + (step === undefined ? '' : `#${step}`);
  if (asked.has(key)) return null;
  asked.add(key);
  const seen = [];
  for (const [label, who] of PEOPLE) {
    const page = await draw(path, query, who);
    const same = seen.find((x) => x.page.html === page.html && x.page.error === page.error && x.page.status === page.status);
    if (same) same.who.push(label); else seen.push({ page, who: [label] });
  }
  if (seen.length === 1) keep(path, query, seen[0].page, step);
  else for (const x of seen) keep(path, query, { ...x.page, who: x.who }, step);
  return seen[0].page;
}

const drawn = [];
for (const [path, query] of REQUESTS) {
  const page = await both(path, query);
  if (page && page.html) drawn.push(page.html);
}

// Invoices: Mar26's page in its two steps (files still to save, then every file saved).
for (marStep = 0; marStep < MAR_FILES.length; marStep++) await both('/invoices', { run: ['Mar26'] }, marStep);
marStep = MAR_FILES.length - 1;
// Ad-hoc: draft 7001 in its two steps (the meter line's suggestion not worked out, then worked out).
for (adhocStep = 0; adhocStep < 2; adhocStep++) await both('/adhoc-invoice', { id: ['7001'] }, adhocStep);
adhocStep = 1;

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

// Home and By meter (piece 8): every page Home's For you links to, and every meter page the drawn By meter page links to.
for (const html of drawn.slice()) {
  const links = html.startsWith('<section class="ce-page"><h2>For you</h2>') ? /href="(\/[a-z-]+\?[^"]*)"/g : /href="(\/audit-meter\?[^"]*)"/g;
  for (const m of html.matchAll(links)) {
    const u = new URL(unesc(m[1]), 'https://ce.invalid');
    const page = await both(u.pathname, queryOf(u.searchParams));
    if (page && page.html) drawn.push(page.html);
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
  (a.who ?? []).includes(ADMIN_WHO));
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
  generated: generatedMessage('{token}', '{count}'),
  filesSaved: filesBatchMessage(1, 0), filesSavedMore: filesBatchMessage(1, 1), fileRender: fileRenderRefusal(31),
  scheduled: sending.scheduledMessage('2026-11-20T10:00:00.000Z', 2), nothingToCancel: sending.NOTHING_TO_CANCEL_REFUSAL,
  reopened: sending.reopenedMessage('{token}', 2), blankQuery: sending.BLANK_QUERY_REFUSAL,
  retried: sending.RETRIED_MESSAGE, retryNotFailed: sending.RETRY_NOT_FAILED_REFUSAL,
  marked: sending.MARKED_MESSAGE, markAnswer: sending.MARK_ANSWER_REFUSAL, markNotUnknown: sending.MARK_NOT_UNKNOWN_REFUSAL,
  noSuchInvoice: NO_SUCH_INVOICE, noSuchEmail: NO_SUCH_EMAIL,
  adhocChooseBroker: adhocSay.CHOOSE_BROKER_REFUSAL, adhocCreated: adhocSay.CREATED_MESSAGE,
  adhocPickLines: adhocSay.PICK_LINES_REFUSAL, adhocLinesAdded1: adhocSay.linesAddedMessage(1),
  adhocLinesAdded: adhocSay.linesAddedMessage(2).replace('2', '{n}'), adhocNoMeter: adhocSay.NO_METER_REFUSAL,
  adhocLineAdded: adhocSay.LINE_ADDED_MESSAGE, adhocLineSaved: adhocSay.LINE_SAVED_MESSAGE, adhocLineRemoved: adhocSay.LINE_REMOVED_MESSAGE,
  adhocBadAmount: ADHOC_SENTENCES.bad_amount, adhocSuggested: adhocSay.suggestedMessage('September26', 1),
  adhocNothingToSuggest: adhocSay.NOTHING_TO_SUGGEST_MESSAGE, adhocDeleted: adhocSay.DELETED_MESSAGE,
  adhocIncomplete: ADHOC_SENTENCES.incomplete, adhocPdfAlready: adhocSay.PDF_ALREADY_MESSAGE, adhocPdfMissing: ADHOC_SENTENCES.pdf_missing,
  adhocScheduled: sending.scheduledMessage('2026-11-20T10:00:00.000Z', 1), adhocMessageGone: MESSAGE_GONE_REFUSAL,
  adhocBlankWithdraw: adhocSay.BLANK_WITHDRAW_REFUSAL, adhocWithdrawn: adhocSay.withdrawnMessage(0),
  brokerNotANumber: brokerRules.NOT_A_NUMBER, brokerFormRefusal: brokerRules.BROKER_FORM_REFUSAL,
  brokerSaved: brokerRules.savedMessage('Example Brokers Ltd', ['vat_rate']), brokerCreated: brokerRules.createdMessage('Illustrative Energy Brokers'),
  noPayAdded: noPayRules.ADDED_MESSAGE, noPayUpdated: noPayRules.UPDATED_MESSAGE,
  // Broker 1's edit form drawn again by the function's own view after a VAT rate that is not a number: the typed rate is the
  // marker the stub swaps for what was typed, and the sentence is the one above.
  brokerRefusedPage: await billingRecordView(db, { broker: ['1'] }, NOW, ADMIN, { values: { sage_account_ref: '00000101',
    vat_registered: 'on', vat_number: 'GB000000001', vat_rate: '@@rate@@', invoice_ref_prefix: 'EXAMPLEBR' },
    errors: [brokerRules.NOT_A_NUMBER], seen: BILLING_RECORDS[1].seen }),
};

// ASCII only, and no "</" or "<!", so the stub is safe inside the page's <script>.
const safe = (v) => JSON.stringify(v).replace(/[^\x00-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))
  .replaceAll('</', '<\\/').replaceAll('<!', '<\\u0021');
// No real address leaves this file: commission-send's only recipient is held in memory for the switches alone.
const written = JSON.stringify([answers, SAY, FILES]);
if (written.toLowerCase().includes(String(ONLY_RECIPIENT).toLowerCase())) throw new Error('A drawn page names the only recipient.');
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
