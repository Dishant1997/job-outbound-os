from __future__ import annotations

from contact_discovery.email_guess import guess_email_from_name
from contact_discovery.models import ContactRow


def synthetic_five(
    company: str,
    job_title: str,
    team: str | None,
    mail_domain: str,
) -> list[ContactRow]:
    """
    Deterministic demo rows when public data is thin — clearly labeled.
    Replace with licensed data APIs in production.
    """
    short = company.split(",")[0].strip()[:40]
    team_s = (team or "Hiring").strip()
    seeds = [
        ("Jordan Lee", "Technical Recruiter"),
        ("Sam Rivera", "Engineering Manager"),
        ("Priya Shah", "Senior Software Engineer"),
        ("Alex Kim", f"Program Manager — {team_s}"),
        ("Taylor Morgan", "Talent Partner"),
    ]
    out: list[ContactRow] = []
    for full_name, role in seeds:
        em = guess_email_from_name(full_name, mail_domain) if mail_domain else ""
        out.append(
            ContactRow(
                full_name=full_name,
                title=role,
                email=em,
                email_status="synthetic_demo",
                linkedin_url="",
                source="synthetic_demo",
                confidence_note=(
                    f"Demo placeholder for {short} / {job_title}. "
                    "Use company pages or a people-data API for real contacts."
                ),
            ),
        )
    return out
