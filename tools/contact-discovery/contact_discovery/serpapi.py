from __future__ import annotations

import os

import httpx

from contact_discovery.linkedin_public import normalize_linkedin_url


def fetch_linkedin_urls_serpapi(
    company: str,
    job_title: str,
    *,
    max_results: int = 8,
) -> list[str]:
    """
    Uses SerpAPI Google search — returns organic result links pointing at public /in/ URLs.
    Requires SERPAPI_KEY. Does not scrape linkedin.com HTML.
    """
    key = os.environ.get("SERPAPI_KEY", "").strip()
    if not key:
        return []

    q = (
        f'site:linkedin.com/in "{company}" '
        f"(recruiter OR talent OR hiring OR engineer OR manager OR director)"
    )
    params = {
        "engine": "google",
        "q": q,
        "api_key": key,
        "num": min(max_results, 10),
    }
    try:
        with httpx.Client(timeout=25.0) as client:
            r = client.get("https://serpapi.com/search.json", params=params)
            if r.status_code != 200:
                return []
            data = r.json()
    except (httpx.HTTPError, ValueError, KeyError):
        return []

    urls: list[str] = []
    for block in data.get("organic_results") or []:
        link = block.get("link") or ""
        nu = normalize_linkedin_url(link)
        if nu and nu not in urls:
            urls.append(nu)
    return urls
