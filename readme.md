# 🚀 Indian Startup Funding Tracker

A full-stack web application for tracking Indian startup funding data from Inc42's weekly "Funding Galore" articles.

## Features

- **Automated Scraping**: Weekly scraping of Inc42's Funding Galore articles (replicates logic from https://github.com/rksiitd1/fund-news/blob/main/scraper.py)
- **Backfill Support**: Captures all data from January 2026 onwards
- **Dashboard**: Clean, searchable interface with filters and sorting
- **Export**: Download data as CSV or Excel (.xlsx)
- **Email Alerts**: Notifications when new data is scraped (Resend/SendGrid support)
- **Team Access**: Supabase Auth with admin/member roles
- **Duplicate Prevention**: Smart deduplication based on startup name, amount, and date
- **Anti-Scraping Handling**: Retries, delays, and proper user-agent headers

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 + Tailwind CSS |
| Backend | Next.js API Routes |
| Database | Supabase (PostgreSQL) |
| Scraper | Python (BeautifulSoup, requests, pandas) |
| Auth | Supabase Auth |
| Email | Resend / SendGrid |
| Scheduling | GitHub Actions cron |

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ 
- Python 3.8+
- Supabase account (free tier works)
- Git

### 2. Database Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor in your Supabase dashboard
3. Copy and run the entire contents of `supabase_schema.sql`
4. Note your project URL and API keys (Settings → API)

### 3. Environment Variables

Create `.env.local` in the `/app` directory:

```bash
cd app
cp .env.local.example .env.local
```

Edit `.env.local` with your credentials:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Email Provider (optional - for notifications)
RESEND_API_KEY=re_xxxxxxxxxxxxx

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Install Dependencies

**Node.js:**
```bash
cd app
npm install
```

**Python:**
```bash
cd scraper
pip install requests beautifulsoup4 pandas
```

### 5. Run Development Server

```bash
cd app
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 6. First-Time Setup

1. Visit `/auth` to create your admin account
2. After signing up, manually add yourself as an admin in Supabase:
   - Go to Supabase Dashboard → Table Editor → `team_members`
   - Add a new row with your email and role = `admin`
3. Navigate to `/app` to access the dashboard

## Usage

### Manual Scraper Run

Click **"Run Scraper Now"** button on the dashboard to trigger scraping immediately.

### Automatic Weekly Scraping

The GitHub Actions workflow runs every Monday at 9 AM UTC. To set up:

1. Push code to GitHub
2. Go to repository Settings → Secrets and variables → Actions
3. Add secret: `APP_URL` = your deployed app URL (e.g., `https://your-app.vercel.app`)
4. The workflow will automatically trigger weekly

To manually trigger: Go to Actions → "Weekly Scraper" → "Run workflow"

### Admin Panel

Access `/admin` (admin only) to:
- Add/remove team members
- Configure email notifications (Resend or SendGrid)
- Manage API keys

### Email Notifications

When new deals are scraped, team members receive an email digest with:
- Summary of new deals added
- HTML table with startup details
- Link to view dashboard

Configure in Admin panel:
1. Choose provider (Resend recommended)
2. Enter API key
3. Set from email (must be verified domain for Resend)

## Project Structure

```
/workspace
├── app/                        # Next.js application
│   ├── api/                    # API routes
│   │   ├── deals/             # GET /api/deals
│   │   ├── scraper/           # POST /api/scraper, GET /api/scraper/status
│   │   └── admin/             # Team & email settings APIs
│   ├── app/                   # Pages
│   │   ├── auth/             # Login/signup page
│   │   ├── admin/            # Admin panel
│   │   ├── layout.tsx
│   │   └── page.tsx          # Main dashboard
│   ├── lib/                  # Utilities
│   │   ├── database.ts       # Supabase client & DB ops
│   │   ├── auth.ts           # Auth helpers
│   │   └── types.ts          # TypeScript interfaces
│   ├── .env.local.example
│   └── package.json
├── scraper/                   # Python scraper
│   ├── scraper.py            # Main scraping logic
│   └── scraped_deals.csv     # Output file
├── .github/workflows/
│   └── scraper.yml           # Weekly cron job
├── supabase_schema.sql       # Database schema
└── readme.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/deals` | Returns all funding deals |
| POST | `/api/scraper` | Triggers scraper |
| GET | `/api/scraper/status` | Gets last scraper run status |
| GET | `/api/admin/team` | Lists team members |
| POST | `/api/admin/team` | Adds team member |
| DELETE | `/api/admin/team?id=` | Removes team member |
| GET | `/api/admin/email` | Gets email settings |
| POST | `/api/admin/email` | Updates email settings |

## Database Schema

### Tables

- **funding_deals**: All funding records
  - Unique constraint on (startup_name, funding_amount, funding_date)
  
- **scraper_status**: Tracks scraper execution history
  
- **team_members**: User emails and roles (admin/member)

- **email_settings**: Email provider configuration

### Indexes

Optimized queries for:
- Date range filtering
- Stage filtering
- Sector filtering
- Startup name search

## Data Flow

1. **Scraper Triggered** (manual or cron)
2. **Fetch Articles** from inc42.com/tag/funding-galore/
3. **Parse Tables** extracting deal data
4. **Filter by Date** (Jan 2026 onwards only)
5. **Deduplicate** against existing records
6. **Insert New Deals** into Supabase
7. **Send Emails** if new deals found
8. **Update Status** in scraper_status table

## Troubleshooting

### Scraper not working
- Ensure Python dependencies installed: `pip install requests beautifulsoup4 pandas`
- Check if Inc42 website is accessible
- Verify scraper path in `/api/scraper/route.ts`
- Check server logs for Python execution errors

### No data showing
- Run scraper manually first via "Run Scraper Now" button
- Check Supabase connection in environment variables
- Verify database tables exist (run schema SQL)

### Auth issues
- Ensure Supabase project is active
- Check anon key and service role key are correct
- Verify RLS policies are set up correctly

### Email not sending
- Verify API key is correct for chosen provider
- For Resend: ensure from email domain is verified
- Check team_members table has emails

### Deployment issues
- **Vercel**: Add environment variables in project settings; note that Python execution may require a separate service
- **Railway/Render**: Use their environment variable UI; these platforms support Python better
- Consider running scraper as separate service (e.g., GitHub Actions, cron job on VPS)

## Deployment Recommendations

### Option 1: Vercel + External Scraper
- Deploy Next.js app to Vercel
- Run scraper via GitHub Actions (already configured)
- Actions calls deployed API endpoint

### Option 2: Railway/Render (Full Stack)
- Deploy entire app including Python runtime
- Single deployment handles everything
- Better for scraper execution

### Option 3: Separate Services
- Frontend: Vercel/Netlify
- API/Scraper: Railway/Heroku/AWS Lambda
- Database: Supabase

## License

MIT

## Credits

Scraper logic replicates: https://github.com/rksiitd1/fund-news/blob/main/scraper.py
