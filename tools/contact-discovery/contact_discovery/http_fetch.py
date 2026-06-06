import httpx

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (compatible; JobOutboundContactBot/1.0; "
        "+https://example.com/bot; public-page fetch only)"
    ),
    "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


def fetch_html(url: str, timeout: float = 20.0) -> str | None:
    try:
        with httpx.Client(
            headers=DEFAULT_HEADERS,
            timeout=timeout,
            follow_redirects=True,
        ) as client:
            r = client.get(url)
            if r.status_code >= 400:
                return None
            return r.text
    except (httpx.HTTPError, OSError):
        return None
