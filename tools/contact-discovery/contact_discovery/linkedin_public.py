from __future__ import annotations

import re
from dataclasses import dataclass
from urllib.parse import unquote

from bs4 import BeautifulSoup

LINKEDIN_IN_RE = re.compile(
    r"https?://(?:[\w-]+\.)?linkedin\.com/in/(?P<slug>[a-zA-Z0-9_-]+)/?",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class LinkedInHit:
    url: str
    slug: str
    anchor_text: str


def normalize_linkedin_url(url: str) -> str | None:
    m = LINKEDIN_IN_RE.search(url)
    if not m:
        return None
    slug = m.group("slug")
    return f"https://www.linkedin.com/in/{slug}/"


def slug_to_display_name(slug: str) -> str:
    parts = slug.replace("_", "-").split("-")
    return " ".join(p.capitalize() for p in parts if p)


def extract_from_html(html: str) -> list[LinkedInHit]:
    soup = BeautifulSoup(html, "html.parser")
    seen: set[str] = set()
    out: list[LinkedInHit] = []

    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if href.startswith("/"):
            # skip relative non-linkedin
            continue
        href = unquote(href)
        m = LINKEDIN_IN_RE.search(href)
        if not m:
            continue
        slug = m.group("slug")
        canonical = f"https://www.linkedin.com/in/{slug}/"
        if canonical.lower() in seen:
            continue
        seen.add(canonical.lower())
        text = (a.get_text() or "").strip()
        if len(text) > 120:
            text = text[:117] + "..."
        out.append(
            LinkedInHit(
                url=canonical,
                slug=slug,
                anchor_text=text or slug_to_display_name(slug),
            ),
        )

    # Raw regex pass for JSON-in-script or malformed HTML
    for m in LINKEDIN_IN_RE.finditer(html):
        slug = m.group("slug")
        canonical = f"https://www.linkedin.com/in/{slug}/"
        if canonical.lower() in seen:
            continue
        seen.add(canonical.lower())
        out.append(
            LinkedInHit(
                url=canonical,
                slug=slug,
                anchor_text=slug_to_display_name(slug),
            ),
        )

    return out


def infer_title_from_context(hit: LinkedInHit, job_team_hint: str) -> str:
    t = hit.anchor_text
    low = t.lower()
    if any(
        k in low
        for k in ("recruit", "talent", "hr ", "people ", "human resources")
    ):
        return "Talent / Recruiting"
    if any(k in low for k in ("engineer", "developer", "software", "swe")):
        return "Engineering"
    if "manager" in low or "director" in low or "vp" in low:
        return "Leadership"
    if job_team_hint:
        return f"Contact ({job_team_hint})"
    return "Professional contact"
