"""Higgsfield wrapper: cached uploads, budget-capped submissions, resumable waits, cost ledger.

Credentials: HF_KEY in the environment (MVAI: Secret Manager mvai-higgsfield-key; never printed, logged or committed).
Ledger: <ACADEMY_WORK>/ledger.jsonl, one line per submitted request, written BEFORE waiting so a crashed
run can resume by request_id instead of paying twice. In MVAI, ACADEMY_WORK is the job's own folder, so the
ledger and the spending cap (ACADEMY_BUDGET_USD, the budget the owner approved for this job) are per job; each
ledger line is also printed as "LEDGER {json}" so MVAI copies it to the job's bucket and its event log at once.
"""
from __future__ import annotations

import hashlib
import json
import os
import pathlib
import threading
import time

import requests
from dotenv import load_dotenv

ROOT = pathlib.Path(__file__).resolve().parents[1]
WORK = pathlib.Path(os.environ.get("ACADEMY_WORK") or ROOT / "work")
LEDGER = WORK / "ledger.jsonl"
UPLOADS = WORK / "uploads.json"
load_dotenv(ROOT / ".env.local")

import higgsfield_client as hf  # noqa: E402

BUDGET_USD = float(os.environ.get("ACADEMY_BUDGET_USD", "0"))   # MVAI: no budget approved, no spending
_lock = threading.Lock()
_submit_lock = threading.Lock()   # the cap check and the submission are one step, so parallel pieces cannot overshoot the cap together

# USD per output second, from each model's llms.txt (docs/higgsfield/). Seedance by resolution.
RATES = {
    "bytedance/seedance-2.5/text-to-video": {"480p": 0.1177, "720p": 0.2647, "1080p": 0.6518},
    "bytedance/seedance-2.5/image-to-video": {"480p": 0.1177, "720p": 0.2647, "1080p": 0.6518},
    "bytedance/seedance-2.5/reference-to-video": {"480p": 0.1177, "720p": 0.2647, "1080p": 0.6518},
    "kling-video/v3.0/pro/image-to-video": 0.0962,
    "kling-video/v3.0/std/image-to-video": 0.0714,
    "minimax/h3/reference-to-video": 0.13,
    "minimax/h3/image-to-video": 0.13,
    "minimax/h3/text-to-video": 0.13,
}


def estimate(model: str, args: dict) -> float:
    rate = RATES[model]  # KeyError on an unpriced model is deliberate: no blind spending
    if isinstance(rate, dict):
        rate = rate["480p" if args.get("draft") else args.get("resolution", "720p")]
        if args.get("video_urls"):
            rate *= 1.21
    return round(rate * args.get("duration", 5), 4)


def ledger_rows() -> list[dict]:
    if not LEDGER.exists():
        return []
    return [json.loads(l) for l in LEDGER.read_text().splitlines() if l.strip()]


def spent() -> float:
    """Committed spend: everything submitted that did not end failed/canceled/nsfw."""
    state: dict[str, dict] = {}
    for r in ledger_rows():
        state.setdefault(r["request_id"], {}).update(r)
    return round(sum(r["est_usd"] for r in state.values() if r.get("status") not in ("failed", "canceled", "nsfw")), 4)


def _log(row: dict) -> None:
    WORK.mkdir(exist_ok=True)
    with _lock, LEDGER.open("a") as f:
        f.write(json.dumps(row) + "\n")
        f.flush(); os.fsync(f.fileno())
        print("LEDGER " + json.dumps({k: v for k, v in row.items() if k != "args"}), flush=True)


def upload(path: str | pathlib.Path) -> str:
    """Upload a local file once (keyed by sha256) and return its public URL."""
    path = pathlib.Path(path)
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    with _lock:
        cache = json.loads(UPLOADS.read_text()) if UPLOADS.exists() else {}
    hit = cache.get(digest)
    if hit and time.time() - hit["t"] < 20 * 3600:  # uploads are tagged retention=temporary
        return hit["url"]
    url = hf.upload_file(str(path))
    with _lock:
        cache = json.loads(UPLOADS.read_text()) if UPLOADS.exists() else {}
        cache[digest] = {"url": url, "t": time.time(), "name": path.name}
        UPLOADS.write_text(json.dumps(cache, indent=1))
    return url


class GenerationError(RuntimeError):
    pass


def submit(model: str, args: dict, tag: str) -> str:
    """Submit one request under the budget cap; returns request_id."""
    est = estimate(model, args)
    with _submit_lock:
        if spent() + est > BUDGET_USD:
            raise GenerationError(f"budget cap ${BUDGET_USD:.2f} would be exceeded: spent ${spent():.2f} + ${est:.2f} ({tag})")
        ctl = hf.submit(model, arguments=args)
        _log({"request_id": ctl.request_id, "tag": tag, "model": model, "est_usd": est, "status": "submitted",
              "t": time.strftime("%Y-%m-%dT%H:%M:%S"), "args": args})
    return ctl.request_id


def wait(request_id: str, poll: float = 8.0, timeout: float = 3600) -> dict:
    """Poll until terminal. Returns the result JSON on success, raises GenerationError otherwise."""
    t0 = time.time()
    while True:
        st = hf.status(request_id)
        name = type(st).__name__.lower()
        if name == "completed":
            res = hf.result(request_id)
            _log({"request_id": request_id, "status": "completed"})
            return res
        if name in ("failed", "nsfw", "cancelled"):
            status = {"cancelled": "canceled"}.get(name, name)
            _log({"request_id": request_id, "status": status})
            raise GenerationError(f"{request_id} ended {status}: {getattr(st, '__dict__', '')}")
        if time.time() - t0 > timeout:
            raise GenerationError(f"{request_id} still {name} after {timeout:.0f}s (not canceled; resume later)")
        time.sleep(poll)


def result(request_id: str) -> dict:
    """The result of a request that already completed (no new spending)."""
    return hf.result(request_id)


def download(url: str, dest: pathlib.Path) -> pathlib.Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    with requests.get(url, stream=True, timeout=300) as r:
        r.raise_for_status()
        with tmp.open("wb") as f:
            for chunk in r.iter_content(1 << 20):
                f.write(chunk)
    tmp.rename(dest)
    return dest


def result_url(res: dict) -> str:
    v = res.get("video") or (res.get("images") or [{}])[0]
    url = v.get("url") if isinstance(v, dict) else None
    if not url:
        raise GenerationError(f"completed without a media url: {json.dumps(res)[:300]}")
    return url
