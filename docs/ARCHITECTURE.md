# HookBastion — Technical Architecture & Internals

> Authored by **Lucas Brito Maia & Lukie Labs** ([lukie.com.br](https://lukie.com.br))

## 1. Problem Domain & Architectural Objectives

Ephemeral webhook bins expire payloads, lack cryptographic signature verification, and drop events permanently when a downstream service experiences a temporary 503 outage.

When designing **HookBastion**, I prioritized three non-negotiable engineering invariants:
1. **Zero External Runtime Fragility:** Core algorithms run deterministically without depending on paid third-party APIs or brittle CDN scripts.
2. **Dual Browser & Headless Testability:** Pure domain functions in `app.js` export cleanly under CommonJS/Node (`module.exports`) when executed in test harnesses while binding seamlessly to `window` in the browser DOM.
3. **High-Contrast Aerospace Ergonomics:** Styling is built in pure Vanilla CSS (`styles.css`) using obsidian/titanium elevation layers, specular hairlines, WCAG 2.1 AA contrast ratios (`>= 4.8:1`), and tabular monospace telemetry (`JetBrains Mono`).

## 2. Core Subsystems

- Timing-attack-resistant **`HMAC-SHA256` signature verification** (`hmac.compare_digest` in Python + constant-time XOR comparison & Web Crypto `SubtleCrypto` in JS) supporting Stripe, GitHub, and Asaas headers.
- SQLite-persisted ingestion endpoint (`POST /ingest/{endpoint_id}`) paired with deterministic exponential-backoff retry scheduling (`1s -> 2s -> 4s -> 8s -> DLQ`) and 1-click Dead-Letter replay.
- Included `lukie_hook.py` developer CLI replaying captured SQLite webhook events straight to `http://localhost:3000`.

## 3. Security, Privacy & Resilience Posture

- **Input Sanitization:** Dynamic strings rendered into HTML views are escaped against XSS injection vectors.
- **Zero Telemetry Leakage:** Client-side buffers remain inside browser memory (`ArrayBuffer` / `Uint8Array` / `Canvas` / `IndexedDB`) and are exported via ephemeral `Blob` object URLs.
- **Constant-Time & Integer-Exact Backend Semantics:** `server` endpoints validate payloads deterministically and expose `/api/health` readiness probes for container orchestrators.

## 4. Verification Strategy

`tests/test_suite.mjs` validates:
- XML well-formedness of `./assets/logo.svg` and `./assets/icon.svg`.
- Presence of semantic HTML5 landmarks, unique control IDs, favicon bindings, and authorship metadata.
- Absence of forbidden visual anti-patterns and verification of core algorithmic invariants.
