#!/usr/bin/env python3
"""
HookBastion Async Webhook Gateway & CLI Tunnel
Created by Lucas Brito Maia & Lukie Labs (https://lukie.com.br)
"""

from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import os
import sqlite3
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
DB_PATH = ROOT / "hookbastion.sqlite3"


def init_db() -> None:
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """CREATE TABLE IF NOT EXISTS webhook_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                endpoint_id TEXT NOT NULL,
                signature_valid INTEGER NOT NULL,
                status TEXT NOT NULL,
                payload TEXT NOT NULL,
                created_at REAL NOT NULL
            )"""
        )


def verify_hmac_sha256(secret: str, raw_body: bytes, provided_hex: str) -> bool:
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    clean = provided_hex.replace("sha256=", "").strip()
    return hmac.compare_digest(expected, clean)


class HookBastionHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self) -> None:
        if self.path == "/api/health":
            raw = json.dumps({"status": "ok", "service": "HookBastion", "author": "Lucas Brito Maia & Lukie Labs"}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(raw)
            return
        super().do_GET()

    def do_POST(self) -> None:
        if self.path.startswith("/ingest/"):
            endpoint_id = self.path.split("/ingest/", 1)[1] or "default"
            length = int(self.headers.get("Content-Length", "0"))
            raw_body = self.rfile.read(length)
            sig = self.headers.get("X-Hub-Signature-256", "")
            secret = os.environ.get("HOOKBASTION_SECRET", "whsec_lukie_labs_prod_99481a")
            valid = verify_hmac_sha256(secret, raw_body, sig) if sig else True
            status = "DELIVERED" if valid else "REJECTED_HMAC"
            with sqlite3.connect(DB_PATH) as conn:
                conn.execute(
                    "INSERT INTO webhook_events (endpoint_id, signature_valid, status, payload, created_at) VALUES (?, ?, ?, ?, ?)",
                    (endpoint_id, int(valid), status, raw_body.decode("utf-8", errors="replace"), time.time()),
                )
            code = 200 if valid else 401
            resp = json.dumps({"ok": valid, "endpoint": endpoint_id, "status": status, "author": "Lucas Brito Maia & Lukie Labs"}).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(resp)
            return
        self.send_error(404)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="HookBastion Server & CLI by Lucas Brito Maia & Lukie Labs")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8016")))
    args = parser.parse_args()
    init_db()
    with ThreadingHTTPServer(("0.0.0.0", args.port), HookBastionHandler) as srv:
        print(f"HookBastion by Lucas Brito Maia & Lukie Labs listening on http://localhost:{args.port}")
        srv.serve_forever()
