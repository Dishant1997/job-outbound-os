#!/usr/bin/env python3
"""CLI: discover up to five contacts from public pages + optional SerpAPI (see README)."""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict
from pathlib import Path

from contact_discovery.pipeline import discover


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Find LinkedIn URLs on public company pages; guess emails; optional SerpAPI.",
    )
    parser.add_argument("--company", required=True, help="Company name")
    parser.add_argument("--job-title", required=True, help="Job posting title")
    parser.add_argument("--team", default=None, help="Team or org (optional context)")
    parser.add_argument(
        "--about-url",
        action="append",
        dest="about_urls",
        default=[],
        help="Public page URL to fetch (repeatable): careers, leadership, team, etc.",
    )
    parser.add_argument(
        "--mail-domain",
        default="",
        help="Corporate mail domain for pattern guesses, e.g. acme.com",
    )
    parser.add_argument(
        "--serp",
        action="store_true",
        help="Use SerpAPI if SERPAPI_KEY is in the environment",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=None,
        help="Write JSON to this path (stdout if omitted)",
    )
    args = parser.parse_args()

    result = discover(
        company=args.company,
        job_title=args.job_title,
        team=args.team,
        about_urls=args.about_urls or [],
        mail_domain=args.mail_domain,
        use_serp=args.serp,
    )
    text = json.dumps(asdict(result), indent=2, ensure_ascii=False)
    if args.out:
        args.out.write_text(text, encoding="utf-8")
    else:
        print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
