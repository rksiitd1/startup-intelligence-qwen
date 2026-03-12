#!/usr/bin/env python3
"""
Indian Startup Funding Tracker Scraper
Scrapes funding data from Inc42's weekly "Funding Galore" articles
"""

import requests
from bs4 import BeautifulSoup
import pandas as pd
import re
from datetime import datetime, timedelta
from typing import List, Dict, Optional
import time
import random

BASE_URL = "https://inc42.com"
TAG_URL = "https://inc42.com/tag/funding-galore/"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
    "Accept-Encoding": "gzip, deflate",
    "Connection": "keep-alive",
}


def get_article_links() -> List[str]:
    """Fetch all Funding Galore article links from the tag page"""
    try:
        response = requests.get(TAG_URL, headers=HEADERS, timeout=30)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Find all article links that match the pattern /buzz/...
        links = []
        for link in soup.find_all('a', href=True):
            href = link['href']
            if '/buzz/' in href and href.startswith(BASE_URL):
                # Avoid duplicate URLs (some appear multiple times on the page)
                if href not in links:
                    links.append(href)
        
        return links
    except Exception as e:
        print(f"Error fetching article links: {e}")
        return []


def parse_date(date_str: str) -> Optional[datetime]:
    """Parse date string from the table"""
    if not date_str:
        return None
    
    # Try various date formats
    formats = [
        "%d %b %Y",  # 28 Jan 2026
        "%B %d, %Y",  # January 28, 2026
        "%d-%m-%Y",  # 28-01-2026
        "%Y-%m-%d",  # 2026-01-28
    ]
    
    for fmt in formats:
        try:
            return datetime.strptime(date_str.strip(), fmt)
        except ValueError:
            continue
    
    return None


def scrape_article(url: str) -> List[Dict]:
    """Scrape funding data from a single article"""
    deals = []
    
    try:
        # Add random delay to avoid rate limiting
        time.sleep(random.uniform(1, 3))
        
        response = requests.get(url, headers=HEADERS, timeout=30)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        tables = soup.find_all('table')
        
        if not tables:
            print(f"No tables found in {url}")
            return deals
        
        # The first table is usually the funding table
        funding_table = tables[0]
        rows = funding_table.find_all('tr')
        
        if not rows:
            print(f"No rows found in table at {url}")
            return deals
        
        # Check if first row is header (starts with "Date")
        first_row_cells = [c.get_text(strip=True) for c in rows[0].find_all(['td', 'th'])]
        has_header = first_row_cells and first_row_cells[0] == 'Date'
        
        # Process each row
        for i, row in enumerate(rows):
            try:
                cells = row.find_all(['td', 'th'])
                if len(cells) < 6:
                    continue
                    
                cell_texts = [c.get_text(strip=True) for c in cells]
                
                # Skip header row
                if has_header and i == 0:
                    continue
                
                # Map cells to fields based on expected column order:
                # Date, Name, Sector, Subsector, Business Model, Funding Round Size, 
                # Funding Round Type, Investors, Lead Investor
                date_str = cell_texts[0] if len(cell_texts) > 0 else ''
                name = cell_texts[1] if len(cell_texts) > 1 else ''
                sector = cell_texts[2] if len(cell_texts) > 2 else ''
                subsector = cell_texts[3] if len(cell_texts) > 3 else ''
                business_model = cell_texts[4] if len(cell_texts) > 4 else ''
                amount = cell_texts[5] if len(cell_texts) > 5 else ''
                stage = cell_texts[6] if len(cell_texts) > 6 else ''
                investors = cell_texts[7] if len(cell_texts) > 7 else ''
                lead_investor = cell_texts[8] if len(cell_texts) > 8 else ''
                
                # Skip if no valid name
                if not name or name.lower() == 'name':
                    continue
                
                # Parse date
                funding_date = parse_date(date_str)
                
                # Skip if date before Jan 2026
                if funding_date and funding_date < datetime(2026, 1, 1):
                    continue
                
                deal = {
                    'startup_name': name,
                    'funding_amount': amount,
                    'funding_stage': stage,
                    'sector': sector,
                    'subsector': subsector,
                    'business_model': business_model,
                    'investors': investors,
                    'lead_investor': lead_investor,
                    'funding_date': funding_date.isoformat() if funding_date else None,
                    'article_url': url,
                    'scraped_at': datetime.now().isoformat(),
                }
                
                deals.append(deal)
                
            except Exception as e:
                print(f"Error processing row: {e}")
                continue
        
        print(f"Found {len(deals)} deals in {url}")
        
    except Exception as e:
        print(f"Error scraping {url}: {e}")
    
    return deals


def deduplicate_deals(deals: List[Dict], existing_deals: List[Dict]) -> List[Dict]:
    """Remove duplicate deals based on startup name, amount, and date"""
    existing_keys = set()
    for deal in existing_deals:
        key = f"{deal.get('startup_name', '')}|{deal.get('funding_amount', '')}|{deal.get('funding_date', '')}"
        existing_keys.add(key)
    
    new_deals = []
    for deal in deals:
        key = f"{deal.get('startup_name', '')}|{deal.get('funding_amount', '')}|{deal.get('funding_date', '')}"
        if key not in existing_keys:
            new_deals.append(deal)
    
    return new_deals


def main(backfill: bool = False, limit: Optional[int] = None):
    """Main scraper function"""
    print("Starting scraper...")
    print(f"Backfill mode: {backfill}")
    
    # Get all article links
    article_links = get_article_links()
    
    if not article_links:
        print("No articles found!")
        return []
    
    print(f"Found {len(article_links)} articles")
    
    # Filter articles from Jan 2026 onwards based on URL date or scrape to check
    # For backfill, we process all; otherwise, just the latest
    if not backfill:
        article_links = article_links[:1]  # Only latest article
        print(f"Processing only latest article: {article_links[0]}")
    
    if limit:
        article_links = article_links[:limit]
    
    all_deals = []
    for i, url in enumerate(article_links):
        print(f"\n[{i+1}/{len(article_links)}] Scraping: {url}")
        deals = scrape_article(url)
        all_deals.extend(deals)
        
        # Rate limiting - be respectful to the server
        if i < len(article_links) - 1:
            time.sleep(random.uniform(2, 5))
    
    print(f"\nTotal deals scraped: {len(all_deals)}")
    return all_deals


if __name__ == "__main__":
    import sys
    
    backfill = "--backfill" in sys.argv
    limit = None
    for arg in sys.argv:
        if arg.startswith("--limit="):
            limit = int(arg.split("=")[1])
    
    deals = main(backfill=backfill, limit=limit)
    
    if deals:
        # Save to CSV for testing
        df = pd.DataFrame(deals)
        df.to_csv("scraped_deals.csv", index=False)
        print(f"\nSaved {len(deals)} deals to scraped_deals.csv")
        
        # Print summary
        print("\n=== Summary ===")
        print(f"Total deals: {len(deals)}")
        if 'funding_stage' in df.columns:
            print("\nBy Stage:")
            print(df['funding_stage'].value_counts())
        if 'sector' in df.columns:
            print("\nBy Sector:")
            print(df['sector'].value_counts().head(10))
