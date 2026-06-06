from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class ContactRow:
    full_name: str
    title: str
    email: str = ""
    email_status: str = ""
    linkedin_url: str = ""
    source: str = ""
    confidence_note: str = ""


@dataclass
class DiscoveryResult:
    company: str
    job_title: str
    team: str | None = None
    contacts: list[ContactRow] = field(default_factory=list)
