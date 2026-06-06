# Contact discovery (Python)

CLI helper to **propose** up to five outbound contacts from **public** signals: company web pages (team/careers/about) and optionally **SerpAPI** web search results.

## What this does *not* do

- **No scraping of `linkedin.com`** (login walls, robots, and LinkedIn’s Terms of Use prohibit automated harvesting of profile data).
- **No guarantee of valid personal emails.** Pattern guesses (`first.last@domain`) are **unverified**; use only where compliant with law and your outreach policy.

## What it does

1. Optionally fetches **URLs you provide** (e.g. company careers / leadership / team pages) and collects **public `linkedin.com/in/...` links** plus anchor text when present.
2. Optionally calls **SerpAPI** (if `SERPAPI_KEY` is set) to find additional public LinkedIn URLs from search snippets (still third-party pages, not scraping LinkedIn HTML).
3. Guesses **candidate emails** from name + mail domain (override with `--mail-domain`).
4. Fills remaining slots with **clearly labeled synthetic rows** so you always get five rows for testing pipelines—**replace in production** with a licensed people-data API (Apollo, PDL, etc.).

## Setup

```bash
cd tools/contact-discovery
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Usage

```bash
python discover_contacts.py \
  --company "Acme Corp" \
  --job-title "Senior Backend Engineer" \
  --team "Platform" \
  --about-url "https://careers.example.com/team" \
  --mail-domain "example.com" \
  --out contacts.json
```

Optional:

```bash
export SERPAPI_KEY="..."   # https://serpapi.com — optional
```

## Output

Writes JSON with `contacts[]`: `full_name`, `title`, `email`, `email_status`, `linkedin_url`, `source`, `confidence_note`.

## Production

For real email verification and LinkedIn-compliant enrichment, integrate **official** vendors (Sales Navigator API where licensed, Clearbit, Apollo, etc.) and your own consent/opt-in flows.
