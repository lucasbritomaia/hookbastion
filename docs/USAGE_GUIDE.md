# HookBastion — Installation & Usage Guide

> Created by **Lucas Brito Maia & Lukie Labs** ([lukie.com.br](https://lukie.com.br))

## Prerequisites

- Any modern evergreen browser (Chromium, Firefox, Safari) for the web studio.
- **Node.js 22+** to run the automated test suite (`npm test`).
- **Python 3.12+** (or Docker) to run the local backend service (`python3 server.py`).

## Step-by-Step Workflow

1. Start the gateway with `python3 server.py --port 8016` or open `index.html`.
2. Dispatch signed Stripe/GitHub/Asaas webhooks, simulate a downstream `503` outage or tampered body attack, and replay Dead-Letter events.
3. Use `python3 lukie_hook.py --target http://localhost:3000/webhooks` to forward captured events locally.

## Keyboard & Accessibility Notes

- Every interactive button, selector, and form control is reachable via `Tab` / `Shift+Tab` with a high-visibility cyan `:focus-visible` ring.
- Status readouts use `JetBrains Mono` tabular numerals to prevent layout jitter during live updates.

## Troubleshooting

- **Clipboard / Media Permissions:** Browser APIs such as `navigator.clipboard` or `getDisplayMedia` require either `http://localhost` or `https://` (`lukie.com.br`). Running `npm start` serves the workspace over `localhost` automatically.
- **Running Tests Before Modifying Core Logic:** Always execute `npm test` after updating `app.js` or `styles.css` to ensure zero regressions.
