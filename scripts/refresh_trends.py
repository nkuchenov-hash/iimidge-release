"""Refresh public fashion headline metadata; no article scraping or user data."""
import json
import re
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "trends.json"
SOURCES = {
    "Vogue": ("https://www.vogue.com/feed/rss", "vogue.com"),
    "GQ": ("https://www.gq.com/feed/rss", "gq.com"),
    "FashionUnited": ("https://fashionunited.com/rss-news", "fashionunited.com"),
}
def parse_date(value):
    try:
        try:
            d = parsedate_to_datetime(value)
        except (ValueError, TypeError):
            d = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return d.astimezone(timezone.utc) if d.tzinfo else None
    except (ValueError, TypeError, AttributeError, OverflowError):
        return None

def local(tag):
    return tag.rsplit("}", 1)[-1]

def field(node, *names):
    return next((" ".join("".join(c.itertext()).split()) for c in node if local(c.tag) in names), "")

def valid_link(link, domain):
    u = urllib.parse.urlsplit(link)
    return u.scheme == "https" and u.hostname in {domain, "www." + domain}

def parse_feed(data, source, domain, now):
    root = ET.fromstring(data)
    if local(root.tag) not in {"rss", "feed", "RDF"}:
        raise ValueError("Not a feed")
    articles = []
    for node in root.iter():
        if local(node.tag) not in {"item", "entry"}:
            continue
        title = field(node, "title")
        link = field(node, "link") or next((c.get("href", "") for c in node if local(c.tag) == "link" and c.get("rel", "alternate") == "alternate"), "")
        d = parse_date(field(node, "pubDate", "published", "updated", "date"))
        categories = " ".join(" ".join(c.itertext()) + " " + c.get("term", "") for c in node if local(c.tag) == "category")
        relevant = re.search(r"fashion|style|runway|collection|clothing|wear|outfit|trend|coat|jacket|denim|shoe|bag|knit|tailor|dress|trouser|boot", title + " " + categories + " " + urllib.parse.urlsplit(link).path, re.I)
        if title and valid_link(link, domain) and d and now - timedelta(days=30) <= d <= now + timedelta(hours=12) and relevant:
            articles.append({"source": source, "title": title[:180], "url": link, "published_at": d.isoformat()})
    return sorted({x["url"]: x for x in articles}.values(), key=lambda x: x["published_at"], reverse=True)[:12]

def main():
    now = datetime.now(timezone.utc)
    try:
        prior = json.loads(OUT.read_text())
    except (OSError, ValueError):
        prior = {"articles": []}
    articles, status = [], {}
    for source, (url, domain) in SOURCES.items():
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "IIMidge-Fashion-Headline-Reader/1.0"})
            with urllib.request.urlopen(request, timeout=20) as response:
                if not valid_link(response.geturl(), domain):
                    raise ValueError("Unexpected redirect")
                data = response.read(2_000_001)
                if len(data) > 2_000_000:
                    raise ValueError("Feed too large")
            found = parse_feed(data, source, domain, now)
            if not found:
                raise ValueError("No matching dated fashion articles")
            articles.extend(found)
            status[source] = {"status": "ok", "count": len(found)}
        except Exception as e:
            status[source] = {"status": "unavailable", "reason": type(e).__name__}
            for old in prior.get("articles", []):
                d = parse_date(old.get("published_at", ""))
                if old.get("source") == source and d and now - timedelta(days=30) <= d <= now and valid_link(old.get("url", ""), domain):
                    articles.append(old)
    output = {"checked_at": now.isoformat(), "sources": status, "articles": sorted(articles, key=lambda x: x["published_at"], reverse=True)}
    OUT.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(status))
if __name__ == "__main__":
    main()
