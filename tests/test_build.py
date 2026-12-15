import base64
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build.py"
ASSETS = ROOT / "assets"
SANITISER = re.compile(r"\n  // BEGIN DV SANITISER.*?\n  // END DV SANITISER\n", re.S)
# Where a Chromium browser is found for the sanitiser check; DV_BROWSER names another.
BROWSERS = [
    os.environ.get("DV_BROWSER", ""),
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    shutil.which("google-chrome") or "", shutil.which("chromium") or "", shutil.which("chrome") or "",
]
# The DPF figures tab's own files.
DPF_FILES = (ROOT / "dpf" / "import.js", ROOT / "dpf" / "import.test.js", ROOT / "parts" / "dpf.js",
             ROOT / "parts" / "dpf.css", ROOT / "tools" / "dpf-preview-check.js")
# The Billing Readiness tab's own files (Jellyfish meters and their flows).
JF_FILES = (ROOT / "parts" / "jf-meters.js", ROOT / "parts" / "jf-meters.css", ROOT / "parts" / "jf-guide.css",
            ROOT / "tools" / "jf-preview-check.js")
# The Meter Reads tab's own files.
MR_FILES = (ROOT / "parts" / "meter-reads-lib.js", ROOT / "parts" / "meter-reads.js", ROOT / "parts" / "meter-reads.css",
            ROOT / "tests" / "meter_reads_lib.test.js", ROOT / "tools" / "meter-reads-preview-check.js")
# The Commission Engine tab's own files.
COMMISSION_FILES = (ROOT / "parts" / "commission.js", ROOT / "parts" / "commission.css",
                    ROOT / "parts" / "commission-files.js", ROOT / "tests" / "commission_files.test.js",
                    ROOT / "tests" / "fixtures" / "ce-workbook.json",
                    ROOT / "tools" / "ce-preview-pages.mjs", ROOT / "tools" / "ce-preview-check.js")
FIXTURE = (
    "<html><body><img src=\"{{LOGO_ORIG}}\"><img src=\"{{LOGO_INV}}\">"
    "<script>var page = 1;</script></body></html>"
)


def copy_pricing_code(folder):
    # The files {{XLSX_LIB}}, {{PRICING_ADAPTERS}}, {{PRICING_EXPORTS}}, {{PRICING_GRID}} and {{PRICING_HEALTH}} in hub.src.html read.
    (folder / "vendor").mkdir(exist_ok=True)
    (folder / "pricing").mkdir(exist_ok=True)
    shutil.copy(ROOT / "vendor" / "xlsx.full.min.js", folder / "vendor" / "xlsx.full.min.js")
    for name in ("adapters.js", "exports.js", "grid.js", "health.js"):
        shutil.copy(ROOT / "pricing" / name, folder / "pricing" / name)
    # {{DPF_IMPORT}}: the DPF figures tab's module.
    (folder / "dpf").mkdir(exist_ok=True)
    shutil.copy(ROOT / "dpf" / "import.js", folder / "dpf" / "import.js")


def run_build(folder, *args):
    return subprocess.run(
        [sys.executable, str(BUILD), "--root", str(folder), *args],
        capture_output=True, text=True,
    )


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        shutil.copytree(ASSETS, self.tmp / "assets")
        (self.tmp / "fixture.src.html").write_text(FIXTURE, encoding="utf-8")

    def test_no_placeholder_left(self):
        r = run_build(self.tmp)
        self.assertEqual(r.returncode, 0, r.stderr)
        out = (self.tmp / "fixture.html").read_text(encoding="utf-8")
        self.assertNotIn("{{", out)

    def test_data_uris_match_assets(self):
        run_build(self.tmp)
        out = (self.tmp / "fixture.html").read_text(encoding="utf-8")
        uris = re.findall(r'src="data:image/png;base64,([^"]+)"', out)
        self.assertEqual(len(uris), 2)
        self.assertEqual(base64.b64decode(uris[0]),
                         (ASSETS / "dyce-logo-original.png").read_bytes())
        self.assertEqual(base64.b64decode(uris[1]),
                         (ASSETS / "dyce-logo-invert.png").read_bytes())

    def test_unknown_placeholder_fails(self):
        (self.tmp / "fixture.src.html").write_text(FIXTURE + "{{LOGO_NOPE}}", encoding="utf-8")
        r = run_build(self.tmp)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("{{LOGO_NOPE}}", r.stderr)

    def test_preview_without_stub_fails(self):
        r = run_build(self.tmp, "--preview")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("preview-stub.js", r.stderr)

    def test_preview_inlines_stub_before_first_script(self):
        (self.tmp / "tools").mkdir()
        (self.tmp / "tools" / "preview-stub.js").write_text("var STUB = 42;", encoding="utf-8")
        r = run_build(self.tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        out = (self.tmp / "preview" / "fixture.html").read_text(encoding="utf-8")
        self.assertIn("<script>var STUB = 42;</script>", out)
        self.assertLess(out.index("var STUB = 42;"), out.index("var page = 1;"))
        self.assertNotIn("{{", out)

    DEMO_HUB = (
        "<html><head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; connect-src https://x.test; font-src https://fonts.gstatic.com\">"
        "<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n"
        "<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Montserrat\">\n"
        "</head><body><img src=\"{{LOGO_INV}}\"><script>var page = 1;</script></body></html>"
    )

    def test_demo_builds_one_page_with_the_stub_in_demo_mode(self):
        (self.tmp / "hub.src.html").write_text(self.DEMO_HUB, encoding="utf-8")
        (self.tmp / "tools").mkdir()
        (self.tmp / "tools" / "preview-stub.js").write_text("var STUB = 42;", encoding="utf-8")
        r = run_build(self.tmp, "--demo")
        self.assertEqual(r.returncode, 0, r.stderr)
        out = (self.tmp / "demo" / "pricing-demo.html").read_text(encoding="utf-8")
        self.assertIn("<script>window.__DEMO__ = true;\nvar STUB = 42;</script>", out)
        self.assertLess(out.index("var STUB = 42;"), out.index("var page = 1;"))
        # No other host: the web font link, the preconnect and the policy's font and connection allowances are gone.
        self.assertNotIn("fonts.g", out)
        self.assertNotIn("connect-src", out)
        self.assertNotIn("{{", out)
        # The regular preview is not turned into a demo.
        r = run_build(self.tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertNotIn("__DEMO__", (self.tmp / "preview" / "hub.html").read_text(encoding="utf-8"))

    def test_demo_needs_the_hub_source_and_the_stub(self):
        r = run_build(self.tmp, "--demo")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("hub.src.html", r.stderr)
        (self.tmp / "hub.src.html").write_text(self.DEMO_HUB, encoding="utf-8")
        r = run_build(self.tmp, "--demo")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("preview-stub.js", r.stderr)

    def test_demo_is_git_ignored(self):
        self.assertIn("demo/", (ROOT / ".gitignore").read_text(encoding="utf-8").splitlines())

    def test_spaced_placeholder_fails(self):
        (self.tmp / "fixture.src.html").write_text(FIXTURE + "<p>{{ LOGO_ORIG }}</p>", encoding="utf-8")
        r = run_build(self.tmp)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("{{", r.stderr)
        self.assertFalse((self.tmp / "fixture.html").exists())

    def test_mistyped_placeholder_fails(self):
        (self.tmp / "fixture.src.html").write_text(FIXTURE + "<img src=\"{{LOGO-INV}}\">", encoding="utf-8")
        r = run_build(self.tmp)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("{{LOGO-INV}}", r.stderr)
        self.assertFalse((self.tmp / "fixture.html").exists())

    def test_stub_with_braces_fails_preview(self):
        (self.tmp / "tools").mkdir()
        (self.tmp / "tools" / "preview-stub.js").write_text("var s = '{{LOGO_ORIG}}';", encoding="utf-8")
        r = run_build(self.tmp, "--preview")
        self.assertNotEqual(r.returncode, 0)
        self.assertFalse((self.tmp / "preview" / "fixture.html").exists())

    def test_include_inlined(self):
        (self.tmp / "parts").mkdir()
        (self.tmp / "parts" / "pool-lib.js").write_text("var LIB = {a: '{x}'};", encoding="utf-8")
        (self.tmp / "fixture.src.html").write_text(FIXTURE + "<script>{{POOL_LIB_JS}}</script>", encoding="utf-8")
        r = run_build(self.tmp)
        self.assertEqual(r.returncode, 0, r.stderr)
        out = (self.tmp / "fixture.html").read_text(encoding="utf-8")
        self.assertIn("<script>var LIB = {a: '{x}'};</script>", out)
        self.assertNotIn("{{", out)

    def test_missing_include_stops_build(self):
        (self.tmp / "fixture.src.html").write_text(FIXTURE + "<script>{{POOL_SCREEN_JS}}</script>", encoding="utf-8")
        r = run_build(self.tmp)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("parts/pool-screen.js", r.stderr)
        self.assertFalse((self.tmp / "fixture.html").exists())

    def test_code_placeholders_inline_wrapped_and_ascii(self):
        # Both modules keep a private LAYOUTS: each is wrapped in its own function, its export
        # keywords are stripped, and only the exports come out.
        (self.tmp / "pricing").mkdir()
        (self.tmp / "vendor").mkdir()
        (self.tmp / "pricing" / "adapters.js").write_text(
            "export const FORMATS = ['a'];\nconst LAYOUTS = { a: 1 };\n"
            "export function parseSupplierFile() { return LAYOUTS.a; }\n", encoding="utf-8")
        (self.tmp / "pricing" / "exports.js").write_text(
            "const LAYOUTS = { b: 2 };\nexport function workbookFor() { return LAYOUTS.b + 'café \u2014'; }\n",
            encoding="utf-8")
        (self.tmp / "vendor" / "xlsx.full.min.js").write_text(
            "var XLSX = {}; XLSX.note = 'a \u2014 b \U0001F600';", encoding="utf-8")
        (self.tmp / "fixture.src.html").write_text(
            "<script>const X = {{XLSX_LIB}}; const A = {{PRICING_ADAPTERS}}; const E = {{PRICING_EXPORTS}};</script>",
            encoding="utf-8")
        r = run_build(self.tmp)
        self.assertEqual(r.returncode, 0, r.stderr)
        out = (self.tmp / "fixture.html").read_text(encoding="utf-8")
        self.assertNotRegex(out, r"(?m)^export\b")
        self.assertNotIn("\u2014", out)
        self.assertTrue(out.isascii())
        self.assertIn("return { FORMATS, parseSupplierFile };", out)
        self.assertIn("return { workbookFor };", out)
        self.assertIn("a \\u2014 b \\ud83d\\ude00", out)
        node = shutil.which("node")
        if node:
            script = out[out.index("<script>") + 8: out.index("</script>")]
            check = subprocess.run(
                [node, "-e", script + "; console.log(JSON.stringify([X.note, A.parseSupplierFile(), "
                 "E.workbookFor(), Object.keys(A), Object.keys(E)]))"],
                capture_output=True, text=True, encoding="utf-8")
            self.assertEqual(check.returncode, 0, check.stderr)
            self.assertEqual(json.loads(check.stdout),
                             ["a \u2014 b \U0001F600", 1, "2café \u2014", ["FORMATS", "parseSupplierFile"], ["workbookFor"]])

    def test_code_placeholder_with_missing_file_fails(self):
        (self.tmp / "fixture.src.html").write_text("<script>const X = {{XLSX_LIB}};</script>", encoding="utf-8")
        r = run_build(self.tmp)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("vendor/xlsx.full.min.js", r.stderr)
        self.assertFalse((self.tmp / "fixture.html").exists())

    def test_code_with_script_end_fails(self):
        (self.tmp / "pricing").mkdir()
        (self.tmp / "pricing" / "exports.js").write_text("export const A = '</script>';", encoding="utf-8")
        (self.tmp / "fixture.src.html").write_text("<script>const E = {{PRICING_EXPORTS}};</script>", encoding="utf-8")
        r = run_build(self.tmp)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("</script", r.stderr)

    def test_no_src_files_does_nothing(self):
        (self.tmp / "fixture.src.html").unlink()
        r = run_build(self.tmp)
        self.assertEqual(r.returncode, 0)
        self.assertIn("No *.src.html", r.stdout)


class CommittedPagesTests(unittest.TestCase):
    def test_hub_html_is_the_build_of_hub_src(self):
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        copy_pricing_code(tmp)
        r = run_build(tmp)
        self.assertEqual(r.returncode, 0, r.stderr)
        # Line endings are normalised first: a checkout with core.autocrlf=true (and no
        # .gitattributes) gives CRLF in both files, and that is not a stale build.
        lf = lambda b: b.replace(b"\r\n", b"\n")
        self.assertEqual(lf((tmp / "hub.html").read_bytes()), lf((ROOT / "hub.html").read_bytes()),
                         "hub.html is not the build of hub.src.html: run python build.py")

    def test_preview_of_the_hub_builds(self):
        # The committed hub and stub, built as python build.py --preview builds them.
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        copy_pricing_code(tmp)
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        preview = (tmp / "preview" / "hub.html").read_text(encoding="utf-8")
        self.assertIn("var DV_PAGES = [", preview)
        self.assertLess(preview.index("var DV_PAGES = ["), preview.index('const DV_ENDPOINT = "'))
        # The Commission Engine's preview pages, made by tools/ce-preview-pages.mjs.
        self.assertIn("var CE_PAGES = [", preview)
        self.assertLess(preview.index("var CE_PAGES = ["), preview.index('const CE_ENDPOINT = "'))

    def test_no_personal_address_in_the_hub_or_its_stub(self):
        # Made-up people only: the preview stub and the built page name nobody by address.
        for path in (ROOT / "hub.html", ROOT / "hub.src.html", ROOT / "tools" / "preview-stub.js", *COMMISSION_FILES, *DPF_FILES, *JF_FILES, *MR_FILES):
            self.assertNotIn("philip.brook", path.read_text(encoding="utf-8").lower(), path.name)

    def test_hub_csp_is_unchanged(self):
        # The DNA Viewer talks to the same Supabase host as comms-web; the policy is not loosened.
        csp = ("default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; "
               "font-src https://fonts.gstatic.com; img-src data:; connect-src https://rlpnbwjppylhcpybpqim.supabase.co; "
               "base-uri 'none'; form-action 'none'")
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        self.assertEqual(page.count('http-equiv="Content-Security-Policy"'), 1)
        self.assertIn('<meta http-equiv="Content-Security-Policy" content="%s">' % csp, page)

    def test_dv_sanitiser_refuses_hostile_input(self):
        # The real sanitiser, cut out of the built hub.html (not a copy), run in a headless
        # Chromium over tools/dv-sanitise-check.js, which says what it checks.
        page = (ROOT / "hub.html").read_text(encoding="utf-8")
        blocks = SANITISER.findall(page)
        self.assertEqual(len(blocks), 1, "hub.html must hold one DV SANITISER block")
        self.assertIn("body.append(dvSanitise(", page, "the DNA Viewer draws pages through the block")
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if browser is None:
            self.skipTest("no Chromium browser found (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        # "<\/" is "</" inside a JavaScript string, and cannot end the page's <script> early.
        check = (ROOT / "tools" / "dv-sanitise-check.js").read_text(encoding="utf-8").replace("</", "<\\/")
        (tmp / "check.html").write_text(
            "<!doctype html><html><head><meta charset=\"utf-8\"></head><body><pre id=\"result\"></pre>"
            "<script>" + blocks[0] + check + "</script></body></html>", encoding="utf-8")
        try:
            r = subprocess.run(
                [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                 "--user-data-dir=" + str(tmp / "profile"), "--virtual-time-budget=5000", "--dump-dom",
                 (tmp / "check.html").as_uri()],
                capture_output=True, text=True, encoding="utf-8", timeout=60)
        except subprocess.TimeoutExpired:
            # A dialog the input opened (an alert() in a frame, say) holds the page open.
            self.fail("the check page did not finish in 60 seconds: the input blocked it, so it ran")
        m = re.search(r'<pre id="result">(.*?)</pre>', r.stdout, re.S)
        self.assertTrue(m and m.group(1), "the check page wrote no result: %s" % r.stderr[-500:])
        result = json.loads(html.unescape(m.group(1)))
        if os.environ.get("DV_SANITISE_REPORT"):
            print(json.dumps(result, indent=1, ensure_ascii=False))
        # 18 for the DNA Viewer, then 4 for the Commission Engine's filter box (checkbox, checked,
        # label and br; a checkbox's handler; a password type), then 4 for its Invoices pages (a textarea
        # keeps name, rows and required only; datetime-local is kept; date stays dropped).
        self.assertEqual(result["cases"], 26)
        self.assertEqual(result["fired"], 0, "an alert() in the input ran")
        failed = [c for c in result["results"] if c["problems"]]
        self.assertEqual(failed, [], json.dumps(failed, indent=1, ensure_ascii=False))

    def test_pool_tab_and_its_parts(self):
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        # The tab sits after DNA Viewer and before DNA Admin, for the tick or the decider.
        i_dv, i_pool, i_admin = (page.index('{ id: "%s"' % t) for t in ("dna_viewer", "dashboard_pool", "dna_admin"))
        self.assertLess(i_dv, i_pool)
        self.assertLess(i_pool, i_admin)
        self.assertIn('{ id: "dashboard_pool", label: "Dashboard Pool", allowed: (t) => t.includes(POOL_REVIEW) || !!(me && me.is_decider === true),', page)
        self.assertIn('items: [{ id: "boards", label: "Boards" }, { id: "summary", label: "Summary" }],', page)
        # The screen reads PoolLib as it loads, so the helpers are inlined first; the CSS is in the style.
        self.assertLess(page.index("{{POOL_LIB_JS}}"), page.index("{{POOL_SCREEN_JS}}"))
        self.assertLess(page.index("{{POOL_SCREEN_CSS}}"), page.index("</style>"))
        # Sign-out clears every tool.
        self.assertIn("clearMain(); BE.reset(); DV.reset(); POOL.reset(); PR.reset(); CE.reset();", page)

    def test_pool_fixed_copy(self):
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        for copy in (
            "Vote on as many boards as you feel necessary, including ones outside your own area.",
            "These figures are as at 30/09/2026. This board could not be refreshed after the database changes of late October.",
            "The Dashboard Pool has not been loaded yet.",
            "You've reviewed ${reviewed} of ${all.length}",
            '"Decided: kept"', '"Decided: dropped"', 'text: "Pass"',
            "Show the figures as a table", "Full screen",
            # The decider's parts.
            "${n} reviewers have voted", 'const FLAG = "Votes changed since decided";',
            '"Keep this board"', '"Drop this board"', '"Clear decision"', '"Awaiting decision"',
        ):
            self.assertIn(copy, page)

    def test_pool_keeps_only_the_board_id(self):
        # The Dashboard Pool module stores nothing but the open board's id.
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        module = page[page.index("  const POOL = (() => {"):page.index("  // ---------- DNA Admin")]
        self.assertEqual(re.findall(r"putStored\(([^,]+),", module), ["BOARD_KEY"])
        self.assertIn('const BOARD_KEY = "hub.pool.board";', module)
        for word in ("localStorage", "sessionStorage", "indexedDB", "innerHTML", "insertAdjacentHTML"):
            self.assertNotIn(word, module)

    def test_no_em_dash_in_the_hub_or_its_stub(self):
        for path in (ROOT / "hub.src.html", ROOT / "tools" / "preview-stub.js", ROOT / "tools" / "pool-preview-check.js",
                     ROOT / "tools" / "rail-preview-check.js", *COMMISSION_FILES, *DPF_FILES, *JF_FILES, *MR_FILES):
            self.assertEqual(path.read_text(encoding="utf-8").count(chr(0x2014)), 0, path.name)

    def test_pool_preview_in_a_browser(self):
        # The preview hub, signed in through the stub, driven by tools/pool-preview-check.js in a
        # headless Chromium: voting, Pass, drafts, the fallback caveat, storage, sign-out, the tab
        # for the decider without the tick, and the decider's count, flag, decisions and Summary.
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if browser is None:
            self.skipTest("no Chromium browser found (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        preview = (tmp / "preview" / "hub.html").read_text(encoding="utf-8")
        signed_in = ("<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
                     " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'dashboard_pool', item: 'boards'}));"
                     " localStorage.setItem('hub.pool.board', 'example_widgets');</script>")
        check = (ROOT / "tools" / "pool-preview-check.js").read_text(encoding="utf-8").replace("</", "<\\/")
        i = preview.index("<script")
        page = preview[:i] + signed_in + preview[i:]
        j = page.rindex("</body>")  # the stub's made-up emails hold "</body>" too
        page = page[:j] + "<script>" + check + "</script>" + page[j:]
        (tmp / "check.html").write_text(page, encoding="utf-8")
        for query in ("as=reviewer", "as=decider", "as=admin", "as=viewer", "as=reviewer&poolempty=1"):
            with self.subTest(query=query):
                r = subprocess.run(
                    [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                     "--user-data-dir=" + str(tmp / ("profile-" + re.sub(r"\W", "-", query))),
                     "--virtual-time-budget=20000", "--dump-dom", (tmp / "check.html").as_uri() + "?" + query],
                    capture_output=True, text=True, encoding="utf-8", timeout=120)
                found = re.findall(r'<pre id="result">(.*?)</pre>', r.stdout, re.S)
                self.assertTrue(found and found[-1], "the check wrote no result: %s" % r.stderr[-500:])
                result = json.loads(html.unescape(found[-1]))
                if os.environ.get("POOL_CHECK_REPORT"):
                    print(json.dumps(result, indent=1, ensure_ascii=False))
                self.assertTrue(result["results"], "no checks ran")
                failed = [c for c in result["results"] if not c["ok"]]
                self.assertEqual(failed, [], json.dumps(failed, indent=1, ensure_ascii=False))

    def test_rail_preview_in_a_browser(self):
        # The preview hub, signed in through the stub and starting in Broker Emails, driven by
        # tools/rail-preview-check.js in a headless Chromium: the open tool's menu folds away and
        # comes back, another tool opens with its menu, and a tool with no items has nothing to fold.
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if browser is None:
            self.skipTest("no Chromium browser found (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        preview = (tmp / "preview" / "hub.html").read_text(encoding="utf-8")
        signed_in = ("<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
                     " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'broker_emails', item: 'new'}));</script>")
        check = (ROOT / "tools" / "rail-preview-check.js").read_text(encoding="utf-8").replace("</", "<\\/")
        i = preview.index("<script")
        page = preview[:i] + signed_in + preview[i:]
        j = page.rindex("</body>")
        page = page[:j] + "<script>" + check + "</script>" + page[j:]
        (tmp / "check.html").write_text(page, encoding="utf-8")
        for query in ("as=admin", "as=approveonly"):
            with self.subTest(query=query):
                r = subprocess.run(
                    [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                     "--user-data-dir=" + str(tmp / ("profile-" + re.sub(r"\W", "-", query))),
                     "--virtual-time-budget=20000", "--dump-dom", (tmp / "check.html").as_uri() + "?" + query],
                    capture_output=True, text=True, encoding="utf-8", timeout=120)
                found = re.findall(r'<pre id="result">(.*?)</pre>', r.stdout, re.S)
                self.assertTrue(found and found[-1], "the check wrote no result: %s" % r.stderr[-500:])
                result = json.loads(html.unescape(found[-1]))
                if os.environ.get("RAIL_CHECK_REPORT"):
                    print(json.dumps(result, indent=1, ensure_ascii=False))
                self.assertTrue(result["results"], "no checks ran")
                failed = [c for c in result["results"] if not c["ok"]]
                self.assertEqual(failed, [], json.dumps(failed, indent=1, ensure_ascii=False))

    def test_price_screen_preview_in_a_browser(self):
        # The preview hub, signed in through the stub and starting in Pricing > Supplier files, driven by
        # tools/price-preview-check.js in a headless Chromium (Phil Brook, 19/11/2026): with no gas band
        # sets the grid shows the ladder and New band set; a blank new set stays blank and the preview
        # waits until it is filled; Save saves and never applies; Apply saves a new set, then applies;
        # names already used are refused; View only sees no New band set or Save.
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if browser is None:
            self.skipTest("no Chromium browser found (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        preview = (tmp / "preview" / "hub.html").read_text(encoding="utf-8")
        signed_in = ("<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
                     " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'pricing', item: 'files'}));</script>")
        check = (ROOT / "tools" / "price-preview-check.js").read_text(encoding="utf-8").replace("</", "<\\/")
        i = preview.index("<script")
        page = preview[:i] + signed_in + preview[i:]
        j = page.rindex("</body>")
        page = page[:j] + "<script>" + check + "</script>" + page[j:]
        (tmp / "check.html").write_text(page, encoding="utf-8")
        for query in ("as=pricing", "as=pricingview"):
            with self.subTest(query=query):
                r = subprocess.run(
                    [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                     "--user-data-dir=" + str(tmp / ("profile-" + re.sub(r"\W", "-", query))),
                     "--window-size=1440,900", "--virtual-time-budget=120000", "--dump-dom", (tmp / "check.html").as_uri() + "?" + query],
                    capture_output=True, text=True, encoding="utf-8", timeout=180)
                found = re.findall(r'<pre id="result">(.*?)</pre>', r.stdout, re.S)
                self.assertTrue(found and found[-1], "the check wrote no result: %s" % r.stderr[-500:])
                result = json.loads(html.unescape(found[-1]))
                if os.environ.get("PRICE_CHECK_REPORT"):
                    print(json.dumps(result, indent=1, ensure_ascii=False))
                self.assertTrue(result["results"], "no checks ran")
                failed = [c for c in result["results"] if not c["ok"]]
                self.assertEqual(failed, [], json.dumps(failed, indent=1, ensure_ascii=False))

    def test_margins_screen_in_a_browser(self):
        # The Margins screen as Phil Brook's Margins mockup (19/11/2026), driven by
        # tools/margins-preview-check.js in a headless Chromium: the On chart row takes four band sets at
        # most; the Cell detail shows the cell's figures and its product's versions, with Restore as a
        # new change; Review changes and Save with a reason save through band_sets_save; View only sees
        # no Manage, Restore or Review.
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if browser is None:
            self.skipTest("no Chromium browser found (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        preview = (tmp / "preview" / "hub.html").read_text(encoding="utf-8")
        signed_in = ("<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
                     " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'pricing', item: 'bands'}));</script>")
        check = (ROOT / "tools" / "margins-preview-check.js").read_text(encoding="utf-8").replace("</", "<\\/")
        i = preview.index("<script")
        page = preview[:i] + signed_in + preview[i:]
        j = page.rindex("</body>")
        page = page[:j] + "<script>" + check + "</script>" + page[j:]
        (tmp / "check.html").write_text(page, encoding="utf-8")
        for query in ("as=pricing", "as=pricingview"):
            with self.subTest(query=query):
                r = subprocess.run(
                    [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                     "--user-data-dir=" + str(tmp / ("profile-" + re.sub(r"\W", "-", query))),
                     "--window-size=1440,900", "--virtual-time-budget=120000", "--dump-dom", (tmp / "check.html").as_uri() + "?" + query],
                    capture_output=True, text=True, encoding="utf-8", timeout=180)
                found = re.findall(r'<pre id="result">(.*?)</pre>', r.stdout, re.S)
                self.assertTrue(found and found[-1], "the check wrote no result: %s" % r.stderr[-500:])
                result = json.loads(html.unescape(found[-1]))
                if os.environ.get("MARGINS_CHECK_REPORT"):
                    print(json.dumps(result, indent=1, ensure_ascii=False))
                self.assertTrue(result["results"], "no checks ran")
                failed = [c for c in result["results"] if not c["ok"]]
                self.assertEqual(failed, [], json.dumps(failed, indent=1, ensure_ascii=False))

    def test_price_screen_makes_and_saves_band_sets(self):
        # Phil Brook, 19/11/2026: the Price screen makes band sets (the Margins page's form, shared),
        # keeps a blank one blank, waits for every band before previewing, and saves without applying
        # through the same save step Apply uses.
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        mine = src[src.index("// BEGIN PRICING"): src.index("// END PRICING")]
        ws = mine[mine.index("function workspace("): mine.index("// Band sets and splits (spec 4.4)")]
        self.assertEqual(mine.count("function newSetCard("), 1)
        self.assertIn("newSetCard({", ws)
        self.assertIn("open(newSetCard({", mine)
        self.assertEqual(mine.count('btn("Add to the grid"'), 1, "the form is written once")
        self.assertIn('btn("New product", () => newSetPanel(), "ghost small")', ws)
        self.assertIn('const saveBtn = btn("Save", () => doSave(), "ghost");', ws)
        self.assertIn('const applyBtn = btn("Apply", () => doApply(), "");', ws)
        self.assertEqual(ws.count('call("band_sets_save"'), 1, "Save and Apply share one save step")
        # bundle_save once, in the one save step: a change makes a new product configuration (Phil
        # Brook, 20/11/2026); the screen no longer updates one or saves a choice without margins.
        self.assertEqual(ws.count('call("bundle_save"'), 1)
        self.assertNotIn("bundleId: p.bundle.bundleId", ws)
        self.assertIn("async function saveStep(", ws)
        save = ws[ws.index("async function doSave("): ws.index("async function doApply(")]
        self.assertIn("saveStep(", save)
        self.assertNotIn('"apply"', save)
        self.assertNotIn("preview_selection", save)
        self.assertIn("No price has changed.", save)
        self.assertIn("saveStep(", ws[ws.index("async function doApply("):])
        self.assertIn("Fill every band of \" + gap.name + \" to see the preview.", ws)
        self.assertIn("G.firstGap(", ws)
        # The screen opens on the current product configuration, and a change is named with today's date.
        self.assertIn("G.currentConfig(bs.bundles, bs.bandSets, file.supplierId)", ws)
        # 20/11/2026: what is live comes first; the most recently saved configuration is the fallback.
        self.assertIn("G.liveChoice(liveInfo && liveInfo.rows, file.supplierId, file.fuel, bs.bandSets, bs.bundles)", ws)
        self.assertIn("Current: the live products (no saved product configuration matches).", ws)
        self.assertIn("G.defaultConfigName(", ws)
        self.assertIn('"New product configuration:"', ws)
        self.assertIn('"More options"', ws)
        self.assertIn('"Use a different product configuration"', ws)
        self.assertNotIn("They are saved when you apply.", mine)
        # The rules still show their sentences.
        self.assertIn("Choose at most \" + MAX_PICKS + \" products.", ws)
        self.assertIn("G.selectionProblem(", ws)
        self.assertIn("STALE_TEXT(c.name)", ws)
        # The grid shows the ladder's bands when there are no band sets.
        self.assertIn("opts.emptyText", mine)
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        self.assertIn("Gamma_gas_example_06112026.xlsx", stub)
        self.assertNotIn('addNamed("gas"', stub)

    def test_pricing_tab_is_in_the_built_hub(self):
        page = (ROOT / "hub.html").read_text(encoding="utf-8")
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        self.assertIn('id: "pricing", label: "Pricing"', page)
        self.assertIn('allowed: (t) => t.some((c) => c.startsWith("pricing."))', page)
        for item in ("files", "bands", "splits", "book"):
            self.assertIn('{ id: "%s"' % item, page)
        # Margins and Splits are two screens (plain-words change, 18/11/2026), margins first.
        self.assertIn('{ id: "bands", label: "Margins", need: PR_VIEW }', page)
        self.assertIn('{ id: "splits", label: "Splits", need: PR_VIEW }', page)
        self.assertLess(page.index('{ id: "bands"'), page.index('{ id: "splits"'))
        # Runs and publishing is gone: files are priced from the Supplier files workspace.
        self.assertNotIn('{ id: "runs", label: "Runs and publishing"', page)
        self.assertIn("/functions/v1/dna-pricing", page)
        # The three inlined modules: the spreadsheet library, the adapters and the exports.
        self.assertIn("SheetJS", page)
        self.assertIn("function parseSupplierFile(", page)
        self.assertIn("return { FORMATS, ROW_KEYS, parseSupplierFile };", page)
        self.assertIn("function workbookFor(", page)
        self.assertIn("return { BROKER_SHEET, BROKER_GAS_SHEET, UD_SHEET, BROKER_HEADER, BROKER_GAS_HEADER, UD_HEADER, UD_MIN_TERM_MONTHS, brokerSheet, brokerGasSheet, udUploadSheet, workbookFor };", page)
        self.assertIn("function selectionProblem(", page)
        self.assertIn("return { parseMargin,", page)
        self.assertIn("function bookHealth(", page)
        self.assertNotIn("{{", page)
        # The source holds the placeholders; the build holds the code.
        for key in ("XLSX_LIB", "PRICING_ADAPTERS", "PRICING_EXPORTS", "PRICING_GRID", "PRICING_HEALTH"):
            self.assertIn("{{%s}}" % key, src)
        self.assertNotRegex(page, r"(?m)^export\b")

    def test_no_em_dash_in_the_built_hub(self):
        # The inlined library holds em dashes; they are written as escapes, so none is in the page.
        self.assertNotIn("\u2014", (ROOT / "hub.html").read_text(encoding="utf-8"))
        self.assertNotIn("\u2014", (ROOT / "hub.src.html").read_text(encoding="utf-8"))

    def test_pricing_never_says_activate_and_keeps_no_data_in_storage(self):
        # R15: the page never activates a file. Browser storage holds only the hub's two keys.
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        mine = src[src.index("// BEGIN PRICING"): src.index("// END PRICING")]
        self.assertNotIn("activate", mine.lower())
        for word in ("localStorage", "sessionStorage", "indexedDB", "innerHTML", "getStored", "putStored"):
            self.assertNotIn(word, mine, word)
        self.assertEqual(set(re.findall(r"dyce\.hub\.[a-z]+", src)), {"dyce.hub.token", "dyce.hub.where"})

    def test_pricing_stub_answers_every_op_with_four_ticks(self):
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        ops = ("overview split_list book_live book_rows book_check band_set_retire "
               "split_save split_publish apply publish_abandon output_upload_url output_record "
               "output_link band_sets band_set_history band_sets_save bundle_save bundle_retire ladder_save "
               "file_regions preview_selection").split()
        for op in ops:
            self.assertIn('"%s"' % op, stub, op)
        for tick in ("pricing.view", "pricing.load", "pricing.set", "pricing.publish"):
            self.assertIn('"%s"' % tick, stub, tick)
        self.assertIn("pricing:", stub)
        # Ops no screen calls any more have no stub answer (task 9).
        mine = stub[stub.index("// ---------- Pricing: the dna-pricing"): stub.index("// ---------- Commission Engine")]
        for gone in ("file_start", "file_rows", "file_finish", "file_reject", "run_set", "run_set_prepare", "preview", "band_set_get", "band_set_new", "band_set_copy", "band_set_save", "band_set_approve", "publish"):
            self.assertNotIn('"%s"' % gone, mine, gone)

    def test_supplier_files_has_no_hand_load_and_links_each_price_book_to_its_folder(self):
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        mine = src[src.index("// BEGIN PRICING"): src.index("// END PRICING")]
        self.assertIn('PR_HEALTH.folderUrl(b.folder), target: "_blank", rel: "noopener"', mine)
        self.assertNotIn("Load a file by hand", mine)
        for gone in ("loadCard", "file_start", "file_rows", "file_finish", "drawReport", "splitRows", "T.load"):
            self.assertNotIn(gone, mine, gone)

    def test_band_sets_and_splits_screen_calls_the_v2_ops(self):
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        mine = src[src.index("// BEGIN PRICING"): src.index("// END PRICING")]
        for op in ("band_sets", "band_set_history", "band_sets_save", "band_set_retire", "bundle_save",
                   "bundle_retire", "ladder_save", "split_list", "split_save", "split_publish"):
            self.assertIn('"%s"' % op, mine, op)
        for gone in ("band_set_new", "band_set_copy", "band_set_save", "band_set_approve", "function drawEditor", "async function splits("):
            self.assertNotIn(gone, mine, gone)
        # Publishing a split no longer reprices anything, so the page does not say it did.
        self.assertNotIn("r.runsPrepared", mine[mine.index("// Band sets and splits (spec 4.4)"): mine.index("// After Apply: wait for the book")])
        self.assertIn("G.toSavePayload(", mine)
        self.assertIn("return { show, reset, drawGrid };", mine)

    def test_pricing_page_shows_the_database_figures(self):
        # The load report shows the rows the database holds (M7); the hand-load card no longer reports runs
        # prepared; the preview shows the figures the function works out (sellAnnualPence, marginAnnualPence).
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        mine = src[src.index("// BEGIN PRICING"): src.index("// END PRICING")]
        self.assertIn("sellAnnualPence", mine)
        self.assertIn("marginAnnualPence", mine)
        self.assertNotIn("sell_tac_pence", mine)
        self.assertNotIn('"Rows loaded: " + comma(added)', mine)
        self.assertNotIn("runs_prepared", mine)
        self.assertNotIn("run_set_prepare", mine)
        self.assertNotIn("Load a file by hand", mine)
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        self.assertIn("sellAnnualPence", stub)
        self.assertNotIn("runs_prepared", stub)

    def test_price_this_file_workspace_calls_the_v2_ops(self):
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        mine = src[src.index("// BEGIN PRICING"): src.index("// END PRICING")]
        for op in ("overview", "file_regions", "preview_selection", "apply", "band_sets", "band_sets_save", "bundle_save", "book_live", "publish_abandon"):
            self.assertIn('"%s"' % op, mine, op)
        for gone in ('call("run_set"', 'call("preview"', 'call("publish"', "async function runs(", "function previewCard(", "function prepareCard("):
            self.assertNotIn(gone, mine, gone)
        # The three states of a file the list shows, and the one sentence for a stale band set.
        self.assertIn('btn(f.state === "live" ? "Reprice" : "Price"', mine)
        self.assertIn("f.canApply", mine)
        self.assertIn("was made on an older ladder. Open it on Margins and save it again.", mine)
        self.assertIn("Separate acquisition and renewal", mine)
        self.assertNotIn("Same for acquisition and renewal", mine)
        for gone in ('"Update " + src.name', '"New version of "', '"Save the changed products"', '"Save as product configuration"'):
            self.assertNotIn(gone, mine, gone)
        self.assertIn("G.selectionProblem(", mine)
        self.assertIn("G.toPreviewItems(", mine)
        # Attention items are keyed by product and sale type (ruling P8), in camelCase, in the page and the stub.
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        self.assertIn("attention.push({ product: it.product, saleType: it.saleType, issue:", stub)
        self.assertIn("rangeMinKwh:", stub)
        self.assertIn("rateCount:", stub)
        self.assertNotIn("range_min_kwh", mine)
        self.assertNotIn("a.label ||", mine)
        self.assertIn("a.rangeMinKwh", mine)
        # Edits are kept unless something was actually saved before a refusal.
        self.assertIn("if (err && err.savedSomething) {", mine)
        self.assertNotIn("afterSave", mine)
        self.assertIn("afterPublish(", mine)
        self.assertIn("makeFiles(", mine)
        # afterPublish and makeFiles are not inside a removed screen.
        self.assertIn("async function afterPublish(set, before, box, alive)", mine)

    def test_pricing_says_product_configuration_not_bundle(self):
        # Phil Brook, 19/11/2026: in what a person reads on the Pricing tab a bundle is a "product
        # configuration". Code names (bundleId, bundle_save, bundle_retire, the "bundle" switch value)
        # keep the old word; a text with a space in it is something a person reads.
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        mine = src[src.index("// BEGIN PRICING"): src.index("// END PRICING")]
        texts = [t for t in re.findall(r'"([^"\n]*)"', mine) if " " in t]
        self.assertEqual([t for t in texts if re.search(r"(?i)bundle|pricing configuration", t)], [])
        # Phil Brook, 19/11/2026: a band set is a "product" in what a person reads, and what was the
        # product (Standard, Gold and so on) is the "product type". Op names such as band_sets_save keep
        # the old words.
        self.assertEqual([t for t in texts if re.search(r"(?i)band sets?\b", t)], [])
        for text in ('"By product type"', 'field("Product type", prod)', '"Manage products"', '"New product"', '"Versions of this product"'):
            self.assertIn(text, mine, text)
        grid = (ROOT / "pricing" / "grid.js").read_text(encoding="utf-8")
        self.assertIn("rows.push({ k: 'Product type', v:", grid)
        self.assertEqual(re.findall(r"'[^'\n]*band sets?\b[^'\n]*'", grid), [])
        for text in ('"By product configuration"', '"New product configuration"', '"Edit product configuration members"',
                     '"Retire product configuration"', '"New product configuration:"', '"Use a different product configuration"',
                     '"None (all suppliers)"', '"All suppliers"'):
            self.assertIn(text, mine, text)

    def test_pricing_plain_words_and_usability(self):
        # The plain-words change (18/11/2026): the preview as a table of annual cost by usage and
        # term, Manage and a save bar on Margins, Check a price on the Live price book, region names,
        # and the database's attention codes as sentences.
        src = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        mine = src[src.index("// BEGIN PRICING"): src.index("// END PRICING")]
        for text in ("function drawPivot(", '"All rates and margins"', '"Check before applying"', 'class: "savebar"',
                     '"Manage products"', "async function splitsPage(n)", '"Check a price"', 'call("book_check"',
                     "const ISSUE_TEXT = {", "const regionText = ", "const personName = ", '"Rebuild files"', '"Abandon update"'):
            self.assertIn(text, mine, text)
        for gone in ('"Engine version"', '"Proposed sell annual cost"', '"Make the files again"', '"Band sets to price with"',
                     '"Rows loaded of source"', '"Apply this choice"', "Nothing is saved until", '"Show it"'):
            self.assertNotIn(gone, mine, gone)
        # A grid item holding a wide table does not push the page sideways.
        self.assertIn("#pr .card > * { min-width: 0; }", src)

    def test_this_file_holds_no_em_dash(self):
        # M6: the em dashes this file tests for are written as escapes.
        self.assertNotIn("\u2014", Path(__file__).read_text(encoding="utf-8"))

    def test_commission_tab_and_its_parts(self):
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        # The tab sits after Dashboard Pool (and Pricing) and before DNA Admin, for any commission tick.
        i_pool, i_ce, i_admin = (page.index('{ id: "%s"' % t) for t in ("dashboard_pool", "commission", "dna_admin"))
        self.assertLess(i_pool, i_ce)
        self.assertLess(i_ce, i_admin)
        self.assertIn('const CE_VIEW = "commission.view", CE_DECIDE = "commission.decide", CE_BUILD = "commission.build";', page)
        self.assertIn('{ id: "commission", label: "Commission Engine", allowed: (t) => t.some((c) => c.startsWith("commission.")),', page)
        # Piece 8 (Home and Audit): Home is the first item, in no group, opening with any of the ten commission ticks
        # (the function's ALL_TICKS, listed once as ALL_CE), so it is the item the tab opens on.
        self.assertIn('  const ALL_CE = [CE_VIEW, CE_DECIDE, CE_BUILD, CE_FINANCE_CHECK, CE_APPROVE, CE_FINANCE_FILE, CE_NOT_PAID,'
                      ' CE_INVOICES, CE_ADHOC, CE_BROKERS];', page)
        self.assertLess(page.index('const CE_BROKERS = "commission.brokers";'), page.index("const ALL_CE = ["))
        self.assertIn('items: [{ id: "home", label: "Home", need: ALL_CE },\n'
                      '              { id: "lines", label: "Lines", group: "Monthly run", need: [CE_VIEW, CE_DECIDE] },', page)
        self.assertNotRegex(page, r'\{ id: "home", label: "Home", group:')
        # Decide alone opens Lines and Exceptions (spec 4.2.1, the function's PAGE_TICKS); Decisions and
        # Runs need View. A need may be a list, and both menu filters read it through mayOpen.
        self.assertIn('{ id: "lines", label: "Lines", group: "Monthly run", need: [CE_VIEW, CE_DECIDE] },', page)
        self.assertIn('{ id: "exceptions", label: "Exceptions", group: "Monthly run", need: [CE_VIEW, CE_DECIDE] },', page)
        self.assertIn("const mayOpen = (x) => !x.need || [].concat(x.need).some((c) => ticks().includes(c));", page)
        self.assertIn("const hasItems = (t) => t.items.some(mayOpen);", page)
        self.assertIn("const items = t.items.filter(mayOpen);", page)
        self.assertNotIn("ticks().includes(x.need)", page)
        self.assertNotIn("Piece 1 is read-only", page)
        self.assertNotIn("Piece 1 of the Commission Engine is read-only", page)
        self.assertIn('{ id: "decisions", label: "Decisions", group: "Monthly run", need: CE_VIEW },', page)
        self.assertIn('{ id: "runs", label: "Runs", group: "Monthly run", need: CE_VIEW },', page)
        # Piece 4 (approving): Finance checks opens with View or Finance check, Finalise with View or
        # Approve, as the function's PAGE_TICKS; each between Decisions and Runs, as the laptop's menu,
        # with the laptop's description (config/navigation.py DESCRIPTIONS) as its title.
        self.assertIn('const CE_FINANCE_CHECK = "commission.finance_check", CE_APPROVE = "commission.approve", '
                      'CE_FINANCE_FILE = "commission.finance_file";', page)
        self.assertIn('{ id: "finance", label: "Finance checks", group: "Monthly run", need: [CE_VIEW, CE_FINANCE_CHECK],\n'
                      '                desc: "Each line\'s commission recomputed from the source data and set against the run, '
                      'worst difference first, for Finance to agree or query." },', page)
        self.assertIn('{ id: "finalise", label: "Finalise", group: "Monthly run", need: [CE_VIEW, CE_APPROVE],\n'
                      '                desc: "Shows whether the run can be approved, what is blocking it and where each item is '
                      'fixed, and approves it when nothing is." },', page)
        # Not paid (its own piece): opens with View or Not paid, directly after Finalise.
        self.assertIn('const CE_NOT_PAID = "commission.not_paid";', page)
        self.assertIn('{ id: "not_paid", label: "Not paid", group: "Monthly run", need: [CE_VIEW, CE_NOT_PAID],\n'
                      '                desc: "Decisions not to pay a broker or lines on an approved run, and why." },', page)
        order = [page.index('{ id: "%s", label: "%s"' % pair) for pair in (("decisions", "Decisions"),
                 ("finance", "Finance checks"), ("finalise", "Finalise"), ("not_paid", "Not paid"), ("runs", "Runs"), ("availability", "Availability"))]
        self.assertEqual(order, sorted(order))
        self.assertIn('"aria-current": x.id === it.id ? "page" : null, title: x.desc || null, text: x.label });', page)
        # The downloads' workbook maker (parts/commission-files.js, window.CeFiles) is inlined after
        # SheetJS (PR_XLSX), which it is handed, and before the module that uses it.
        self.assertLess(page.index("const PR_XLSX = {{XLSX_LIB}};"), page.index("{{COMMISSION_FILES_JS}}"))
        self.assertLess(page.index("{{COMMISSION_FILES_JS}}"), page.index("{{COMMISSION_JS}}"))
        self.assertIn("Finance check opens Finance checks; Approve opens Finalise; Not paid opens Not paid; "
                      "Invoices opens Invoices; Ad-hoc opens Ad-hoc; Brokers opens Billing records, Billing changes, Contracts and No-pay list."
                      " Any Commission Engine tick opens Home; View opens By meter.", page)
        # Piece 5 (Invoices and sending): its own group after the Monthly run, opening with the Invoices tick
        # alone (the function's PAGE_TICKS), with the laptop's description (config/navigation.py DESCRIPTIONS
        # for admin:commission_invoice_list) as its title.
        self.assertIn('const CE_INVOICES = "commission.invoices";', page)
        self.assertIn('{ id: "invoices", label: "Invoices", group: "Invoices", need: CE_INVOICES,\n'
                      '                desc: "The run\'s broker invoices and their total, set against the Finance file\'s payable '
                      'total for the same run." },', page)
        self.assertLess(page.index('{ id: "availability", label: "Availability"'), page.index('{ id: "invoices", label: "Invoices"'))
        # Piece 6 (ad-hoc invoices and credits): Ad-hoc, in the Invoices group straight after Invoices, opening with the
        # Ad-hoc tick alone (the function's PAGE_TICKS), Phil only until the adhoc piece is signed off.
        self.assertIn('const CE_ADHOC = "commission.adhoc";', page)
        self.assertIn('              { id: "adhoc", label: "Ad-hoc", group: "Invoices", need: CE_ADHOC,\n'
                      '                desc: "Ad-hoc invoices and credits for one broker, paid separately from the monthly run." },', page)
        self.assertLess(page.index('{ id: "invoices", label: "Invoices"'), page.index('{ id: "adhoc", label: "Ad-hoc"'))
        # Piece 7 (Brokers): a group after Invoices with four items, each opening with View or the Brokers tick (the
        # function's PAGE_TICKS), with the laptop's descriptions (config/navigation.py DESCRIPTIONS) as their titles.
        self.assertIn('const CE_BROKERS = "commission.brokers";', page)
        self.assertIn('              { id: "adhoc", label: "Ad-hoc", group: "Invoices", need: CE_ADHOC,\n'
                      '                desc: "Ad-hoc invoices and credits for one broker, paid separately from the monthly run." },\n'
                      '              { id: "billing", label: "Billing records", group: "Brokers", need: [CE_VIEW, CE_BROKERS],\n'
                      '                desc: "Each broker\'s billing details, such as the Sage account reference, invoice prefix and VAT number." },\n'
                      '              { id: "billing_changes", label: "Billing changes", group: "Brokers", need: [CE_VIEW, CE_BROKERS],\n'
                      '                desc: "Every change made to a broker billing record, newest first, with who made it." },\n'
                      '              { id: "contracts", label: "Contracts", group: "Brokers", need: [CE_VIEW, CE_BROKERS],\n'
                      '                desc: "The contract book loaded from HubSpot, searchable by HubSpot id, meter, contract id or broker." },\n'
                      '              { id: "no_pay", label: "No-pay list", group: "Brokers", need: [CE_VIEW, CE_BROKERS],\n'
                      '                desc: "The brokers whose commission is withheld, for which months and why, and where a broker is added to the list or taken off it." },', page)
        self.assertLess(page.index('{ id: "adhoc", label: "Ad-hoc"'), page.index('{ id: "billing", label: "Billing records"'))
        # Piece 8 (Home and Audit): an Audit group after Brokers with one item, By meter, opening with View (the function's
        # PAGE_TICKS), with the laptop's description (config/navigation.py DESCRIPTIONS) as its title. It is the last item.
        self.assertIn('              { id: "no_pay", label: "No-pay list", group: "Brokers", need: [CE_VIEW, CE_BROKERS],\n'
                      '                desc: "The brokers whose commission is withheld, for which months and why, and where a broker is added to the list or taken off it." },\n'
                      '              { id: "audit", label: "By meter", group: "Audit", need: CE_VIEW,\n'
                      '                desc: "One row per audited meter across every run, opening to show its issues month by month." }],\n'
                      '      render: renderCommission },', page)
        self.assertLess(page.index('{ id: "home", label: "Home"'), page.index('{ id: "lines", label: "Lines"'))
        self.assertLess(page.index('{ id: "no_pay", label: "No-pay list"'), page.index('{ id: "audit", label: "By meter"'))
        self.assertLess(page.index('{ id: "billing", label: "Billing records"'), page.index('{ id: "billing_changes", label: "Billing changes"'))
        self.assertLess(page.index('{ id: "billing_changes", label: "Billing changes"'), page.index('{ id: "contracts", label: "Contracts"'))
        self.assertLess(page.index('{ id: "contracts", label: "Contracts"'), page.index('{ id: "no_pay", label: "No-pay list"'))
        # Piece 3 (building): Availability opens with View or Build, as the function's PAGE_TICKS does;
        # Build and Load are its buttons, and their job pages are reached from it (no menu item).
        self.assertIn('{ id: "availability", label: "Availability", group: "Monthly run", need: [CE_VIEW, CE_BUILD] },', page)
        self.assertNotIn('label: "Build", group', page)
        self.assertIn("render: renderCommission },", page)
        # The module uses the hub's session, helpers and sanitiser, so it is inlined inside the
        # hub's script after the sanitiser; its styles are in the style element.
        self.assertLess(page.index("  // END DV SANITISER"), page.index("{{COMMISSION_JS}}"))
        self.assertLess(page.index("{{COMMISSION_JS}}"), page.index("  // ---------- Dashboard Pool"))
        self.assertLess(page.index("{{COMMISSION_CSS}}"), page.index("</style>"))
        # Sign-out clears every tool, the Commission Engine last.
        self.assertIn("clearMain(); BE.reset(); DV.reset(); POOL.reset(); PR.reset(); CE.reset();", page)

    def test_commission_home_charts_are_coloured_from_tokens(self):
        # Piece 8 (Home): the function's charts carry ce-chart-* classes and no colour of their own (home-charts.ts); the
        # tab colours them from tokens, scoped to #ce: navy columns, grey rules, the status tokens for the three outcomes
        # (each named in the legend and the table), muted labels. No magenta and no literal colour in any chart rule.
        css = (ROOT / "parts" / "commission.css").read_text(encoding="utf-8")
        rules = re.findall(r"^(#ce [^{]*\.ce-chart[^{]*)\{([^}]*)\}", css, re.M)
        self.assertTrue(rules)
        for selector, body in rules:
            self.assertNotIn("magenta", body, selector)
            self.assertNotRegex(body, r"#[0-9A-Fa-f]{3,8}\b", selector)
        declared = {s.strip(): b for s, b in rules}
        self.assertIn("fill: var(--brand-navy);", declared["#ce .ce-chart-bar"])
        self.assertIn("fill: var(--status-critical);", declared["#ce .ce-chart-no"])
        self.assertIn("fill: var(--status-ok);", declared["#ce .ce-chart-yes"])
        self.assertIn("fill: var(--status-warn);", declared["#ce .ce-chart-maybe"])
        self.assertIn("stroke: var(--hairline);", declared["#ce .ce-chart-grid"])
        self.assertIn("stroke: var(--hairline);", declared["#ce .ce-chart-axis"])
        self.assertIn("fill: var(--muted);", declared["#ce .ce-chart-label"])
        self.assertIn("font-family: var(--font);", declared["#ce .ce-chart-label"])
        self.assertIn("display: block;", declared["#ce svg.ce-chart"])
        for cls in ("ce-chart-legend", "ce-chart-key", "ce-chart-swatch"):
            self.assertRegex(css, r"(?m)^#ce (svg)?\.%s \{" % cls)
        # The header says where the status tokens are used: badges, and the Home outcome chart with its legend.
        self.assertIn("also on the Home outcome chart, each named in its legend", css)

    def test_commission_module_talks_only_to_its_function_and_keeps_nothing(self):
        js = (ROOT / "parts" / "commission.js").read_text(encoding="utf-8")
        self.assertIn('const CE_ENDPOINT = "https://rlpnbwjppylhcpybpqim.supabase.co/functions/v1/commission-engine";', js)
        # Its own allowlist of the function's pages (ruling R6), the four deciding pages added in piece 2;
        # DNA Viewer's pagePath is not widened. /uplift is a form action only, never a page.
        self.assertIn('const PAGES = new Set(["/runs", "/run", "/lines", "/line", "/exceptions", "/decisions", "/decision",'
                      ' "/decide", "/set-broker", "/choose-broker", "/resolve",'
                      ' "/availability", "/availability-month", "/build-job", "/load-job",'
                      ' "/finance", "/finance-check", "/finalise", "/not-paid", "/not-paid-record",\n'
                      '      "/invoices", "/invoice-generate", "/send-schedule", "/run-reopen",\n'
                      '      "/adhoc", "/adhoc-invoice", "/adhoc-not-paid", "/adhoc-schedule",\n'
                      '      "/billing", "/billing-record", "/billing-missing", "/billing-add", "/billing-changes", "/contracts", "/no-pay", "/no-pay-entry",\n'
                      '      "/home", "/audit", "/audit-meter"]);', js)
        # A form that posts is an act call, its action named by the form's path. Piece 4: the line
        # check form posts to /finance-check, Re-check now to /check-billing, the approve to /finalise.
        self.assertIn('const ACT = { "/decide": "decide", "/uplift": "enter_uplift", "/set-broker": "set_broker",'
                      ' "/choose-broker": "choose_broker", "/resolve": "resolve", "/build": "build", "/load": "load",'
                      ' "/finance-check": "finance_check", "/check-billing": "check_billing", "/finalise": "finalise",\n'
                      '      "/not-paid": "not_paid", "/not-paid-withdraw": "not_paid_withdraw",\n'
                      '      "/invoice-generate": "generate", "/invoice-files": "invoice_files", "/send-schedule": "schedule",'
                      ' "/send-cancel": "send_cancel", "/run-reopen": "reopen", "/send-retry": "send_retry", "/send-mark": "send_mark",\n'
                      '      "/adhoc-create": "adhoc_create", "/adhoc-not-paid": "adhoc_lines_add", "/adhoc-meter-add": "adhoc_meter_add",'
                      ' "/adhoc-line-set": "adhoc_line_set", "/adhoc-line-remove": "adhoc_line_remove", "/adhoc-suggest": "adhoc_suggest",'
                      ' "/adhoc-delete": "adhoc_delete", "/adhoc-ready": "adhoc_ready", "/adhoc-pdf": "adhoc_pdf", "/adhoc-schedule": "adhoc_schedule",'
                      ' "/adhoc-send-cancel": "adhoc_send_cancel", "/adhoc-send-retry": "adhoc_send_retry", "/adhoc-send-mark": "adhoc_send_mark",'
                      ' "/adhoc-withdraw": "adhoc_withdraw",\n'
                      '      "/billing-edit": "billing_edit", "/billing-create": "billing_create", "/no-pay-add": "no_pay_add",'
                      ' "/no-pay-change": "no_pay_change", "/no-pay-remove": "no_pay_remove" };', js)
        # Piece 5 (Invoices and sending): the four pages sit under the menu item invoices, which opens /invoices;
        # /invoice-files, /send-cancel, /send-retry and /send-mark are post paths only.
        self.assertIn('"/invoices": "invoices", "/invoice-generate": "invoices", "/send-schedule": "invoices", "/run-reopen": "invoices"', js)
        self.assertIn('not_paid: "/not-paid", invoices: "/invoices", adhoc: "/adhoc",\n'
                      '      billing: "/billing", billing_changes: "/billing-changes", contracts: "/contracts", no_pay: "/no-pay",\n'
                      '      home: "/home", audit: "/audit" };', js)
        # Piece 8 (Home and Audit): /home sits under the menu item home, By meter and Meter under audit; an item with no
        # page of its own opens Home, which every commission tick opens.
        self.assertIn('"/home": "home", "/audit": "audit", "/audit-meter": "audit" };', js)
        self.assertIn('go({ path: START[item] || START.home, query: Object.create(null) }, false);', js)
        self.assertNotIn('START[item] || "/lines"', js)
        # Piece 6 (ad-hoc): the four pages sit under the menu item adhoc, which opens /adhoc; the other twelve action paths
        # are post paths only (/adhoc-not-paid and /adhoc-schedule are pages as well).
        self.assertIn('"/adhoc": "adhoc", "/adhoc-invoice": "adhoc", "/adhoc-not-paid": "adhoc", "/adhoc-schedule": "adhoc",\n'
                      '      "/billing": "billing", "/billing-record": "billing", "/billing-missing": "billing", "/billing-add": "billing",'
                      ' "/billing-changes": "billing_changes", "/contracts": "contracts", "/no-pay": "no_pay", "/no-pay-entry": "no_pay",\n'
                      '      "/home": "home", "/audit": "audit", "/audit-meter": "audit" };', js)
        # Piece 7 (Brokers): the five action paths are post paths only, never pages.
        for post_only in ("/billing-edit", "/billing-create", "/no-pay-add", "/no-pay-change", "/no-pay-remove"):
            self.assertNotIn('"%s",' % post_only, js[js.index("const PAGES"):js.index("const ACT")])
            self.assertNotIn('"%s"]' % post_only, js[js.index("const PAGES"):js.index("const ACT")])
        # A refused act that carries a page (a refused Brokers form, call 8): the page is drawn through the same sanitised
        # path, with the refused sentence, in place of going to the answer's address; an answer with no page is unchanged.
        self.assertIn("if (r.refused === true && r.page && typeof r.page === \"object\")", js)
        self.assertIn("say(parts.msg, message, true);", js)
        for post_only in ("/invoice-files", "/send-cancel", "/send-retry", "/send-mark", "/adhoc-create", "/adhoc-meter-add",
                          "/adhoc-line-set", "/adhoc-line-remove", "/adhoc-suggest", "/adhoc-delete", "/adhoc-ready", "/adhoc-pdf",
                          "/adhoc-send-cancel", "/adhoc-send-retry", "/adhoc-send-mark", "/adhoc-withdraw"):
            self.assertNotIn('"%s",' % post_only, js[js.index("const PAGES"):js.index("const ACT")])
        # No comment calls Not paid piece 5: it is its own piece, and Invoices is piece 5. Checked in either order and
        # any case over the module, the page generator and the stub it writes into.
        for path in (ROOT / "parts" / "commission.js", ROOT / "tools" / "ce-preview-pages.mjs",
                     ROOT / "tools" / "preview-stub.js"):
            self.assertIsNone(re.search(r"not paid \(piece 5\)|piece 5 \(not paid\)",
                                        path.read_text(encoding="utf-8"), re.IGNORECASE), path.name)
        # Auto-continue: a page carrying a data-ce-continue form has it submitted once more 300 ms after it draws,
        # through the same act path (the one fetch), never after a refusal or a page showing an error, and at most
        # CONTINUE_MAX rounds since the page was opened.
        self.assertIn("const CONTINUE_MAX = 40;", js)
        self.assertIn("const CONTINUE_AFTER = 300;", js)
        self.assertIn('parts.body.querySelector("form[data-ce-continue]")', js)
        self.assertIn("if (!f || (after && after.refused) || parts.msg.classList.contains(\"refused\")) return;", js)
        self.assertIn("if (rounds >= CONTINUE_MAX)", js)
        self.assertIn("f.requestSubmit();", js)
        # A round waits while a download is on its way, so the download's answer is not dropped by the round's move.
        self.assertIn("if (fetching > 0) { saving = setTimeout(press, CONTINUE_AFTER); return; }", js)
        self.assertIn("      fetching++;\n      try {\n        const r = await call(\"file\", fields);", js)
        self.assertIn("      } finally {\n        fetching--;", js)
        self.assertIn("if (!res.ok || !j.ok) throw", js)
        # The three invoice downloads send invoice or message from the button, through the same file op.
        self.assertIn('const FILE_ID = { invoice_pdf: "invoice", invoice_report: "invoice", invoice_eml: "message", adhoc_pdf: "adhoc" };', js)
        # Piece 6: the ad-hoc PDF names its document (data-adhoc) and no run; every other kind still needs data-run.
        self.assertIn('if ((kind !== "workbook" && kind !== "finance" && !idName) || (!runless && !run)) return;', js)
        self.assertIn('const runless = kind === "adhoc_pdf";', js)
        # The continue form of the ad-hoc Suggest page is pressed by the same keepSaving, with its own sentence at the cap.
        self.assertIn('"This page stopped working out suggestions by itself after 40 rounds. Press Work out suggestions to go on."', js)
        self.assertIn("const controls = () => parts.body.querySelectorAll(\"input, select, button, textarea\");", js)
        self.assertIn('"/finance": "finance", "/finance-check": "finance", "/finalise": "finalise"', js)
        self.assertIn('finance: "/finance", finalise: "/finalise", not_paid: "/not-paid"', js)
        # Not paid (its own piece): both pages belong to the menu item not_paid; /not-paid-withdraw is a post path only.
        self.assertIn('"/not-paid": "not_paid", "/not-paid-record": "not_paid"', js)
        self.assertNotIn('"/not-paid-withdraw"]', js)
        # Piece 4's downloads: the file op through the one fetch, the answer made into bytes by
        # CeFiles with the hub's SheetJS, saved through a Blob link as Pricing saves its files (no
        # window.open), and drawn on Lines for the Finance file tick with the laptop's note.
        self.assertIn('call("file", fields)', js)
        self.assertIn("const fields = runless ? { kind } : { kind, run };", js)
        self.assertIn("CeFiles.fileFor(PR_XLSX, kind, r.file)", js)
        self.assertIn("URL.createObjectURL(new Blob([f.bytes], { type: f.type }))", js)
        self.assertIn('el("a", { href: url, download: f.name })', js)
        self.assertIn("setTimeout(() => URL.revokeObjectURL(url), 60000);", js)
        self.assertIn("ticks().includes(CE_FINANCE_FILE)", js)
        self.assertIn('"Both exports are of the whole run, not of the filter on screen"', js)
        self.assertIn(""", and the Finance file carries every line the effective answer is Yes on: the human decision where there is one, else the rules'. It is a draft and needs a named person's check before any money moves.""", js)
        self.assertNotIn("atob(", js)
        self.assertNotIn("TextDecoder", js)
        # Piece 3: a job page carrying the function's data-poll marker is asked for again, every 3 s for
        # a build and 10 s for a load (the interval is the hub's, not the page's), one call at a time,
        # for at most 15 minutes; leaving the page or signing out stops it.
        self.assertIn('const POLL = { "/build-job": 3000, "/load-job": 10000 };', js)
        self.assertIn("const POLL_FOR = 15 * 60 * 1000;", js)
        self.assertIn('parts.body.querySelector("[data-poll]")', js)
        self.assertIn("function reset() { stopFollowing();", js)
        self.assertNotIn("setInterval", js)
        # Outside links (data-external-href) open in a new tab without an opener, for https on
        # github.com (Dyce-Energy-Ltd) or the Dyce SharePoint host only.
        self.assertIn('window.open(u, "_blank", "noopener")', js)
        self.assertIn('u.hostname === "dyceenergy.sharepoint.com"', js)
        self.assertIn('u.hostname === "github.com" && u.pathname.startsWith("/Dyce-Energy-Ltd/")', js)
        self.assertEqual(js.count("window.open("), 1)
        self.assertIn('call("act", { action, fields })', js)
        # Every value of a form is sent, repeats kept, with the button that sent it (Yes or No).
        self.assertEqual(js.count("new FormData(f, e.submitter || null)"), 1, "one reading of a form, for get and post")
        # The dropdown saves on change; a blank No reason is stopped in the page by the function's
        # five characters, with the laptop's sentence.
        self.assertIn('r.addEventListener("change", onChange);', js)
        self.assertIn('r.addEventListener("keydown", onKeydown);', js)
        # A Yes from the keyboard waits for Save or Enter (Chrome and Edge fire change per arrow key);
        # only a Yes picked with the mouse or touch is sent at once. Unknown counts as the keyboard.
        self.assertIn('r.addEventListener("pointerdown", onPoint);', js)
        self.assertIn('r.addEventListener("mousedown", onPoint);', js)
        self.assertIn('if (by === "pointer") { if (why) why.hidden = true; decide(box, "Yes", ""); return; }', js)
        # A save keeps its place when go is the form's own next on the page's path ("this page").
        self.assertIn("keyOf(own) === keyOf(t)", js)
        self.assertIn(r'const BLANK = " \u00a0\t\r\n";', js)
        self.assertIn('"Withholding payment needs a stated reason. This is the row that stops a broker being paid, '
                      'and a blank reason is the one decision nobody can review later."', js)
        # Controls are held by the DOM while a call is on its way (the sanitiser drops a disabled attribute).
        self.assertIn("c.disabled = true", js)
        # The footer says what is written, and no longer that nothing changes.
        self.assertIn("Decisions, uplifts, brokers, resolutions, finance checks, approvals, Not paid records, invoices and "
                      "their files, ad-hoc invoices and credits, billing records and no-pay list entries, send schedules and cancellations, "
                      "reopens, retries and email outcomes you save here are written to dyce-prod straight away.", js)
        self.assertNotIn("Nothing on these pages changes", js)
        self.assertIn("body.append(dvSanitise(", js)
        self.assertIn("signal: AbortSignal.timeout(30000)", js)
        self.assertIn('showSignIn("Your session has ended. Sign in again.")', js)
        self.assertIn("return { show, reset };", js)
        self.assertEqual(js.count("fetch("), 1, "one fetch, to CE_ENDPOINT")
        # A link that moves the page under another menu item updates the line above the content and
        # the last place through the hub's own helpers.
        self.assertIn("if (it) { keepWhere(tool, it); setCrumb(tool, it); }", js)
        # Nothing stored: dyce.hub.where (the hub's own) is all that is kept, and the page's HTML
        # goes in only through the sanitiser.
        for word in ("localStorage", "sessionStorage", "indexedDB", "putStored", "getStored", "document.cookie",
                     "innerHTML", "outerHTML", "insertAdjacentHTML", "document.write", "location.hash", "history."):
            self.assertNotIn(word, js)

    def test_dv_page_paths_unchanged(self):
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        self.assertIn(r'const pagePath = (v) => !/[\x00-\x1f\\]/.test(v) && /^\/(?!\/)/.test(v);', page)
        self.assertIn('const PATHS = { search: "/", reporting: "/reporting", queue: "/queue" };', page)
        # The sanitiser's lists: label and br added, checkbox and checked for the filter box. Piece 5 adds
        # textarea (name, rows and required only) and the input type datetime-local, and nothing else.
        self.assertIn('const HTML_TAGS = new Set(["a", "b", "br", "button", "div", "form", "h2", "h3", "i", "input", "label", '
                      '"option", "p", "section", "select", "span", "table", "tbody", "textarea", "thead", "td", "th", "tr"]);', page)
        self.assertIn('input: ["type", "name", "value", "placeholder", "required", "accept", "checked"],', page)
        self.assertIn('select: ["name"], option: ["value", "selected"], textarea: ["name", "rows", "required"],', page)
        self.assertIn('/^(hidden|text|search|file|checkbox|datetime-local)$/i', page)
        self.assertIn('if (name === "rows") return /^\\d{1,2}$/.test(v) ? v : null;', page)
        self.assertNotIn("date|", page[page.index("// BEGIN DV SANITISER"):page.index("// END DV SANITISER")])

    def test_commission_preview_pages_in_the_stub(self):
        # The stub holds the four pages and their details, rendered by the function's own code.
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        start = stub.index("  // BEGIN COMMISSION ENGINE PAGES")
        block = stub[start:stub.index("  // END COMMISSION ENGINE PAGES")]
        self.assertNotIn("</", block)
        self.assertNotIn("<!", block)
        paths = set(re.findall(r'"path":"(/[a-z-]+)"', block))
        self.assertTrue({"/runs", "/lines", "/exceptions", "/decisions", "/run", "/line", "/decision",
                         "/decide", "/set-broker", "/choose-broker", "/resolve",
                         "/availability", "/availability-month", "/build-job", "/load-job",
                         "/finance", "/finance-check", "/finalise"} <= paths, paths)
        # Not paid (its own piece): the tick (sort 56), the switch, and Nia Example, who holds View and Not paid.
        self.assertIn('{ code: "commission.not_paid", tool: "Commission Engine", label: "Not paid" }', stub)
        self.assertLess(stub.index('{ code: "commission.finance_file", tool: "Commission Engine"'),
                        stub.index('{ code: "commission.not_paid", tool: "Commission Engine"'))
        self.assertIn('cenotpaid: "nia.example@dyce-energy.co.uk"', stub)
        self.assertIn('display_name: "Nia Example"', stub)
        self.assertIn('grants: ["commission.view", "commission.not_paid"]', stub)
        self.assertIn('"/not-paid": [CE_VIEW, CE_NOT_PAID], "/not-paid-record": [CE_NOT_PAID]', stub)
        self.assertIn('not_paid: CE_NOT_PAID, not_paid_withdraw: CE_NOT_PAID', stub)
        self.assertIn("not_paid: true", stub)
        # Piece 5 (Invoices and sending): the tick after Not paid, the switch, the four pages and seven actions
        # gated by it, and Ivy Example (an example.test address), who holds View and Invoices. The file op answers
        # the three invoice kinds with invented bytes.
        self.assertIn('{ code: "commission.invoices", tool: "Commission Engine", label: "Invoices" }', stub)
        self.assertLess(stub.index('{ code: "commission.not_paid", tool: "Commission Engine"'),
                        stub.index('{ code: "commission.invoices", tool: "Commission Engine"'))
        self.assertIn('ceinvoice: "ivy.example@example.test"', stub)
        self.assertIn('display_name: "Ivy Example"', stub)
        self.assertIn('grants: ["commission.view", "commission.invoices"]', stub)
        self.assertIn('"/invoices": [CE_INVOICES], "/invoice-generate": [CE_INVOICES], "/send-schedule": [CE_INVOICES], '
                      '"/run-reopen": [CE_INVOICES]', stub)
        self.assertIn("generate: CE_INVOICES, invoice_files: CE_INVOICES, schedule: CE_INVOICES, send_cancel: CE_INVOICES,"
                      " reopen: CE_INVOICES, send_retry: CE_INVOICES, send_mark: CE_INVOICES", stub)
        self.assertIn("invoicing: true", stub)
        self.assertIn("  var CE_INVOICE_FILES = {", stub)
        for path in ("/invoices", "/invoice-generate", "/send-schedule", "/run-reopen"):
            self.assertIn('"path":"%s"' % path, block)
        self.assertIn("data-ce-continue", block)
        self.assertIn('{ code: "commission.view", tool: "Commission Engine", label: "View" }', stub)
        # Piece 2: the Decide tick, the act op's answers and the function's own sentences.
        self.assertIn('{ code: "commission.decide", tool: "Commission Engine", label: "Decide" }', stub)
        self.assertIn("  var CE_SAY = {", block)
        self.assertIn("function ceAct(", stub)
        self.assertIn('ceview: "cy.example@dyce-energy.co.uk"', stub)
        self.assertIn('cedecide: "dee.example@dyce-energy.co.uk"', stub)
        # Piece 3: the Build tick, a Build-only person, and the job pages drawn step by step.
        self.assertIn('{ code: "commission.build", tool: "Commission Engine", label: "Build" }', stub)
        self.assertIn('cebuild: "bea.example@dyce-energy.co.uk"', stub)
        self.assertIn('"step":', block)
        self.assertIn('var CE_ACTION_TICKS = {', stub)
        # Piece 4 (approving): the three ticks in the database's sort order (view 50, build 51,
        # decide 52, finance check 53, approve 54, finance file 55), the approving switch, the file op's
        # answers, and Fin Example, who holds View and the three.
        codes = ["commission.view", "commission.build", "commission.decide", "commission.finance_check",
                 "commission.approve", "commission.finance_file"]
        at = [stub.index('{ code: "%s", tool: "Commission Engine"' % c) for c in codes]
        self.assertEqual(at, sorted(at))
        self.assertIn('{ code: "commission.finance_check", tool: "Commission Engine", label: "Finance check" }', stub)
        self.assertIn('{ code: "commission.approve", tool: "Commission Engine", label: "Approve" }', stub)
        self.assertIn('{ code: "commission.finance_file", tool: "Commission Engine", label: "Finance file" }', stub)
        self.assertIn('ceapprove: "fin.example@dyce-energy.co.uk"', stub)
        self.assertIn('"/line": [CE_VIEW, CE_DECIDE]', stub)
        self.assertIn('"/finance": [CE_VIEW, CE_FINANCE_CHECK], "/finance-check": [CE_FINANCE_CHECK], "/finalise": [CE_VIEW, CE_APPROVE]', stub)
        self.assertIn('finance_check: CE_FINANCE_CHECK, check_billing: CE_APPROVE, finalise: CE_APPROVE', stub)
        self.assertIn("var ceSignedOff = { viewing: true, deciding: true, building: true, approving: !CE_NOTYET, not_paid: true, invoicing: true, adhoc: true, brokers: true, home: true };", stub)
        # Piece 8 (Home and Audit): no new tick. Home opens with any of the ten commission ticks (the function's ALL_TICKS),
        # By meter and Meter with View, all three in the home piece; the pages are drawn by the function's own views over
        # invented runs, gate counts, payable rows, chart rows and audit rows (meters such as 1000000000001).
        self.assertIn("  var CE_ALL = [CE_VIEW, CE_DECIDE, CE_BUILD, CE_FINANCE_CHECK, CE_APPROVE, CE_FINANCE_FILE, CE_NOT_PAID,"
                      " CE_INVOICES, CE_ADHOC, CE_BROKERS];", stub)
        self.assertIn('"/home": CE_ALL, "/audit": [CE_VIEW], "/audit-meter": [CE_VIEW]', stub)
        self.assertIn('var CE_HOME_PIECE = { "/home": true, "/audit": true, "/audit-meter": true };', stub)
        self.assertIn("(CE_HOME_PIECE[key] === true && me !== ADMIN && !ceSignedOff.home)", stub)
        for path in ("/home", "/audit", "/audit-meter"):
            self.assertIn('"path":"%s"' % path, block)
        self.assertIn('<svg class=\\"ce-chart\\"', block)
        self.assertIn('class=\\"ce-chart-bar\\"', block)
        self.assertIn('class=\\"ce-chart-legend\\"', block)
        self.assertIn('href=\\"/audit-meter?meter=1000000000001\\"', block)
        self.assertNotIn("<path", block)
        # Piece 6 (ad-hoc invoices and credits): the tick after Invoices (sort 58), the switch, the four pages and fourteen
        # actions gated by it, and Ada Example (an example.test address), who holds View and Ad-hoc. The file op answers
        # adhoc_pdf with invented bytes, named by the document and no run.
        self.assertIn('{ code: "commission.adhoc", tool: "Commission Engine", label: "Ad-hoc" }', stub)
        self.assertLess(stub.index('{ code: "commission.invoices", tool: "Commission Engine"'),
                        stub.index('{ code: "commission.adhoc", tool: "Commission Engine"'))
        self.assertLess(stub.index('{ code: "commission.adhoc", tool: "Commission Engine"'), stub.index('{ code: "dpf.view"'))
        self.assertIn('ceadhoc: "ada.example@example.test"', stub)
        self.assertIn('display_name: "Ada Example"', stub)
        self.assertIn('grants: ["commission.view", "commission.adhoc"]', stub)
        self.assertIn('"/adhoc": [CE_ADHOC], "/adhoc-invoice": [CE_ADHOC], "/adhoc-not-paid": [CE_ADHOC], "/adhoc-schedule": [CE_ADHOC]', stub)
        self.assertIn("adhoc_create: CE_ADHOC, adhoc_lines_add: CE_ADHOC, adhoc_meter_add: CE_ADHOC, adhoc_line_set: CE_ADHOC,"
                      " adhoc_line_remove: CE_ADHOC, adhoc_suggest: CE_ADHOC, adhoc_delete: CE_ADHOC, adhoc_ready: CE_ADHOC,"
                      " adhoc_pdf: CE_ADHOC, adhoc_schedule: CE_ADHOC, adhoc_send_cancel: CE_ADHOC, adhoc_send_retry: CE_ADHOC,"
                      " adhoc_send_mark: CE_ADHOC, adhoc_withdraw: CE_ADHOC", stub)
        self.assertIn("  var CE_ADHOC_FILES = {", stub)
        for path in ("/adhoc", "/adhoc-invoice", "/adhoc-not-paid", "/adhoc-schedule"):
            self.assertIn('"path":"%s"' % path, block)
        self.assertIn('action=\\"/adhoc-suggest\\" data-ce-continue', block)
        self.assertIn('data-ce-file=\\"adhoc_pdf\\" data-adhoc=\\"7002\\"', block)
        # Piece 7 (Brokers): the tick after Ad-hoc (sort 59), the switch, the eight pages and five actions gated by it, and Bri
        # Example (an example.test address), who holds View and Brokers. The pages are drawn by the function's own views over
        # invented values, for a person who can write and for one who can only read; a refused form answers with its page.
        self.assertIn('{ code: "commission.brokers", tool: "Commission Engine", label: "Brokers" }', stub)
        self.assertLess(stub.index('{ code: "commission.adhoc", tool: "Commission Engine"'),
                        stub.index('{ code: "commission.brokers", tool: "Commission Engine"'))
        self.assertLess(stub.index('{ code: "commission.brokers", tool: "Commission Engine"'), stub.index('{ code: "dpf.view"'))
        self.assertIn('cebrokers: "bri.example@example.test"', stub)
        self.assertIn('display_name: "Bri Example"', stub)
        self.assertIn('grants: ["commission.view", "commission.brokers"]', stub)
        self.assertIn('"/billing": [CE_VIEW, CE_BROKERS], "/billing-record": [CE_VIEW, CE_BROKERS], "/billing-missing": [CE_VIEW, CE_BROKERS],'
                      ' "/billing-add": [CE_VIEW, CE_BROKERS], "/billing-changes": [CE_VIEW, CE_BROKERS], "/contracts": [CE_VIEW, CE_BROKERS],'
                      ' "/no-pay": [CE_VIEW, CE_BROKERS], "/no-pay-entry": [CE_VIEW, CE_BROKERS]', stub)
        self.assertIn("billing_edit: CE_BROKERS, billing_create: CE_BROKERS, no_pay_add: CE_BROKERS, no_pay_change: CE_BROKERS,"
                      " no_pay_remove: CE_BROKERS", stub)
        for path in ("/billing", "/billing-record", "/billing-missing", "/billing-add", "/billing-changes", "/contracts",
                     "/no-pay", "/no-pay-entry"):
            self.assertIn('"path":"%s"' % path, block)
        self.assertIn('<form method=\\"post\\" action=\\"/billing-edit\\">', block)
        self.assertIn('<form method=\\"post\\" action=\\"/no-pay-add\\">', block)
        self.assertIn('"view+brokers"', block)
        # A refused broker form is answered with 200, refused: true and the form drawn again (the stub's pin for the client).
        self.assertIn("refused: true, page:", stub)
        self.assertIn("    brokerRefusedPage: ", block)
        self.assertIn("    brokerNotANumber: ", block)
        # No type="month" or "date" or "number" is drawn: the sanitiser allows none.
        self.assertNotRegex(block, r'type=\\"(month|date|number)\\"')
        # Apr26 is sent with invoices that match its Finance file (currentInvoices is the invented invoices'), so its
        # Finance file is a file, not the disagreement refusal; Mar26's is refused only for its usage month, as before.
        files = {}
        for key in ("finance|Apr26", "finance|Mar26", "finance|May26"):
            m = re.search(r'^\s*"%s": (\{.*\}),?$' % re.escape(key), stub, re.M)
            self.assertIsNotNone(m, key)
            files[key] = json.loads(m.group(1))
        self.assertEqual(files["finance|Apr26"]["status"], 200, files["finance|Apr26"].get("error"))
        self.assertRegex(files["finance|Apr26"]["file"]["name"], r"^Commission_To_Pay_Finance_Apr26_approved_\d{8}\.csv$")
        self.assertEqual(files["finance|May26"]["status"], 200)
        self.assertEqual(files["finance|Mar26"]["status"], 409)
        self.assertIn("usage month", files["finance|Mar26"]["error"])
        self.assertNotIn("differ from their stored invoices", stub)
        self.assertIn('var CE_NOT_YET = "This part of the Commission Engine is for Phil Brook only until he signs it off.";', stub)
        self.assertIn("  var CE_FILES = {", block)

    def test_commission_preview_in_a_browser(self):
        # The preview hub, signed in through the stub, driven by tools/ce-preview-check.js in a
        # headless Chromium: the tab and its side menu, the four pages, links and the filter form
        # (repeated parameters kept), the broker search, a refusal, storage and sign-out.
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if browser is None:
            self.skipTest("no Chromium browser found (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        preview = (tmp / "preview" / "hub.html").read_text(encoding="utf-8")
        signed_in = ("<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
                     " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'commission', item: 'runs'}));</script>")
        check = (ROOT / "tools" / "ce-preview-check.js").read_text(encoding="utf-8").replace("</", "<\\/")
        i = preview.index("<script")
        page = preview[:i] + signed_in + preview[i:]
        j = page.rindex("</body>")
        page = page[:j] + "<script>" + check + "</script>" + page[j:]
        (tmp / "check.html").write_text(page, encoding="utf-8")
        # ?as=ceview: View only, so no decide control is drawn and nothing is sent. ?as=cedecide:
        # Decide only, so the menu is Lines and Exceptions, and Lines opens with its controls.
        # ?as=cebuild: Build only, so the menu is Availability, with its Build and Load buttons.
        # ?as=ceapprove: View with Finance check, Approve and Finance file, approving signed off;
        # with notyet=1 approving is not signed off, so each approving page, act and download refuses.
        for query in ("as=admin", "as=viewer", "as=ceview", "as=cedecide", "as=cebuild", "as=ceapprove",
                      "as=ceapprove&notyet=1", "as=cenotpaid", "as=ceinvoice", "as=ceadhoc", "as=cebrokers"):
            with self.subTest(query=query):
                r = subprocess.run(
                    [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                     "--user-data-dir=" + str(tmp / ("profile-" + re.sub(r"\W", "-", query))),
                     "--virtual-time-budget=180000", "--dump-dom", (tmp / "check.html").as_uri() + "?" + query],
                    capture_output=True, text=True, encoding="utf-8", timeout=240)
                found = re.findall(r'<pre id="result">(.*?)</pre>', r.stdout, re.S)
                self.assertTrue(found and found[-1], "the check wrote no result: %s" % r.stderr[-500:])
                result = json.loads(html.unescape(found[-1]))
                if os.environ.get("CE_CHECK_REPORT"):
                    print(json.dumps(result, indent=1, ensure_ascii=False))
                self.assertTrue(result["results"], "no checks ran")
                failed = [c for c in result["results"] if not c["ok"]]
                self.assertEqual(failed, [], json.dumps(failed, indent=1, ensure_ascii=False))

    def test_dpf_tab_and_its_parts(self):
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        # The tab sits after the Commission Engine and before DNA Admin, for the View tick.
        i_ce, i_dpf, i_admin = (page.index('{ id: "%s"' % t) for t in ("commission", "dpf", "dna_admin"))
        self.assertLess(i_ce, i_dpf)
        self.assertLess(i_dpf, i_admin)
        self.assertIn('const DPF_VIEW = "dpf.view", DPF_ENTER = "dpf.enter";', page)
        self.assertIn('{ id: "dpf", label: "DPF figures", allowed: (t) => t.includes(DPF_VIEW),', page)
        self.assertIn('items: [{ id: "months", label: "Months", need: DPF_VIEW }, { id: "history", label: "History", need: DPF_VIEW }],', page)
        # The module uses SheetJS and the hub's helpers, so it is inlined after both; its styles are in the style element.
        self.assertLess(page.index("const PR_XLSX = {{XLSX_LIB}};"), page.index("const DPF_IMPORT = {{DPF_IMPORT}};"))
        self.assertLess(page.index("{{COMMISSION_JS}}"), page.index("{{DPF_JS}}"))
        self.assertLess(page.index("{{DPF_JS}}"), page.index("  // ---------- Dashboard Pool"))
        self.assertLess(page.index("{{DPF_CSS}}"), page.index("</style>"))
        self.assertIn("CE.reset(); DPF.reset();", page)
        built = (ROOT / "hub.html").read_text(encoding="utf-8")
        self.assertIn("function readTemplate(", built)
        self.assertIn("function rowsForYear(", built)
        self.assertNotIn("readPlanWorkbook", built)
        self.assertNotRegex(built, r"(?m)^export\b")

    def test_dpf_module_calls_only_the_dpf_actions_and_keeps_nothing(self):
        js = (ROOT / "parts" / "dpf.js").read_text(encoding="utf-8")
        self.assertEqual(sorted(set(re.findall(r'api\("(dpf_[a-z_]+)"', js))),
                         ["dpf_history", "dpf_items", "dpf_save", "dpf_state"])
        self.assertNotIn("fetch(", js)
        for word in ("localStorage", "sessionStorage", "indexedDB", "putStored", "getStored", "innerHTML", "outerHTML", "insertAdjacentHTML"):
            self.assertNotIn(word, js)
        # Every source the page sends is one the design allows.
        self.assertEqual(sorted(set(re.findall(r'source: "([a-z_]+)"', js))), ["form", "template"])
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        for action in ("dpf_items", "dpf_state", "dpf_save", "dpf_upload", "dpf_sign_off", "dpf_unsign", "dpf_history"):
            self.assertIn('"%s"' % action, stub, action)
        for persona in ('dpfview: "vera.example@dyce-energy.co.uk"', 'dpfenter: "eli.example@dyce-energy.co.uk"', 'dpfsign: "carl.example@dyce-energy.co.uk"'):
            self.assertIn(persona, stub)

    def test_dpf_preview_in_a_browser(self):
        # The preview hub, signed in through the stub and starting in DPF figures > Months, driven by
        # tools/dpf-preview-check.js in a headless Chromium: typing into the grid and saving, each
        # month's status with no sign-off, the template downloaded and read back into the grid,
        # History, and what View only, View and Enter, and no tick show.
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if browser is None:
            self.skipTest("no Chromium browser found (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        preview = (tmp / "preview" / "hub.html").read_text(encoding="utf-8")
        signed_in = ("<script>localStorage.clear(); localStorage.setItem('dyce.hub.token', 'stubcheck');"
                     " localStorage.setItem('dyce.hub.where', JSON.stringify({tool: 'dpf', item: 'months'}));</script>")
        check = (ROOT / "tools" / "dpf-preview-check.js").read_text(encoding="utf-8").replace("</", "<\\/")
        i = preview.index("<script")
        page = preview[:i] + signed_in + preview[i:]
        j = page.rindex("</body>")
        page = page[:j] + "<script>" + check + "</script>" + page[j:]
        (tmp / "check.html").write_text(page, encoding="utf-8")
        for query in ("as=dpfsign", "as=dpfenter", "as=dpfview", "as=viewer", "as=admin"):
            with self.subTest(query=query):
                r = subprocess.run(
                    [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                     "--user-data-dir=" + str(tmp / ("profile-" + re.sub(r"\W", "-", query))),
                     "--virtual-time-budget=60000", "--dump-dom", (tmp / "check.html").as_uri() + "?" + query],
                    capture_output=True, text=True, encoding="utf-8", timeout=180)
                found = re.findall(r'<pre id="result">(.*?)</pre>', r.stdout, re.S)
                self.assertTrue(found and found[-1], "the check wrote no result: %s" % r.stderr[-500:])
                result = json.loads(html.unescape(found[-1]))
                if os.environ.get("DPF_CHECK_REPORT"):
                    print(json.dumps(result, indent=1, ensure_ascii=False))
                self.assertTrue(result["results"], "no checks ran")
                failed = [c for c in result["results"] if not c["ok"]]
                self.assertEqual(failed, [], json.dumps(failed, indent=1, ensure_ascii=False))

    def test_renewals_check_preview_in_a_browser(self):
        # Broker Emails > Renewals > Exceptions and Brokers in the preview hub, driven by
        # tools/renewals-check-preview-check.js, which builds its own check page from the preview
        # and runs it in a headless Chromium for each person (it answers the four actions itself).
        node = shutil.which("node")
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if node is None or browser is None:
            self.skipTest("needs node and a Chromium browser (set DV_BROWSER to one)")
        for path in (ROOT / "parts" / "renewals-check.js", ROOT / "parts" / "renewals-check.css",
                     ROOT / "tools" / "renewals-check-preview-check.js"):
            self.assertEqual(path.read_text(encoding="utf-8").count(chr(0x2014)), 0, path.name)
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        r = subprocess.run([node, str(ROOT / "tools" / "renewals-check-preview-check.js"), str(tmp / "preview" / "hub.html")],
                           capture_output=True, text=True, encoding="utf-8", timeout=600, env={**os.environ, "DV_BROWSER": browser})
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr[-1000:])

    def test_billing_readiness_tab_and_its_parts(self):
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        # The tab sits after DPF figures and before DNA Admin, for the View tick, whose code the
        # database keeps as jellyfish_meters.view.
        i_dpf, i_jf, i_admin = (page.index('{ id: "%s"' % t) for t in ("dpf", "billing_readiness", "dna_admin"))
        self.assertLess(i_dpf, i_jf)
        self.assertLess(i_jf, i_admin)
        self.assertIn('const JF_VIEW = "jellyfish_meters.view";', page)
        self.assertIn('{ id: "billing_readiness", label: "Billing Readiness", allowed: (t) => t.includes(JF_VIEW),', page)
        self.assertIn('items: [{ id: "received", label: "Flows received", need: JF_VIEW }, { id: "explained", label: "Flows explained", need: JF_VIEW }],', page)
        self.assertIn("render: renderJf },", page)
        self.assertIn("  function renderJf(item, g) { JF.show(item, g); }\n{{JF_METERS_JS}}", page)
        self.assertLess(page.index("{{DPF_JS}}"), page.index("{{JF_METERS_JS}}"))
        self.assertLess(page.index("{{JF_METERS_JS}}"), page.index("  // ---------- Dashboard Pool"))
        for css in ("{{JF_METERS_CSS}}", "{{JF_GUIDE_CSS}}"):
            self.assertLess(page.index(css), page.index("</style>"))
        self.assertIn("CE.reset(); DPF.reset(); JF.reset();", page)
        build = BUILD.read_text(encoding="utf-8")
        for name, path in (("JF_METERS_JS", "parts/jf-meters.js"), ("JF_METERS_CSS", "parts/jf-meters.css"), ("JF_GUIDE_CSS", "parts/jf-guide.css")):
            self.assertIn('"%s": "%s",' % (name, path), build)
        built = (ROOT / "hub.html").read_text(encoding="utf-8")
        self.assertIn("  const JF = (() => {", built)
        self.assertIn("#jf .jg details.card{", built)
        # Every guide rule is scoped to the tool, so none reaches the rest of the hub.
        guide_css = (ROOT / "parts" / "jf-guide.css").read_text(encoding="utf-8")
        for rule in re.findall(r"(?m)^([^/@{}\s][^{]*)\{", guide_css):
            for sel in rule.split(","):
                self.assertTrue(sel.strip().startswith("#jf .jg") or re.fullmatch(r"(from|to)", sel.strip()), sel)

    def test_billing_readiness_calls_only_its_actions_and_keeps_nothing(self):
        js = (ROOT / "parts" / "jf-meters.js").read_text(encoding="utf-8")
        self.assertEqual(sorted(set(re.findall(r'api\("([a-z_]+)"', js))), ["jf_guide", "jf_meters"])
        self.assertNotIn("fetch(", js)
        for word in ("localStorage", "sessionStorage", "indexedDB", "putStored", "getStored", "innerHTML", "outerHTML",
                     "insertAdjacentHTML", "document.write", "eval(", "new Function"):
            self.assertNotIn(word, js)
        # The explainer is parsed once into an inert document and copied through the allowlist.
        self.assertEqual(js.count("new DOMParser()"), 1)
        self.assertIn("const G_ID = /^g-[A-Za-z0-9_-]+$/;", js)
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        for action in ('"jf_meters"', '"jf_guide"', 'if (/^jf_/.test(action))'):
            self.assertIn(action, stub)
        self.assertIn('{ code: "jellyfish_meters.view", tool: "Billing Readiness", label: "View" },', stub)
        self.assertIn('jfview: "jem.example@dyce-energy.co.uk"', stub)
        self.assertIn('var JF_NO_ACCESS = "You do not have access to this. Ask Phil Brook to add it in DNA Admin.";', stub)

    def test_no_meter_rows_or_explainer_in_the_repo(self):
        # The meter rows (Red: businesses and MPANs) and the explainer (Amber) are read after sign-in.
        # The repository is public, so neither is in any file: the stub's rows are made in code from
        # invented parts, and its explainer is a short placeholder.
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        block = stub[stub.index("  // BEGIN JF DEMO"):stub.index("  // END JF DEMO")]
        self.assertNotRegex(block, r"(?<![\w.])\d{10,13}(?![\w.])")
        self.assertIn('r.business_name = "Demo Site " + i;', block)
        self.assertIn('r.mpxn = gas ? "99" + jfPad(i, 8) : "99" + jfPad(0, 9) + jfPad(i, 2);', block)
        self.assertLess(len(block), 9000)
        card = '<details class="' + 'card"'
        self.assertEqual(block.count(card), 2)
        for path in (*JF_FILES, ROOT / "hub.src.html", ROOT / "hub.html"):
            text = path.read_text(encoding="utf-8")
            self.assertNotRegex(text, r"(?<![\w.])99\d{11}(?![\w.])", path.name)
            # The browser check names the stub's Demo Sites to test them; the page files name none.
            if path.name != "jf-preview-check.js":
                self.assertNotIn("Demo Site", text, path.name)
        # No file anywhere holds a card of the real explainer (its cards are ids g-D0001 and on) or
        # more cards than the stub's placeholder.
        skip = {".git", "preview", "demo", "vendor", "node_modules", "__pycache__"}
        for path in ROOT.rglob("*"):
            if not path.is_file() or skip.intersection(path.relative_to(ROOT).parts) or path.suffix not in {".html", ".js", ".mjs", ".css", ".py", ".md", ".json", ".txt"}:
                continue
            text = path.read_text(encoding="utf-8", errors="replace")
            self.assertNotRegex(text, r'id="g-D\d{4}"', path.name)
            if path.name != "preview-stub.js":
                self.assertNotIn(card, text, path.name)

    def test_billing_readiness_preview_in_a_browser(self):
        # Billing Readiness in the preview hub, driven by tools/jf-preview-check.js, which builds its own
        # check page from the preview and runs it in a headless Chromium for each run it lists.
        node = shutil.which("node")
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if node is None or browser is None:
            self.skipTest("needs node and a Chromium browser (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        r = subprocess.run([node, str(ROOT / "tools" / "jf-preview-check.js"), str(tmp / "preview" / "hub.html")],
                           capture_output=True, text=True, encoding="utf-8", timeout=600, env={**os.environ, "DV_BROWSER": browser})
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr[-1000:])
        self.assertIn("passed", r.stdout)

    def test_meter_reads_tab_and_its_parts(self):
        page = (ROOT / "hub.src.html").read_text(encoding="utf-8")
        # The tab sits after Billing Readiness and before DNA Admin, for the Send tick.
        i_jf, i_mr, i_admin = (page.index('{ id: "%s"' % t) for t in ("billing_readiness", "meter_reads", "dna_admin"))
        self.assertLess(i_jf, i_mr)
        self.assertLess(i_mr, i_admin)
        self.assertIn('const MR_SEND = "meter_reads.send";', page)
        self.assertIn('{ id: "meter_reads", label: "Meter Reads", allowed: (t) => t.includes(MR_SEND),\n'
                      '      items: [{ id: "new", label: "New send", need: MR_SEND }, { id: "recent", label: "Recent sends", need: MR_SEND }],\n'
                      '      render: renderMr },', page)
        self.assertIn("  function renderMr(item, g) { MR.show(item, g); }\n{{MR_JS}}", page)
        self.assertLess(page.index("{{JF_METERS_JS}}"), page.index("{{MR_JS}}"))
        self.assertLess(page.index("{{MR_JS}}"), page.index("  // ---------- Dashboard Pool"))
        self.assertLess(page.index("{{MR_CSS}}"), page.index("</style>"))
        # The sheet reading is loaded with the Dashboard Pool's helpers, before the hub's script.
        self.assertIn("{{POOL_SCREEN_JS}}\n{{MR_LIB_JS}}\n</script>", page)
        self.assertIn("JF.reset(); MR.reset();", page)
        # One copy of the logo serves Broker Emails and Meter Reads.
        self.assertEqual(page.count('LOGO_PREVIEW = "{{LOGO_ORIG}}"'), 1)
        build = BUILD.read_text(encoding="utf-8")
        for name, path in (("MR_LIB_JS", "parts/meter-reads-lib.js"), ("MR_JS", "parts/meter-reads.js"), ("MR_CSS", "parts/meter-reads.css")):
            self.assertIn('"%s": "%s",' % (name, path), build)
        built = (ROOT / "hub.html").read_text(encoding="utf-8")
        self.assertIn("  const MR = (() => {", built)
        self.assertIn("root.MeterReadsLib = api;", built)
        # Every rule is scoped to the tool, so none reaches the rest of the hub.
        css = (ROOT / "parts" / "meter-reads.css").read_text(encoding="utf-8")
        for rule in re.findall(r"(?m)^([^/@{}\s][^{]*)\{", css):
            for sel in rule.split(","):
                self.assertTrue(sel.strip().startswith("#mr "), sel)

    def test_meter_reads_calls_only_its_actions_and_keeps_nothing(self):
        js = (ROOT / "parts" / "meter-reads.js").read_text(encoding="utf-8")
        self.assertEqual(sorted(set(re.findall(r'api\("([a-z_]+)"', js))), ["mr_batch", "mr_check", "mr_recent", "mr_send", "mr_view"])
        self.assertNotIn("fetch(", js)
        for word in ("localStorage", "sessionStorage", "indexedDB", "putStored", "getStored", "innerHTML", "outerHTML",
                     "insertAdjacentHTML", "document.write", "eval(", "new Function"):
            self.assertNotIn(word, js)
        # Emails are shown only in a frame with every sandbox restriction, and one reference goes with each file.
        self.assertEqual(js.count('el("iframe", { class: "rw-frame", sandbox: "", title })'), 1)
        self.assertEqual(js.count(".srcdoc ="), 1)
        self.assertEqual(js.count("crypto.randomUUID()"), 1)
        lib = (ROOT / "parts" / "meter-reads-lib.js").read_text(encoding="utf-8")
        for word in ("document.", "fetch("):
            self.assertNotIn(word, lib)
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        for action in ('"mr_check"', '"mr_send"', '"mr_recent"', '"mr_batch"', '"mr_view"', 'if (/^mr_/.test(action))'):
            self.assertIn(action, stub)
        self.assertIn('{ code: "meter_reads.send", tool: "Meter Reads", label: "Send" },', stub)
        self.assertIn('mrsend: "mia.example@dyce-energy.co.uk",', stub)

    def test_no_customer_in_the_meter_reads_stub(self):
        # The stub's customers are invented: example.com addresses, MPXNs starting 99, Demo addresses.
        stub = (ROOT / "tools" / "preview-stub.js").read_text(encoding="utf-8")
        block = stub[stub.index("  // BEGIN MR DEMO"):stub.index("  // END MR DEMO")]
        for addr in re.findall(r"[\w.+-]+@[\w.-]+", block):
            self.assertTrue(addr.endswith("@example.com") or addr == "redirect.example@dyce-energy.co.uk", addr)
        for number in re.findall(r"(?<![\w.])\d{10,13}(?![\w.])", block):
            self.assertTrue(number.startswith("99"), number)
        for street in re.findall(r"\d+ [A-Z][a-z]+ Street", block):
            self.assertIn("Demo", street)

    def test_meter_reads_preview_in_a_browser(self):
        # Meter Reads in the preview hub, driven by tools/meter-reads-preview-check.js, which builds its own
        # check page from the preview and runs it in a headless Chromium for each run it lists.
        node = shutil.which("node")
        browser = next((b for b in BROWSERS if b and Path(b).is_file()), None)
        if node is None or browser is None:
            self.skipTest("needs node and a Chromium browser (set DV_BROWSER to one)")
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        shutil.copytree(ROOT / "vendor", tmp / "vendor")
        shutil.copytree(ROOT / "pricing", tmp / "pricing")
        shutil.copytree(ROOT / "dpf", tmp / "dpf")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        r = run_build(tmp, "--preview")
        self.assertEqual(r.returncode, 0, r.stderr)
        r = subprocess.run([node, str(ROOT / "tools" / "meter-reads-preview-check.js"), str(tmp / "preview" / "hub.html")],
                           capture_output=True, text=True, encoding="utf-8", timeout=600, env={**os.environ, "DV_BROWSER": browser})
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr[-1000:])
        self.assertIn("passed", r.stdout)

    def test_send_html_only_forwards_to_the_hub(self):
        page = (ROOT / "send.html").read_text(encoding="utf-8")
        self.assertIn('<meta http-equiv="refresh" content="0; url=hub.html">', page)
        self.assertIn('<a href="hub.html">The broker emails page is now part of the DNA Hub</a>', page)
        self.assertNotIn("<script", page)
        self.assertNotIn("connect-src", page)


if __name__ == "__main__":
    unittest.main()


class DemoPageTests(unittest.TestCase):
    def test_the_built_demo_labels_every_screen_and_never_reaches_a_real_endpoint(self):
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        shutil.copytree(ASSETS, tmp / "assets")
        shutil.copytree(ROOT / "parts", tmp / "parts")
        (tmp / "tools").mkdir()
        shutil.copy(ROOT / "tools" / "preview-stub.js", tmp / "tools" / "preview-stub.js")
        shutil.copy(ROOT / "hub.src.html", tmp / "hub.src.html")
        copy_pricing_code(tmp)
        r = run_build(tmp, "--demo")
        self.assertEqual(r.returncode, 0, r.stderr)
        out = (tmp / "demo" / "pricing-demo.html").read_text(encoding="utf-8")
        self.assertIn("Demo: invented prices", out)
        self.assertIn("Reset demo", out)
        self.assertNotIn(chr(0x2014), out)
        # No request to any host: the policy allows none, there is no web font link, and the stub
        # replaces fetch so that in demo mode no address falls through to the page's own fetch.
        self.assertNotIn("connect-src", out)
        self.assertNotIn("fonts.googleapis", out)
        self.assertIn("var realFetch = !DEMO && window.fetch", out)
        self.assertIn("PR_ENDPOINT ? prCall(body)", out)
        # The regular preview and the published page have no demo.
        self.assertNotIn("__DEMO__ = true", (ROOT / "hub.src.html").read_text(encoding="utf-8"))
