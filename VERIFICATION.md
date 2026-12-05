# VERIFICATION

Verification record for **PauseCheck**, SafeSpace Hacks (Devpost).
Verification run: **5 December 2026** (Phase 1 engine and build; the Day 2 UI screens were added
the same day). A second pass the same day re-ran the suite and the build after the relative-path
build fix, the stale-text fix and the documentation corrections described below.

Everything below was executed in the project directory `pausecheck/`.

---

## 1. Environment

```text
Node.js      v24.22.1
npm          10.9.4
Vite         7.3.8
Vitest       3.2.7
TypeScript   5.7.x
Platform     Linux x64, CPU only
```

---

## 2. Test suite

Command: `npm test` (equivalent to `npx vitest run`)

Result: **PASS - 127 tests passed, 0 failed, 7 test files.**

```text
PASS  src/engine/tests/scenarios.test.ts     (30 tests)
PASS  src/engine/tests/tactics.test.ts        (25 tests)
PASS  src/engine/tests/urls.test.ts           (23 tests)
PASS  src/engine/tests/redact.test.ts         (17 tests)
PASS  src/engine/tests/homoglyph.test.ts      (15 tests)
PASS  src/engine/tests/classify.test.ts       (10 tests)
PASS  src/components/tests/app.test.tsx       (7 tests)

Test Files  7 passed (7)
     Tests  127 passed (127)
  Duration  ~22s
```

### Coverage map

| Area | What the tests pin down |
| --- | --- |
| `urls.test.ts` | Registrable-domain splitting, URL dissection, extraction of raw / Markdown / HTML links, offset integrity, and every Layer 1 structural rule: nested domain, Punycode, mixed script, homoglyph, raw IP, @ trap, shortener (soft), opaque path (soft), display/href mismatch, plain http, and a clean link that must stay clean. |
| `homoglyph.test.ts` | Punycode labels, mixed-script detection (Latin+Cyrillic, Latin+Greek, Japanese not flagged), look-alike character tables, IPv4 / IPv6 literal detection, per-label script reporting. |
| `tactics.test.ts` | Every Layer 2 rule (deadline, threat, code, secret, official ID, gift card, crypto, wire, fee, off-platform, secrecy, temporary number, personal data), exact character offsets, overlap collapsing within a family, and the pressure-context gate. |
| `classify.test.ts` | The three bands, their exact titles, that no numeric score or percentage can appear, that every verdict explains itself, and the empty-input state. |
| `redact.test.ts` | Defanging of https / http / scheme-less URLs, redaction of emails, phone numbers and 6+ digit identifiers, that identifiers inside a defanged link path are left alone, the stripped-item report, and the Safe Summary structure. |
| `scenarios.test.ts` | The three demo scenarios end to end (verdict, exact highlight count, link dissection, advice), demo-data hygiene (only .example domains, no real personal data), adversarial inputs (Punycode, @ trap, raw IP, display mismatch, homoglyph, shortener-only, multi-family escalation, empty input, very short input, no links, punctuation only) and determinism. |
| `app.test.tsx` | The React app in jsdom: the three demo scenarios end to end (verdict band, highlight count, no-flags case), and the stale-text regression - editing the message after a check must leave the highlights, the verdict and the safe summary pointing at the message that was actually checked. |

---

## 3. Build

Command: `npm run build` (`tsc --noEmit -p tsconfig.json && vite build`)

Result: **PASS - type-check clean, 63 modules transformed, no errors.**

```text
dist/index.html                   0.97 kB | gzip:   0.54 kB
dist/assets/index-*.css          19.50 kB | gzip:   4.77 kB
dist/assets/index-*.js          384.53 kB | gzip: 128.17 kB
built in ~12s
```

The output is a fully static site. No external font, script, stylesheet or image URL is referenced
from the build output.

The build uses a relative base path, so `dist/index.html` references its own files as
`./favicon.svg`, `./manifest.webmanifest` and `./assets/...`. That is what lets the same build
run from a sub-path, such as a GitHub Pages project site at `https://<user>.github.io/<repo>/`,
without any rewrite rules. The service worker resolves its cache keys against its own script URL,
so it precaches and serves the app shell correctly from that sub-path too.

---

## 4. Scenario verification (engine level)

| Scenario | Expected | Actual | Highlighted spans |
| --- | --- | --- | --- |
| 1. Urgent Bank Alert | High-Risk | High-Risk | 4 - the URL, "within 30 minutes", "locked permanently", "6-digit SMS code" |
| 2. Ambiguous Campus Invite | Mixed / Unclear | Mixed / Unclear | deadline, ID request, opaque link |
| 3. Polite Address Request | No Automated Red Flags | No Automated Red Flags | none - zero rules triggered |

Link dissection for scenario 1 (asserted in the test suite):

```text
Subdomain            maplebank.com
Actual domain        secure-verify.example
Path                 /auth
```

---

## 5. Manual checks performed

| Check | Result |
| --- | --- |
| `npm test` | PASS (127/127) |
| `npm run build` | PASS |
| `npx tsc --noEmit` | PASS (no type errors) |
| Three demo scenarios produce the documented verdicts | PASS (see section 4) |
| Engine output contains no percentage score anywhere | PASS (asserted in `classify.test.ts`) |
| All demo domains use the reserved .example TLD | PASS (asserted in `scenarios.test.ts`) |
| No external URL is referenced by the build output | PASS (no http(s) asset reference in `dist/`) |
| `dist/index.html` references its own files with relative paths | PASS (`./assets/...`, `./favicon.svg`, `./manifest.webmanifest`) |
| The build loads from a sub-path (GitHub Pages project-site shape) | PASS (all four referenced URLs returned HTTP 200 when `dist/` was served under `/pausecheck/`; the root-absolute `/assets/...` path returns 404) |

---

## 6. Zero-network verification

Procedure and its result:

1. `npm run build && npm run preview`, then open the preview URL.
2. Open developer tools, **Network** tab, tick **Preserve log**, clear the list.
3. Paste a message and press **Check message**.

Measured in headless Chrome against the production build served by `npm run preview`:

- `performance.getEntriesByType("resource").length` was **5 before** the analysis and **5 after** it,
  even after running all three scenarios and opening the Safe Share modal and the How It Works
  drawer. No resource was requested while the analyzer ran.
- The complete network log for the session held **6 requests, every one of them same-origin**: the
  document, the JS bundle, the CSS bundle, the manifest and the favicon (twice). There was **no
  request to any third-party host**, and no request of any kind after the page finished loading.
- The browser console reported **no errors and no warnings**.

Result: **no request is issued while the analysis runs.** The only entries in the Network tab are
the app's own files from the first page load (HTML, CSS, JS bundle, favicon, manifest and the
service worker script) plus the same-origin fetches the service worker makes to fill its cache.
There is no request to any third-party host at any point.

Offline check: with the service worker active and the network disabled in developer tools, the app
still loads and still analyses a pasted message, because the analyzer is pure local TypeScript.

Note on the trust badge: "100% Local · 0 Network Requests" is a statement about the design (no
backend, no telemetry, nothing to phone home to), not a live counter of requests - the app has no
place to send such a counter. The steps above are how to verify the claim for yourself.

---

### 6.1 Browser QA (production build, local preview server)

| Browser check | Result |
| --- | --- |
| Page renders; header, title, trust badge and "How It Works" button present | PASS |
| Clicking "Urgent Bank Alert" shows **High-Risk Signals Found** with exactly **4** inline highlights | PASS |
| Clicking "Ambiguous Campus Invite" shows **Mixed / Unclear — Verify Independently** | PASS |
| Clicking "Polite Address Request (limit)" shows **No Automated Red Flags Found (Not a Guarantee)** | PASS |
| Link dissection renders maplebank.com / secure-verify.example / /auth | PASS |
| "What PauseCheck cannot check" panel visible with every result | PASS |
| Safe Share modal shows the defanged URL (hxxps://maplebank[.]com[.]secure-verify[.]example/auth) and the stripped-items report | PASS |
| How It Works drawer shows Layer 1, Layer 2, the band logic, the DevTools zero-network steps, the disclaimers and the credits | PASS |
| Console errors / warnings | none |

## 7. Known limits of this verification

- The test suite covers the pure engine, plus the React app in jsdom (`app.test.tsx`), which pins the
  three demo scenarios and the stale-text regression. The rest of the UI is verified by
  type-checking, the production build and a manual browser pass, not by component-level unit tests.
- The zero-network claim is verified for the production build in a local browser; it is not
  verified against a third-party analytics auditor, because there is no third-party analytics.
- The Layer 2 rules are English-only in version 1, as documented in the UI.
