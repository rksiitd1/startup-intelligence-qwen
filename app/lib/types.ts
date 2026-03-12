export interface FundingDeal {
  id?: string;
  startup_name: string;
  funding_amount: string;
  funding_stage: string;
  sector: string;
  subsector: string;
  business_model: string;
  investors: string;
  lead_investor: string;
  funding_date: string | null;
  article_url: string;
  scraped_at: string;
}

export interface ScraperStatus {
  id?: string;
  last_run: string | null;
  status: 'idle' | 'running' | 'success' | 'failed';
  deals_added: number;
  error_message: string | null;
}
