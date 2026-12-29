<p align="center">
  <img src="./assets/logo.svg" alt="HookBastion Logo — Created by Lucas Brito Maia & Lukie Labs" width="460" />
</p>

<h1 align="center">HookBastion</h1>

<p align="center">
  <strong>Self-Hosted Async Webhook Gateway, HMAC Verifier, Backoff DLQ & CLI Tunnel</strong><br/>
  Built by <strong>Lucas Brito Maia &amp; Lukie Labs</strong> •
  <a href="https://lukie.com.br">lukie.com.br</a> •
  <a href="https://github.com/lucasbritomaia">GitHub (@lucasbritomaia)</a> •
  <a href="https://www.linkedin.com/in/lucasbritomaia/">LinkedIn</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Lukie_Labs-Project_%23016-14d4f4?style=flat-square&labelColor=090d14" alt="Lukie Labs #016" />
  <img src="https://img.shields.io/badge/License-MIT-16d39a?style=flat-square&labelColor=090d14" alt="MIT License" />
  <img src="https://img.shields.io/badge/Tests-Passing-16d39a?style=flat-square&labelColor=090d14" alt="Tests Passing" />
</p>

---

## What HookBastion Is & Why I Built It

**HookBastion** is a self-hosted async webhook ingestion gateway, **timing-attack-resistant `HMAC-SHA256` signature verifier**, exponential-backoff Dead-Letter Queue (DLQ), and local developer replay tunnel (`lukie_hook.py`).

Integrating Stripe, GitHub, or Brazilian Pix/Asaas webhooks locally and in production exposes two painful gaps: temporary throwaway webhook bins expire payloads and don't verify cryptographic signatures, while naive custom receivers drop critical payment events permanently whenever a downstream microservice blips with an `HTTP 503`.

I engineered HookBastion in **Python 3.12 (`server.py` + SQLite + `lukie_hook.py` CLI)** alongside an interactive Web Crypto dashboard so teams can validate signatures safely, persist every inbound event to disk, schedule deterministic retries (`1s -> 2s -> 4s -> 8s -> DLQ`), and replay captured webhooks straight to `localhost`.

---

## Key Advantages of Using HookBastion

- **Constant-Time `HMAC-SHA256` Verification:** Validates webhook signatures using `hmac.compare_digest` in Python and bitwise constant-time XOR + Web Crypto `SubtleCrypto` in JavaScript to prevent timing side-channel attacks.
- **Durable SQLite Queue & Exponential Backoff DLQ:** Persists raw webhook headers and bodies before acknowledgement, retries transient `5xx` downstream failures automatically, and quarantines poisoned events for 1-click manual replay.
- **Included `lukie_hook.py` Local CLI Tunnel:** Forwards captured SQLite webhook events directly against `http://localhost:3000/webhooks` so you can debug Stripe, GitHub, or Asaas callbacks locally as many times as you need.
- **Built-In Fault & Tamper Simulator:** Test how your webhook consumers react to tampered JSON bodies, invalid signatures, and simulated `503` outages right from the UI.
- **Self-Hosted Alternative to Paid Webhook Brokers:** Replaces **Hookdeck ($39/mo)**, **Svix**, and **Webhook.site Pro ($18/mo)** with a single Dockerized Python 3.12 service.

---

## Architecture & How It Works Under the Hood

**Core Stack:** `Python 3.12 Server` • `SQLite Event Queue` • `Constant-Time HMAC-SHA256` • `Web Crypto API` • `CLI Tunnel (`lukie_hook.py`)`

- Timing-attack-resistant **`HMAC-SHA256` signature verification** (`hmac.compare_digest` in Python + constant-time XOR comparison & Web Crypto `SubtleCrypto` in JS) supporting Stripe, GitHub, and Asaas headers.
- SQLite-persisted ingestion endpoint (`POST /ingest/{endpoint_id}`) paired with deterministic exponential-backoff retry scheduling (`1s -> 2s -> 4s -> 8s -> DLQ`) and 1-click Dead-Letter replay.
- Included `lukie_hook.py` developer CLI replaying captured SQLite webhook events straight to `http://localhost:3000`.

```mermaid
flowchart LR
    EXT["Stripe / GitHub / Asaas Webhooks"] --> HMAC["Constant-Time HMAC-SHA256 Verifier"]
    HMAC --> SQL["Python 3.12 + SQLite Durable Event Store"]
    SQL --> RETRY["Exponential Backoff (1s..8s) -> Dead-Letter Queue"]
    SQL --> CLI["lukie_hook.py CLI Replay -> localhost:3000"]
```

### Typical Workflow

1. Start the gateway with `python3 server.py --port 8016` or open `index.html`.
2. Dispatch signed Stripe/GitHub/Asaas webhooks, simulate a downstream `503` outage or tampered body attack, and replay Dead-Letter events.
3. Use `python3 lukie_hook.py --target http://localhost:3000/webhooks` to forward captured events locally.

---

## Commercial SaaS vs. HookBastion

| Dimension | Paid Commercial SaaS (Hookdeck ($39/mo), Svix & Webhook.site Pro ($18/mo)) | HookBastion (Lukie Labs) |
| :--- | :--- | :--- |
| **Cost & Quotas** | Recurring monthly per-seat subscriptions & strict usage caps | **100% Free & Open-Source (MIT License)** |
| **Data Custody & Privacy** | Mandatory cloud uploads & third-party vendor data retention | **Self-Hosted Full-Stack (`Python 3.12` / `Node.js 22` + Browser Studio)** |
| **Onboarding Friction** | Forced account creation, trials, and paywall gates | **Instant Execution — Clone or Open & Run** |
| **Verification & Auditability** | Closed proprietary black box | **Readable Source Code + Automated `npm test` Suite** |

---

## Quickstart & Local Setup

### Option 1 — Instant Local Run
```bash
git clone https://github.com/lucasbritomaia/hookbastion.git
cd hookbastion
npm start
```
Then open `http://localhost:8016` (or open `index.html` directly in any modern Chromium, Firefox, or Safari browser).

### Option 2 — Run the Python 3.12 Backend Service
```bash
python3 server.py
```
Then open `http://localhost:8016` in your browser.
# Optional: forward captured SQLite webhooks to your local app
python3 lukie_hook.py --target http://localhost:3000/webhooks

### Option 3 — Run via Docker Container
```bash
docker build -t lukie-labs/hookbastion .
docker run --rm -p 8016:8016 lukie-labs/hookbastion
```

---

## Automated Quality Gate (`npm test`)

Every repository I publish at **Lukie Labs** ships with automated structural, SVG asset, DOM accessibility, and core algorithmic unit tests executed via Node's native test runner and enforced on every push through GitHub Actions (`.github/workflows/ci.yml`):

```bash
node --check app.js
npm test
```

---

## Repository Structure

```text
hookbastion/
├── assets/
│   ├── logo.svg            # Bespoke HookBastion horizontal brand lockup
│   └── icon.svg            # Geometric emblem & browser favicon
├── docs/
│   ├── ARCHITECTURE.md     # Deep dive into internal algorithms & invariants
│   ├── USAGE_GUIDE.md      # Step-by-step workflow & troubleshooting guide
│   └── GITHUB_PUBLISHING.md# Release metadata & deployment checklist
├── tests/
│   └── test_suite.mjs      # Automated unit, DOM, SVG & guardrail tests
├── .github/workflows/
│   └── ci.yml              # GitHub Actions CI quality gate
├── index.html              # Semantic WCAG 2.1 AA studio interface
├── styles.css              # High-contrast aerospace-instrument design tokens
├── app.js                  # Core domain engine & UI controller
├── server.py               # Python 3.12 HTTP & API backend service
├── requirements.txt        # Python runtime dependencies
├── lukie_hook.py           # Local developer webhook replay CLI tunnel
├── Dockerfile              # Non-root production container definition
├── repo-manifest.json      # Structured project & portfolio metadata
├── package.json            # Scripts & package configuration
└── LICENSE                 # MIT License — Lucas Brito Maia & Lukie Labs
```

## Documentation

- [**Technical Architecture & Internals**](./docs/ARCHITECTURE.md)
- [**Installation & Complete Usage Guide**](./docs/USAGE_GUIDE.md)
- [**Publishing & Release Runbook**](./docs/GITHUB_PUBLISHING.md)

---

## About Me — Lucas Brito Maia

Hi! I'm **Lucas Brito Maia**, a **QA Automation Engineer (SDET) & Full-Stack Software Engineer** and the founder of [**Lukie Labs**](https://lukie.com.br).

I have **8+ years of hands-on experience** building, testing, and securing production web applications — including nearly **6 years working on-site and hybrid in California** at [**Sauce Labs**](https://saucelabs.com) (San Francisco), [**Checkr**](https://checkr.com) (San Francisco), and **San Diego State University (SDSU)**, before founding **Lukie Labs** in **Curitiba, Paraná, Brazil (`UTC-3`)**, where I build full-stack software, developer tooling, and automated quality/security pipelines in **Python, TypeScript, JavaScript, React/Next.js, FastAPI, PostgreSQL, and Playwright**.

At Checkr, I tested and debugged dozens of asynchronous background-check webhook pipelines where signature integrity and idempotent retries were mission-critical. HookBastion packages everything I learned there into a lightweight self-hosted gateway.

**Connect with me & explore the rest of the Lukie Labs Open-Source Suite (`#001`–`#020`):**
- **Portfolio & Software Lab:** [https://lukie.com.br](https://lukie.com.br)
- **GitHub:** [https://github.com/lucasbritomaia](https://github.com/lucasbritomaia)
- **LinkedIn:** [https://www.linkedin.com/in/lucasbritomaia/](https://www.linkedin.com/in/lucasbritomaia/)

Topics: `#webhooks` `#hmac-sha256` `#dead-letter-queue` `#python` `#distributed-systems` `#lukie-labs`
