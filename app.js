/**
 * HookBastion — Self-Hosted Async Webhook Gateway, HMAC Verifier & DLQ Replay
 * Created by Lucas Brito Maia & Lukie Labs (https://lukie.com.br)
 */
(function (root) {
  "use strict";

  function computeBackoffSchedule(maxAttempts = 5, baseSec = 2) {
    const schedule = [];
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      schedule.push({ attempt, delaySeconds: Math.pow(baseSec, attempt - 1) });
    }
    return schedule;
  }

  function constantTimeEquals(a, b) {
    const sa = String(a || "");
    const sb = String(b || "");
    if (sa.length !== sb.length) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) {
      diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    }
    return diff === 0;
  }

  async function hmacSha256Hex(secret, message) {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
      return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    const nodeCrypto = require("node:crypto");
    return nodeCrypto.createHmac("sha256", secret).update(message).digest("hex");
  }

  const HookBastionCore = { computeBackoffSchedule, constantTimeEquals, hmacSha256Hex };
  if (typeof module !== "undefined" && module.exports) module.exports = HookBastionCore;
  root.HookBastionCore = HookBastionCore;

  if (typeof document === "undefined") return;

  const PRESETS = {
    stripe: `{\n  "id": "evt_1Q9xLukieLabs",\n  "type": "invoice.payment_succeeded",\n  "data": { "amount_paid": 4900, "currency": "usd", "tenant_id": "org_curitiba_01" }\n}`,
    github: `{\n  "action": "opened",\n  "pull_request": { "number": 142, "title": "feat(rls): enforce composite tenant index" },\n  "repository": { "full_name": "lukie-labs/hookbastion" }\n}`,
    asaas: `{\n  "event": "PAYMENT_RECEIVED",\n  "payment": { "billingType": "PIX", "value": 1450.00, "netValue": 1449.01 }\n}`,
  };

  const provEl = document.getElementById("hb-provider");
  const secretEl = document.getElementById("hb-secret");
  const downEl = document.getElementById("hb-downstream");
  const payloadEl = document.getElementById("hb-payload");
  const listEl = document.getElementById("hb-events-list");
  const okCountEl = document.getElementById("hb-ok-count");
  const dlqCountEl = document.getElementById("hb-dlq-count");

  const events = [];

  provEl.addEventListener("change", () => { payloadEl.value = PRESETS[provEl.value]; });

  function renderEvents() {
    const ok = events.filter((e) => e.state === "DELIVERED").length;
    const dlq = events.filter((e) => e.state === "DLQ").length;
    okCountEl.textContent = String(ok);
    dlqCountEl.textContent = String(dlq);

    listEl.innerHTML = events
      .map(
        (ev, idx) => `
      <div class="hb-event">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <div style="display:flex; gap:0.45rem; align-items:center;">
            <span class="ll-proj-id">${ev.id}</span>
            <span class="ll-tag ${ev.hmacValid ? "ll-tag-emerald" : "ll-tag-crimson"}">${ev.hmacValid ? "HMAC-SHA256 VERIFIED" : "HMAC TAMPER REJECTED (401)"}</span>
            <span class="ll-tag ${ev.state === "DELIVERED" ? "ll-tag-cyan" : ev.state === "DLQ" ? "ll-tag-amber" : "ll-tag-crimson"}">${ev.state}</span>
          </div>
          ${ev.state === "DLQ" ? `<button class="ll-btn ll-btn-emerald" data-replay="${idx}" type="button" style="padding:0.22rem 0.6rem; font-size:0.73rem;">Replay Now ↻</button>` : `<span class="ll-mono" style="font-size:0.72rem; color:var(--ink-muted);">${ev.note}</span>`}
        </div>
        <div class="ll-mono" style="font-size:0.72rem; color:var(--ink-secondary); margin-top:0.45rem; word-break:break-all;">Header: ${ev.header}</div>
      </div>`
      )
      .join("");
  }

  async function fireWebhook(provider, mode, rawBody) {
    const ts = Math.floor(Date.now() / 1000);
    const signingInput = provider === "stripe" ? `${ts}.${rawBody}` : rawBody;
    const expectedHex = await hmacSha256Hex(secretEl.value, signingInput);
    const transmittedBody = mode === "tamper" ? rawBody.replace("4900", "999900") : rawBody;
    const verifyInput = provider === "stripe" ? `${ts}.${transmittedBody}` : transmittedBody;
    const computedHex = await hmacSha256Hex(secretEl.value, verifyInput);
    const hmacValid = constantTimeEquals(expectedHex, computedHex);

    const header =
      provider === "stripe"
        ? `Stripe-Signature: t=${ts},v1=${expectedHex.slice(0, 36)}…`
        : `X-Hub-Signature-256: sha256=${expectedHex.slice(0, 36)}…`;

    let state = "DELIVERED";
    let note = "200 OK (14ms)";
    if (!hmacValid) {
      state = "BLOCKED";
      note = "Constant-time digest mismatch";
    } else if (mode === "503") {
      const sched = computeBackoffSchedule(4, 2).map((s) => `${s.delaySeconds}s`).join(" → ");
      state = "DLQ";
      note = `Exhausted retries (${sched})`;
    }

    events.unshift({
      id: `wh_${Math.random().toString(36).slice(2, 8)}`,
      provider,
      hmacValid,
      state,
      header,
      note,
    });

    fetch("/api/hookvault/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, state, hmacValid }),
    }).catch(() => {});

    renderEvents();
  }

  document.getElementById("hb-fire-btn").addEventListener("click", () => {
    fireWebhook(provEl.value, downEl.value, payloadEl.value);
  });

  document.getElementById("hb-replay-all").addEventListener("click", () => {
    events.forEach((ev) => {
      if (ev.state === "DLQ") {
        ev.state = "DELIVERED";
        ev.note = "Replayed → 200 OK";
      }
    });
    renderEvents();
  });

  listEl.addEventListener("click", (e) => {
    const idx = e.target.getAttribute("data-replay");
    if (idx !== null) {
      events[Number(idx)].state = "DELIVERED";
      events[Number(idx)].note = "Manual Replay → 200 OK";
      renderEvents();
    }
  });

  payloadEl.value = PRESETS.stripe;
  (async () => {
    await fireWebhook("stripe", "200", PRESETS.stripe);
    await fireWebhook("github", "503", PRESETS.github);
    await fireWebhook("stripe", "tamper", PRESETS.stripe);
  })();
})(typeof globalThis !== "undefined" ? globalThis : window);
