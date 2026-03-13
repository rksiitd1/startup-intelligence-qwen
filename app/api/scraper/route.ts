import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exec } from 'child_process'
import { promisify } from 'util'
import * as fs from 'fs'
import * as path from 'path'

const execAsync = promisify(exec)

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

async function sendEmailNotification(deals: any[], emailSettings: any) {
  if (!emailSettings?.api_key || !emailSettings?.from_email) {
    console.log('Email settings not configured, skipping notification')
    return
  }

  const teamRes = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/admin/team`)
  const teamData = await teamRes.json()
  const members = teamData.members || []
  
  if (members.length === 0) return

  const recipientEmails = members.map((m: any) => m.email).join(',')

  // Create HTML table for deals
  const dealsTable = deals.map((deal: any) => `
    <tr>
      <td style="padding: 8px; border: 1px solid #ddd;">${deal.startup_name}</td>
      <td style="padding: 8px; border: 1px solid #ddd;">${deal.funding_amount}</td>
      <td style="padding: 8px; border: 1px solid #ddd;">${deal.funding_stage}</td>
      <td style="padding: 8px; border: 1px solid #ddd;">${deal.sector}</td>
      <td style="padding: 8px; border: 1px solid #ddd;">${deal.investors}</td>
    </tr>
  `).join('')

  const htmlContent = `
    <html>
      <body style="font-family: Arial, sans-serif;">
        <h2>🚀 New Funding Deals Alert</h2>
        <p>${deals.length} new funding deal(s) have been added to the tracker.</p>
        
        <h3>New Deals:</h3>
        <table style="border-collapse: collapse; width: 100%;">
          <thead>
            <tr style="background-color: #f3f4f6;">
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Startup</th>
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Amount</th>
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Stage</th>
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Sector</th>
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Investors</th>
            </tr>
          </thead>
          <tbody>
            ${dealsTable}
          </tbody>
        </table>
        
        <p style="margin-top: 20px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/app" 
             style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            View Dashboard
          </a>
        </p>
      </body>
    </html>
  `

  try {
    if (emailSettings.provider === 'resend') {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${emailSettings.api_key}`
        },
        body: JSON.stringify({
          from: emailSettings.from_email,
          to: recipientEmails,
          subject: `🚀 ${deals.length} New Funding Deal(s) Added`,
          html: htmlContent
        })
      })
    } else if (emailSettings.provider === 'sendgrid') {
      await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${emailSettings.api_key}`
        },
        body: JSON.stringify({
          personalizations: [{ to: members.map((m: any) => ({ email: m.email })) }],
          from: { email: emailSettings.from_email },
          subject: `🚀 ${deals.length} New Funding Deal(s) Added`,
          content: [{ type: 'text/html', value: htmlContent }]
        })
      })
    }
    console.log('Email notifications sent successfully')
  } catch (error) {
    console.error('Error sending email notifications:', error)
  }
}

export async function POST() {
  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    
    // Update status to running
    await supabase.from('scraper_status').insert({
      status: 'running',
      deals_added: 0,
      error_message: null,
      last_run: new Date().toISOString(),
    })
    
    // Run the Python scraper with backfill flag
    const scraperPath = path.join(process.cwd(), '..', 'scraper', 'scraper.py')
    const { stdout, stderr } = await execAsync(
      `cd ${path.dirname(scraperPath)} && python scraper.py --backfill`,
      { timeout: 300000, env: { ...process.env, PYTHONPATH: process.cwd() } }
    )
    
    // Parse output to count new deals
    const match = stdout.match(/Total deals scraped: (\d+)/)
    const dealsAdded = match ? parseInt(match[1]) : 0
    
    // Read the CSV file and insert into Supabase
    const csvPath = path.join(path.dirname(scraperPath), 'scraped_deals.csv')
    const newDeals = []
    
    if (fs.existsSync(csvPath)) {
      const csvContent = fs.readFileSync(csvPath, 'utf-8')
      const lines = csvContent.split('\n').slice(1) // Skip header
      
      let inserted = 0
      for (const line of lines) {
        if (!line.trim()) continue
        
        // Parse CSV line (handle quoted fields)
        const values = []
        let current = ''
        let inQuotes = false
        for (let i = 0; i < line.length; i++) {
          const char = line[i]
          if (char === '"') {
            inQuotes = !inQuotes
          } else if (char === ',' && !inQuotes) {
            values.push(current.replace(/^"|"$/g, '').replace(/""/g, '"'))
            current = ''
          } else {
            current += char
          }
        }
        values.push(current.replace(/^"|"$/g, '').replace(/""/g, '"'))
        
        if (values.length >= 9) {
          const deal = {
            startup_name: values[0] || '',
            funding_amount: values[1] || '',
            funding_stage: values[2] || '',
            sector: values[3] || '',
            subsector: values[4] || '',
            business_model: values[5] || '',
            investors: values[6] || '',
            lead_investor: values[7] || '',
            funding_date: values[8] || null,
            article_url: values[9] || '',
            scraped_at: new Date().toISOString(),
          }
          
          // Check for duplicates before inserting
          const { data: existing } = await supabase
            .from('funding_deals')
            .select('id')
            .eq('startup_name', deal.startup_name)
            .eq('funding_amount', deal.funding_amount)
            .eq('funding_date', deal.funding_date)
            .single()
          
          if (!existing) {
            const { data: insertedDeal } = await supabase.from('funding_deals').insert(deal).select()
            if (insertedDeal && insertedDeal.length > 0) {
              newDeals.push(insertedDeal[0])
              inserted++
            }
          }
        }
      }
      
      // Update final status
      await supabase.from('scraper_status').insert({
        status: 'success',
        deals_added: inserted,
        error_message: null,
        last_run: new Date().toISOString(),
      })
      
      // Send email notifications if there are new deals
      if (inserted > 0) {
        const { data: emailSettings } = await supabase
          .from('email_settings')
          .select('*')
          .single()
        
        await sendEmailNotification(newDeals, emailSettings)
      }
      
      return NextResponse.json({ 
        success: true, 
        message: `Scraped ${dealsAdded} deals, inserted ${inserted} new records`,
        dealsAdded: inserted 
      })
    }
    
    return NextResponse.json({ 
      success: true, 
      message: `Scraped ${dealsAdded} deals`,
      dealsAdded 
    })
  } catch (error: any) {
    console.error('Scraper error:', error)
    
    // Update status to failed
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    await supabase.from('scraper_status').insert({
      status: 'failed',
      deals_added: 0,
      error_message: error.message,
      last_run: new Date().toISOString(),
    })
    
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
