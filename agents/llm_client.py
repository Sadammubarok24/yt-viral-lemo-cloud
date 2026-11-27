"""Lightweight, token-tracked Gemini REST client for Free Tier efficiency."""
from __future__ import annotations

import json
import os
import re
import time
from pathlib import Path
from typing import Any

import httpx

DEFAULT_MODELS = [
    os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
]
API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"


def _clean_json_text(raw: str) -> str:
    txt = raw.strip()
    if txt.startswith("```"):
        txt = re.sub(r"^```(?:json)?\s*", "", txt)
        txt = re.sub(r"\s*```$", "", txt)
    start = txt.find("{")
    end = txt.rfind("}")
    if start != -1 and end != -1 and end > start:
        return txt[start : end + 1]
    return txt


def record_tokens(work_dir: Path, stage: str, prompt_tokens: int, output_tokens: int, model: str) -> None:
    log_path = work_dir / "token_usage.json"
    data = {"stages": [], "total_prompt": 0, "total_output": 0, "total": 0}
    if log_path.exists():
        try:
            data = json.loads(log_path.read_text(encoding="utf-8"))
        except Exception:
            pass
    data["stages"].append(
        {
            "stage": stage,
            "model": model,
            "prompt_tokens": prompt_tokens,
            "output_tokens": output_tokens,
            "total_tokens": prompt_tokens + output_tokens,
        }
    )
    data["total_prompt"] += prompt_tokens
    data["total_output"] += output_tokens
    data["total"] = data["total_prompt"] + data["total_output"]
    log_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def generate_json(
    prompt: str,
    system_instruction: str,
    work_dir: Path,
    stage: str,
    max_output_tokens: int = 2048,
    temperature: float = 0.65,
    preferred_model: str | None = None,
) -> dict[str, Any]:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY belum diset di environment / GitHub Secrets.")

    models = []
    if preferred_model:
        models.append(preferred_model)
    for m in DEFAULT_MODELS:
        if m and m not in models:
            models.append(m)

    payload = {
        "systemInstruction": {"parts": [{"text": system_instruction}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": temperature,
            "maxOutputTokens": max_output_tokens,
            "responseMimeType": "application/json",
        },
    }

    last_err: Exception | None = None
    headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}
    with httpx.Client(timeout=90.0) as client:
        for model in models:
            url = f"{API_BASE}/{model}:generateContent"
            for attempt in range(3):
                try:
                    resp = client.post(url, json=payload, headers=headers)
                    if resp.status_code == 404:
                        last_err = RuntimeError(f"Model {model} tidak tersedia (404)")
                        break
                    if resp.status_code in (429, 500, 502, 503):
                        wait = 3 * (attempt + 1)
                        time.sleep(wait)
                        last_err = RuntimeError(f"HTTP {resp.status_code} ({model}): {resp.text[:240]}")
                        continue
                    resp.raise_for_status()
                    body = resp.json()
                    cand = body.get("candidates", [{}])[0]
                    parts = cand.get("content", {}).get("parts", [])
                    text = "".join(p.get("text", "") for p in parts)
                    usage = body.get("usageMetadata", {})
                    pt = int(usage.get("promptTokenCount", 0))
                    ot = int(usage.get("candidatesTokenCount", 0))
                    record_tokens(work_dir, stage, pt, ot, model)
                    cleaned = _clean_json_text(text)
                    return json.loads(cleaned)
                except json.JSONDecodeError as e:
                    last_err = RuntimeError(f"JSON tidak valid dari {model}: {e}")
                    time.sleep(1.5)
                except Exception as e:
                    last_err = e
                    time.sleep(2 * (attempt + 1))

    raise RuntimeError(f"Gagal memanggil Gemini API pada tahap '{stage}': {last_err}")
