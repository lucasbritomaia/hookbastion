#!/usr/bin/env python3
"""
lukie_hook.py — HookBastion Localhost Webhook Forwarder CLI
Created by Lucas Brito Maia & Lukie Labs (https://lukie.com.br)
"""

from __future__ import annotations

import argparse
import sqlite3
import urllib.request
from pathlib import Path


def replay_latest(db_path: Path, target_url: str) -> int:
    if not db_path.exists():
        print("No local SQLite queue initialized yet.")
        return 0
    with sqlite3.connect(db_path) as conn:
        rows = conn.execute("SELECT id, payload FROM webhook_events ORDER BY id DESC LIMIT 10").fetchall()
    forwarded = 0
    for ev_id, payload in rows:
        req = urllib.request.Request(target_url, data=payload.encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                print(f"[HookBastion CLI] Replayed event #{ev_id} -> {resp.status}")
                forwarded += 1
        except Exception as exc:
            print(f"[HookBastion CLI] Event #{ev_id} target unreachable: {exc}")
    return forwarded


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="HookBastion Localhost Replay CLI — Lucas Brito Maia & Lukie Labs")
    ap.add_argument("--target", default="http://localhost:3000/webhooks", help="Local dev server webhook URL")
    ap.add_argument("--db", default=str(Path(__file__).resolve().parent / "hookbastion.sqlite3"))
    ns = ap.parse_args()
    replay_latest(Path(ns.db), ns.target)
