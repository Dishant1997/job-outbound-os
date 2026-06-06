from __future__ import annotations

import re
import unicodedata


def ascii_fold(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii")


def guess_email_from_name(full_name: str, mail_domain: str) -> str:
    """
    Common corporate pattern (unverified). Not suitable for cold outreach without verification.
    """
    name = ascii_fold(full_name.strip())
    parts = [p for p in re.split(r"[\s.]+", name) if p]
    if len(parts) < 2:
        local = parts[0].lower() if parts else "contact"
    else:
        first = parts[0].lower()
        last = parts[-1].lower()
        local = f"{first}.{last}"
    local = re.sub(r"[^a-z0-9._-]", "", local)
    domain = mail_domain.strip().lstrip("@").lower()
    if not domain:
        return ""
    return f"{local}@{domain}"
