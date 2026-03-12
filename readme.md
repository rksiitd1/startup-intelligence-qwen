🚀 Prompt: Indian Startup Funding Tracker Web App
Overview
Build a full-stack web application for a small team that automatically tracks and displays Indian startup funding data scraped from Inc42's weekly "Funding Galore" articles (published at https://inc42.com/tag/funding-galore/). All data from January 2026 onwards must be captured and preserved.

Scraping Logic
The scraper must replicate the logic from https://github.com/rksiitd1/fund-news/blob/main/scraper.py exactly:

Visit https://inc42.com/tag/funding-galore/ and detect the latest weekly article link
Scrape the article page to extract a structured table of funding deals
For each deal, extract:

Startup name
Funding amount
Funding stage (Seed, Series A, Series B, etc.)
Sector / Industry
Investor names
Date of funding


Store all extracted records in a Supabase database, avoiding duplicates
Backfill and preserve all articles from January 2026 onwards


Scraper Trigger

Automatic: Run every week via a scheduled cron job (e.g. every Monday morning)
Manual override: A "Run Scraper Now" button in the app UI that triggers it on demand
Show last-run timestamp and status (success / failed / in-progress) in the UI


Dashboard (Frontend)
A clean, searchable data table showing all funding deals with:

Filters: Date range, Funding stage, Sector/Industry, Investor name
Columns: Startup name, Amount, Stage, Sector, Investors, Date
Search bar: Full-text search across all fields
Sorting: Click any column header to sort
Export button: Download filtered/full data as CSV or Excel (.xlsx)


Alerts & Notifications

When new funding data is scraped, send an email digest to all team members
Email should include a summary table of new deals added in that run
Use a service like Resend, SendGrid, or Nodemailer
Team member emails should be configurable in an admin settings page


Auth & Access

Simple team login (email + password) — no public access
Use Supabase Auth or NextAuth
Admin role can manage team members and email settings


Tech Stack (Recommended)
LayerSuggestionFrontendNext.js + Tailwind CSSBackend/APINext.js API routes or FastAPIScraperPython (BeautifulSoup / Playwright)DatabaseSupabase (PostgreSQL)AuthSupabase AuthSchedulerGitHub Actions cron / Vercel Cron / RailwayEmailResend or SendGridExportxlsx or papaparse library

Key Constraints

Must handle Inc42's anti-scraping gracefully (retries, delays, user-agent headers)
New weekly articles must be auto-detected — no hardcoded URLs
No duplicate entries in the database
Data from Jan 2026 must be backfilled on first setup
