# GitHub & Lukie Labs Publishing Guide — HookBastion

> Personal release runbook by **Lucas Brito Maia & Lukie Labs** ([lukie.com.br](https://lukie.com.br))

## 1. Repository Metadata

- **Repository Name:** `hookbastion`
- **Portfolio Suite Index:** `#016`
- **Short GitHub Description:** `HookBastion: Self-Hosted Async Webhook Gateway, HMAC Verifier, Backoff DLQ & CLI Tunnel — free open-source replacement for Hookdeck ($39/mo), Svix & Webhook.site Pro ($18/mo). Built by Lucas Brito Maia & Lukie Labs.`
- **Website / Homepage Field:** `https://lukie.com.br/tools/hookbastion`
- **Recommended GitHub Topics:** `webhooks`, `hmac-sha256`, `dead-letter-queue`, `python`, `distributed-systems`, `lukie-labs`
- **License:** MIT

## 2. Pre-Push Quality Gate

Run all syntax and unit checks from inside `016-hookbastion/`:

```bash
node --check app.js
npm test
```

## 3. Initialize & Push Standalone Repository to GitHub

```bash
git init -b main
git add .
git commit -m "feat: initial release of HookBastion v1.0.0 by Lucas Brito Maia & Lukie Labs"
gh repo create hookbastion --public \
  --description "HookBastion — Self-Hosted Async Webhook Gateway, HMAC Verifier, Backoff DLQ & CLI Tunnel. Created by Lucas Brito Maia & Lukie Labs." \
  --homepage "https://lukie.com.br/tools/hookbastion" \
  --source=. --remote=origin --push
git tag -a v1.0.0 -m "HookBastion v1.0.0"
git push origin v1.0.0
```

## 4. Deploying on Lukie Labs (`lukie.com.br`)

- **Static Route (`/tools/hookbastion/`):** Copy `index.html`, `styles.css`, `app.js`, and `assets/` under `/tools/hookbastion/` on `lukie.com.br`. Note that the top navigation link `← Lukie Labs Hub` automatically resolves to `../index.html`.
- **Containerized API Service:** Build and deploy the included `Dockerfile` on AWS ECS / Lightsail or a Linux VPS behind Caddy/Nginx TLS, mapping `/api/` routes to port `8016`.
