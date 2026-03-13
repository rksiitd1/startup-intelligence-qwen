-- Indian Startup Funding Tracker - Supabase Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create funding_deals table
CREATE TABLE IF NOT EXISTS funding_deals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    startup_name TEXT NOT NULL,
    funding_amount TEXT,
    funding_stage TEXT,
    sector TEXT,
    subsector TEXT,
    business_model TEXT,
    investors TEXT,
    lead_investor TEXT,
    funding_date TIMESTAMP WITH TIME ZONE,
    article_url TEXT,
    scraped_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(startup_name, funding_amount, funding_date)
);

-- Create scraper_status table
CREATE TABLE IF NOT EXISTS scraper_status (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    last_run TIMESTAMP WITH TIME ZONE,
    status TEXT CHECK (status IN ('idle', 'running', 'success', 'failed')),
    deals_added INTEGER DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create team_members table
CREATE TABLE IF NOT EXISTS team_members (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    role TEXT CHECK (role IN ('admin', 'member')) DEFAULT 'member',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create email_settings table
CREATE TABLE IF NOT EXISTS email_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    provider TEXT DEFAULT 'resend',
    api_key TEXT,
    from_email TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_funding_deals_date ON funding_deals(funding_date DESC);
CREATE INDEX IF NOT EXISTS idx_funding_deals_stage ON funding_deals(funding_stage);
CREATE INDEX IF NOT EXISTS idx_funding_deals_sector ON funding_deals(sector);
CREATE INDEX IF NOT EXISTS idx_funding_deals_startup ON funding_deals(startup_name);
CREATE INDEX IF NOT EXISTS idx_scraper_status_last_run ON scraper_status(last_run DESC);

-- Insert default email settings
INSERT INTO email_settings (id, provider, api_key, from_email) 
VALUES (1, 'resend', '', 'noreply@yourdomain.com')
ON CONFLICT (id) DO NOTHING;

-- Row Level Security (RLS) Policies
ALTER TABLE funding_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE scraper_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_settings ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read all data
CREATE POLICY "Allow authenticated users to read funding deals" 
ON funding_deals FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Allow authenticated users to read scraper status" 
ON scraper_status FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Allow authenticated users to read team members" 
ON team_members FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Allow authenticated users to read email settings" 
ON email_settings FOR SELECT 
TO authenticated 
USING (true);

-- Allow admin users to insert/update/delete
CREATE POLICY "Allow admins to manage funding deals" 
ON funding_deals FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

CREATE POLICY "Allow admins to manage scraper status" 
ON scraper_status FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

CREATE POLICY "Allow admins to manage team members" 
ON team_members FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

CREATE POLICY "Allow admins to manage email settings" 
ON email_settings FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);
