# PauseCheck

**A 100% browser-local suspicious-message and link explainer.** Paste a message you do not trust,
see exactly which words triggered which rule, understand where every link really goes, and get a
short list of safe next steps. No account, no backend, no uploads, no fake confidence scores.

PauseCheck exists because of a specific privacy problem: the moment you paste a suspicious message
into a cloud AI tool, the message has left your device. Suspicious messages usually contain a real
name, a real bank, a real phone number or a real order ID. PauseCheck does the analysis **inside the
browser tab**, so nothing is sent anywhere - and you can prove it in the Network tab.

Built for the SafeSpace Hacks contest (SafeSpace Hacks, Devpost). Build window: **5-7 December 2026**.

---

## Quick start

```bash
npm install        # install dependencies (one time)
npm run dev        # start the local dev server
npm test           # run the Vitest suite (127 tests)
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
```

Requirements: Node.js 20 or newer (developed and verified on Node v24.22.1 / npm 10.9.4).

The production build is a fully static site. It can be hosted on any static host, and it works
offline after the first visit. It references its own files with relative paths, so it also runs
from a sub-path such as a GitHub Pages project site (`https://<user>.github.io/<repo>/`) without
any rewrite rules.

---

## How it works

1. **Paste** a message (an optional sender line helps) or click one of the three synthetic samples.
2. **Read the verdict.** One of three honest evidence bands, never a percentage.
3. **Look at the evidence.** Every triggering phrase is highlighted in place, with an icon and a
   text label as well as colour, and every link is dissected into
   **Subdomain | Actual registrable domain | Path**.
4. **Act.** Tailored safe next steps sit next to an always-visible "What PauseCheck cannot check"
   panel. Optionally copy a redacted, defanged summary to ask someone you trust.

### The three evidence bands

| Band | When it is used |
| --- | --- |
| **High-Risk Signals Found** | Any deceptive link structure (deceptive sub-domain, look-alike host, @ trap, raw IP, link-text mismatch, brand impersonation), any high-severity tactic (verification-code or credential request, irreversible payment, explicit account threat), or two or more different tactic families in one message. |
| **Mixed / Unclear - Verify Independently** | Only softer signals matched, or a link destination cannot be inspected locally, or the message is too short to judge. |
| **No Automated Red Flags Found (Not a Guarantee)** | No rule matched. Always paired with an explicit non-guarantee statement. |

The band is computed from the rules that fired, and the "Why it was flagged" cards always show the
exact quoted text behind each one.

### The rules

**Layer 1 - links and domains (structural)**

- Split every URL into **sub-domain**, **actual registrable domain** and **path**.
- Flag **deceptive sub-domains**: a security word (`login`, `verify`, `secure`, `account`, ...)
  outside the registrable domain, or a second complete domain nested in front of it.
- Flag **Punycode** (`xn--`), **mixed writing systems** and **Cyrillic/Greek look-alike characters**
  in host names.
- Flag **raw IP addresses**, the **@ trap** (`https://bank.example@evil.example`), and **link text
  that disagrees with the link target** (Markdown and HTML links are parsed too).
- Flag **known URL shorteners** as *unverifiable destination*, never as "scam".
- Flag **brand impersonation** against a small documented brand list: a brand named in the message
  or sub-domain but absent from the registrable domain.

*Note: the demos use the reserved `.example` domain, which is not on the public suffix list, so a
documented last-two-labels fallback is used to find the registrable domain of those synthetic
hosts.*

**Layer 2 - social engineering (tactics, with exact character offsets)**

- **Urgency and threats** - "within 30 minutes", "by 4pm today", "locked permanently",
  "legal action".
- **Credential harvesting** - 6-digit SMS codes, verification codes, passwords, PINs, recovery
  phrases, official ID numbers.
- **Irreversible payment** - gift cards, cryptocurrency, wire transfers, small redelivery or
  customs fees paid through a link.
- **Off-platform and secrecy pressure** - "text me on WhatsApp", "don't tell anyone", "temporary
  number".
- **Personal details** - requests for IDs, addresses or account numbers. These are reported only
  when the message also adds pressure (a deadline, a link or another tactic). A plain polite
  request on its own is deliberately **not** treated as a red flag - see demo 3.

### The three built-in demo scenarios

All three are synthetic. Every domain uses the reserved **.example** TLD (RFC 2606), so nothing in
the demo can reach a real site, a real brand or a real person.

| Sample | Expected verdict | Why |
| --- | --- | --- |
| **Urgent Bank Alert** | High-Risk Signals Found | Deceptive sub-domain (`maplebank.com` inside `secure-verify.example`), a 30-minute deadline, a permanent-lock threat and a 6-digit code request. |
| **Ambiguous Campus Invite** | Mixed / Unclear - Verify Independently | A short deadline, an opaque link that cannot be inspected locally, and an ID request. Could still be a genuine busy staff member. |
| **Polite Address Request (limit)** | No Automated Red Flags Found (Not a Guarantee) | A calm, linkless, polite request. This is the deliberate failure case: it shows what the tool cannot see. |

---

## Verifying zero network requests

PauseCheck makes **no network requests while it analyses a message**. There is no backend, no
database, no analytics, no telemetry, no CDN fonts and no third-party assets - everything is bundled
locally.

1. Open the developer tools and switch to the **Network** tab.
2. Tick **Preserve log** and clear the request list.
3. Paste a message (or click a sample) and choose **Check message**.
4. No new request appears while the analysis runs.

Stronger check: in the **Application** tab, open **Service Workers**, tick **Offline**, then check a
message again. It still works, because the analysis is pure local TypeScript and a small service
worker caches the app's own files.

Honest detail: the very first page load downloads this app's own files from the host it is served
from, and the service worker caches them for offline use. That is the only traffic PauseCheck ever
produces, and it never goes to a third party.

---

## Honest limits

These are stated in the UI as well as here.

- **No live reputation or network checks.** PauseCheck never resolves redirects, never fetches a
  page and never queries WHOIS or a blocklist - deliberately, so it never touches a malicious
  server and keeps the zero-network promise.
- **Compromised legitimate accounts and polite social engineering can pass with zero flags.** Demo 3
  demonstrates this on purpose.
- **Attachments, QR images, voice calls and deepfake video are out of scope in version 1.**
- **Text-tactic rules are English-only in version 1.** The structural URL, Punycode and script checks
  still run on any language.
- **Not guaranteed safe, not antivirus, not legal or financial advice, and not a replacement for
  emergency services.** PauseCheck is a pause-and-verify aid.

---

## Project structure

```text
pausecheck/
  src/engine/          deterministic analyzer (no DOM, no network, no AI calls)
    types.ts           shared vocabulary: bands, severities, signals, link issues
    homoglyph.ts       Punycode, mixed-script and look-alike character detection
    brand.ts           curated brand-impersonation list
    urls.ts            link extraction, URL dissection, Layer 1 structural rules
    tactics.ts         Layer 2 tactic rules with exact character offsets
    classify.ts        the three-band classifier
    nextSteps.ts       tailored plain-language actions
    redact.ts          PII redaction, URL defanging, safe summary builder
    index.ts           analyzeMessage() orchestration
    tests/             120 Vitest engine unit tests
  src/components/      UI: workspace, banner, annotated message, link dissection,
                       next steps, Safe Share modal, How It Works drawer
    tests/             7 Vitest component tests (jsdom)
  src/data/samples.ts  the three synthetic demo messages
  public/sw.js         minimal offline service worker (same origin only)
```

The engine is pure functions over strings. The same text always produces the same verdict, which is
what makes the bands auditable.

---

## Privacy and safety notes

- The message is analysed in memory in the tab. It is not stored, not logged and not sent anywhere.
- The built-in samples contain no personal data of any kind.
- The app never asks for a phone number, an email address, an account or a login.
- Copying a summary uses the browser clipboard API on your device only.

---

## Credits

- **Libraries:** React, Vite, TypeScript, Tailwind CSS, tldts (Public Suffix List parsing),
  Vitest.
- **AI coding assistance:** built with AI coding assistance, then reviewed and verified with the
  127-test suite in this repository. No AI service is called at runtime.
- **Data:** every demo message is synthetic and uses reserved `.example` domains (RFC 2606).
  "MapleBank" is a fictional brand used for the demo.

## License

MIT.
