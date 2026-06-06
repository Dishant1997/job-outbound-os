from __future__ import annotations

from contact_discovery.email_guess import guess_email_from_name
from contact_discovery.http_fetch import fetch_html
from contact_discovery.linkedin_public import (
    LinkedInHit,
    extract_from_html,
    infer_title_from_context,
    slug_to_display_name,
)
from contact_discovery.models import ContactRow, DiscoveryResult
from contact_discovery.serpapi import fetch_linkedin_urls_serpapi
from contact_discovery.synthetic import synthetic_five


def discover(
    company: str,
    job_title: str,
    team: str | None,
    about_urls: list[str],
    mail_domain: str,
    use_serp: bool,
) -> DiscoveryResult:
    hits: list[ContactRow] = []
    seen_li: set[str] = set()

    for url in about_urls:
        html = fetch_html(url)
        if not html:
            continue
        for hit in extract_from_html(html):
            if hit.url.lower() in seen_li:
                continue
            seen_li.add(hit.url.lower())
            display = (
                hit.anchor_text
                if hit.anchor_text and hit.anchor_text != slug_to_display_name(hit.slug)
                else slug_to_display_name(hit.slug)
            )
            title = infer_title_from_context(hit, team or "")
            em = guess_email_from_name(display, mail_domain) if mail_domain else ""
            hits.append(
                ContactRow(
                    full_name=display,
                    title=title,
                    email=em,
                    email_status="pattern_guess" if em else "unknown",
                    linkedin_url=hit.url,
                    source="company_page",
                    confidence_note=f"LinkedIn URL found on public page {url}",
                ),
            )
            if len(hits) >= 5:
                break
        if len(hits) >= 5:
            break

    if use_serp and len(hits) < 5:
        for li_url in fetch_linkedin_urls_serpapi(company, job_title):
            if li_url.lower() in seen_li:
                continue
            seen_li.add(li_url.lower())
            slug = li_url.split("/in/")[-1].split("?")[0].rstrip("/")
            display = slug_to_display_name(slug)
            sh = LinkedInHit(url=li_url, slug=slug, anchor_text=display)
            title = infer_title_from_context(sh, team or "")
            em = guess_email_from_name(display, mail_domain) if mail_domain else ""
            hits.append(
                ContactRow(
                    full_name=display,
                    title=title,
                    email=em,
                    email_status="pattern_guess" if em else "unknown",
                    linkedin_url=li_url,
                    source="serpapi",
                    confidence_note="Public LinkedIn URL from web search results (SerpAPI)",
                ),
            )
            if len(hits) >= 5:
                break

    if len(hits) < 5:
        for s in synthetic_five(company, job_title, team, mail_domain):
            if len(hits) >= 5:
                break
            if any(x.full_name == s.full_name for x in hits):
                continue
            hits.append(s)

    return DiscoveryResult(
        company=company,
        job_title=job_title,
        team=team,
        contacts=hits[:5],
    )
