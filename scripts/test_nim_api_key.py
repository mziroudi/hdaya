#!/usr/bin/env python3
"""Quick NVIDIA NIM (OpenAI-compatible) API key check. No third-party deps."""

import json
import os
import sys
import urllib.error
import urllib.request

# Defaults match Hdaya NIM settings; override with env vars.
API_KEY = os.environ.get("NVIDIA_API_KEY") or os.environ.get("OPENAI_API_KEY")
BASE_URL = os.environ.get("NIM_BASE_URL", "https://integrate.api.nvidia.com/v1").rstrip("/")
MODEL = os.environ.get("NIM_MODEL", "microsoft/phi-4-multimodal-instruct")


def main() -> int:
    if not API_KEY:
        print(
            "Missing API key. Set one of:\n"
            "  NVIDIA_API_KEY=nvapi-...\n"
            "  OPENAI_API_KEY=...",
            file=sys.stderr,
        )
        return 1

    url = f"{BASE_URL}/chat/completions"
    payload = {
        "model": MODEL,
        "messages": [{"role": "user", "content": "Reply with exactly: ok"}],
        "max_tokens": 32,
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
        },
    )

    print(f"POST {url}")
    print(f"model = {MODEL}\n")

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = resp.read().decode("utf-8")
            print(f"Status: {resp.status}")
            try:
                data = json.loads(body)
                content = (
                    data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                )
                print("Assistant:", content.strip() or "(empty)")
            except json.JSONDecodeError:
                print(body[:2000])
    except urllib.error.HTTPError as e:
        print(f"HTTP {e.code} {e.reason}")
        err = e.read().decode("utf-8", errors="replace")
        print(err[:4000])
        return 1
    except urllib.error.URLError as e:
        print("Network error:", e.reason)
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
