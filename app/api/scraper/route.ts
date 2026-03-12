import { NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function POST() {
  try {
    // Run the Python scraper
    const { stdout, stderr } = await execAsync(
      'cd /workspace/scraper && python scraper.py',
      { timeout: 300000 } // 5 minute timeout
    )

    // Parse output to count new deals
    const match = stdout.match(/Total deals scraped: (\d+)/)
    const dealsAdded = match ? parseInt(match[1]) : 0

    return NextResponse.json({ 
      success: true, 
      message: `Scraped ${dealsAdded} deals`,
      dealsAdded 
    })
  } catch (error: any) {
    console.error('Scraper error:', error)
    
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
