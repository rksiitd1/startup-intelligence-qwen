import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database operations for funding deals
export async function getFundingDeals(filters?: {
  startDate?: string;
  endDate?: string;
  stage?: string;
  sector?: string;
  investor?: string;
  search?: string;
}) {
  let query = supabase.from('funding_deals').select('*')

  if (filters?.startDate) {
    query = query.gte('funding_date', filters.startDate)
  }
  if (filters?.endDate) {
    query = query.lte('funding_date', filters.endDate)
  }
  if (filters?.stage) {
    query = query.eq('funding_stage', filters.stage)
  }
  if (filters?.sector) {
    query = query.ilike('sector', `%${filters.sector}%`)
  }
  if (filters?.investor) {
    query = query.or(`investors.ilike.%${filters.investor}%,lead_investor.ilike.%${filters.investor}%`)
  }
  if (filters?.search) {
    query = query.or(
      `startup_name.ilike.%${filters.search}%,sector.ilike.%${filters.search}%,investors.ilike.%${filters.search}%`
    )
  }

  return query.order('funding_date', { ascending: false })
}

export async function insertFundingDeal(deal: any) {
  return supabase.from('funding_deals').insert(deal).select()
}

export async function checkDuplicate(startupName: string, amount: string, date: string | null) {
  const { data } = await supabase
    .from('funding_deals')
    .select('id')
    .eq('startup_name', startupName)
    .eq('funding_amount', amount)
    .eq('funding_date', date)
    .single()
  
  return !!data
}

// Scraper status operations
export async function getScraperStatus() {
  const { data, error } = await supabase
    .from('scraper_status')
    .select('*')
    .order('last_run', { ascending: false })
    .limit(1)
    .single()
  
  return { data, error }
}

export async function updateScraperStatus(status: {
  status: string;
  deals_added: number;
  error_message?: string | null;
}) {
  return supabase.from('scraper_status').insert({
    ...status,
    last_run: new Date().toISOString(),
  })
}

// Team member operations
export async function getTeamMembers() {
  return supabase.from('team_members').select('*')
}

export async function addTeamMember(email: string, role: string = 'member') {
  return supabase.from('team_members').insert({ email, role })
}

export async function deleteTeamMember(id: string) {
  return supabase.from('team_members').delete().eq('id', id)
}

// Email settings operations
export async function getEmailSettings() {
  const { data } = await supabase.from('email_settings').select('*').single()
  return data
}

export async function updateEmailSettings(settings: { provider: string; api_key: string; from_email: string }) {
  return supabase.from('email_settings').upsert({ id: 1, ...settings })
}
