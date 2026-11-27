"""Layer 2: Multi-source Emerging AI Trend Collector (0 LLM tokens, 100% Free APIs).

Collects fresh 24-72h AI signals from:
- Hacker News (Algolia API)
- GitHub Trending AI Repositories (GitHub Search API)
- Hugging Face Daily Papers & Trending Models
- Reddit (r/artificial, r/LocalLLaMA, r/singularity)
- ArXiv (cs.AI latest)
Deduplicates against history/published_topics.json so topics never repeat within 14 days.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

import httpx

AI_KEYWORDS = {
    "ai", "llm", "gpt", "claude", "gemini", "agent", "openai", "anthropic", "deepmind",
    "robot", "humanoid", "model", "neural", "diffusion", "sora", "veo", "deepseek",
    "qwen", "llama", "reasoning", "video", "voice", "coding", "benchmark", "automation",
}


def _norm_words(text: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]{3,}", (text or "").lower()) if w not in {"the", "and", "for", "with", "that"}}


def _is_duplicate(title: str, recent_titles: list[str]) -> bool:
    w1 = _norm_words(title)
    if not w1:
        return False
    for prev in recent_titles:
        w2 = _norm_words(prev)
        if not w2:
            continue
        jaccard = len(w1 & w2) / max(len(w1 | w2), 1)
        if jaccard >= 0.42:
            return True
    return False


def _fetch_hn(client: httpx.Client) -> list[dict[str, Any]]:
    since = int((dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=72)).timestamp())
    items: list[dict[str, Any]] = []
    try:
        r = client.get(
            "https://hn.algolia.com/api/v1/search",
            params={"query": "AI", "tags": "story", "numericFilters": f"created_at_i>{since},points>60", "hitsPerPage": 20},
        )
        if r.status_code == 200:
            for h in r.json().get("hits", []):
                title = h.get("title") or ""
                if not title:
                    continue
                pts = int(h.get("points") or 0)
                cmts = int(h.get("num_comments") or 0)
                items.append(
                    {
                        "source": "HackerNews",
                        "title": title,
                        "url": h.get("url") or f"https://news.ycombinator.com/item?id={h.get('objectID')}",
                        "summary": f"{pts} points, {cmts} comments di Hacker News.",
                        "heat": min(100, pts / 5 + cmts / 4),
                    }
                )
    except Exception as e:
        print(f"[trends] HN error: {e}")
    return items


def _fetch_github(client: httpx.Client) -> list[dict[str, Any]]:
    since = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=7)).strftime("%Y-%m-%d")
    items: list[dict[str, Any]] = []
    try:
        r = client.get(
            "https://api.github.com/search/repositories",
            params={"q": f"ai OR llm OR agent created:>{since}", "sort": "stars", "order": "desc", "per_page": 12},
            headers={"Accept": "application/vnd.github+json", "User-Agent": "yt-viral-lemo-cloud"},
        )
        if r.status_code == 200:
            for repo in r.json().get("items", []):
                stars = int(repo.get("stargazers_count") or 0)
                desc = (repo.get("description") or "")[:220]
                items.append(
                    {
                        "source": "GitHub",
                        "title": f"{repo.get('full_name')}: {desc}",
                        "url": repo.get("html_url", ""),
                        "summary": f"Repo AI baru meraih {stars} stars dalam <7 hari. {desc}",
                        "heat": min(100, stars / 15),
                    }
                )
    except Exception as e:
        print(f"[trends] GitHub error: {e}")
    return items


def _fetch_hf(client: httpx.Client) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    try:
        r = client.get("https://huggingface.co/api/daily_papers")
        if r.status_code == 200:
            for p in r.json()[:12]:
                paper = p.get("paper") or {}
                title = paper.get("title") or p.get("title") or ""
                upvotes = int(paper.get("upvotes") or 0)
                summary = (paper.get("summary") or "")[:240].replace("\n", " ")
                if title:
                    items.append(
                        {
                            "source": "HuggingFace",
                            "title": title,
                            "url": f"https://huggingface.co/papers/{paper.get('id', '')}",
                            "summary": f"{upvotes} upvotes. {summary}",
                            "heat": min(100, upvotes * 1.4),
                        }
                    )
    except Exception as e:
        print(f"[trends] HF error: {e}")
    return items


def _fetch_reddit(client: httpx.Client) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    headers = {"User-Agent": "Mozilla/5.0 (compatible; ViralAICollector/1.0)"}
    for sub in ("artificial", "singularity", "LocalLLaMA"):
        try:
            r = client.get(f"https://www.reddit.com/r/{sub}/top.json?t=day&limit=8", headers=headers)
            if r.status_code != 200:
                continue
            for child in r.json().get("data", {}).get("children", []):
                d = child.get("data", {})
                title = d.get("title") or ""
                score = int(d.get("score") or 0)
                cmts = int(d.get("num_comments") or 0)
                if not title or score < 120:
                    continue
                items.append(
                    {
                        "source": f"Reddit/r/{sub}",
                        "title": title,
                        "url": f"https://reddit.com{d.get('permalink', '')}",
                        "summary": f"{score} upvotes, {cmts} komentar di r/{sub}.",
                        "heat": min(100, score / 12 + cmts / 4),
                    }
                )
        except Exception as e:
            print(f"[trends] Reddit r/{sub} error: {e}")
    return items


def _fetch_arxiv(client: httpx.Client) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    try:
        r = client.get(
            "https://export.arxiv.org/api/query",
            params={"search_query": "cat:cs.AI", "sortBy": "submittedDate", "sortOrder": "descending", "max_results": 8},
        )
        if r.status_code == 200:
            root = ET.fromstring(r.text)
            ns = {"a": "http://www.w3.org/2005/Atom"}
            for entry in root.findall("a:entry", ns):
                title = (entry.findtext("a:title", "", ns) or "").strip().replace("\n", " ")
                summ = (entry.findtext("a:summary", "", ns) or "").strip().replace("\n", " ")[:220]
                link = (entry.findtext("a:id", "", ns) or "").strip()
                if title:
                    items.append({"source": "ArXiv", "title": title, "url": link, "summary": summ, "heat": 35.0})
    except Exception as e:
        print(f"[trends] ArXiv error: {e}")
    return items


def collect_trends(history_path: Path, custom_topic: str = "") -> dict[str, Any]:
    recent_titles: list[str] = []
    if history_path.exists():
        try:
            hist = json.loads(history_path.read_text(encoding="utf-8"))
            cutoff = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=14)
            for item in hist.get("items", []):
                try:
                    ts = dt.datetime.fromisoformat(item.get("published_at", "").replace("Z", "+00:00"))
                    if ts >= cutoff:
                        recent_titles.append(item.get("topic", ""))
                except Exception:
                    recent_titles.append(item.get("topic", ""))
        except Exception:
            pass

    if custom_topic.strip():
        return {
            "mode": "custom_topic",
            "custom_topic": custom_topic.strip(),
            "candidates": [
                {
                    "source": "UserCustomTopic",
                    "title": custom_topic.strip(),
                    "url": "",
                    "summary": "Topik khusus yang diminta langsung oleh kreator.",
                    "heat": 100.0,
                }
            ],
        }

    with httpx.Client(timeout=20.0, follow_redirects=True) as client:
        raw = (
            _fetch_hn(client)
            + _fetch_github(client)
            + _fetch_hf(client)
            + _fetch_reddit(client)
            + _fetch_arxiv(client)
        )

    filtered: list[dict[str, Any]] = []
    seen_local: list[str] = list(recent_titles)
    for item in sorted(raw, key=lambda x: x["heat"], reverse=True):
        words = _norm_words(item["title"] + " " + item["summary"])
        if not (words & AI_KEYWORDS):
            continue
        if _is_duplicate(item["title"], seen_local):
            continue
        seen_local.append(item["title"])
        filtered.append(item)
        if len(filtered) >= 8:
            break

    return {
        "mode": "auto_trend_scan",
        "collected_total": len(raw),
        "candidates": filtered[:6],
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--work-dir", required=True)
    ap.add_argument("--history", default="history/published_topics.json")
    ap.add_argument("--custom-topic", default="")
    args = ap.parse_args()
    work = Path(args.work_dir)
    work.mkdir(parents=True, exist_ok=True)
    res = collect_trends(Path(args.history), custom_topic=args.custom_topic)
    out = work / "01b_ai_trends.json"
    out.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[trends] Selesai: {len(res.get('candidates', []))} kandidat tren terpilih -> {out}")


if __name__ == "__main__":
    main()
