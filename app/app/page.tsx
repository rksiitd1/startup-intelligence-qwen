'use client'

import { useState, useEffect } from 'react'
import { supabase, signOut, isAdmin } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import { FundingDeal, ScraperStatus } from '@/lib/types'
import * as XLSX from 'xlsx'
import Papa from 'papaparse'

export default function Dashboard() {
  const [deals, setDeals] = useState<FundingDeal[]>([])
  const [loading, setLoading] = useState(true)
  const [scraperRunning, setScraperRunning] = useState(false)
  const [scraperStatus, setScraperStatus] = useState<ScraperStatus | null>(null)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const router = useRouter()
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStage, setSelectedStage] = useState('')
  const [selectedSector, setSelectedSector] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    checkAuth()
    fetchDeals()
    fetchScraperStatus()
  }, [])

  async function checkAuth() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      router.push('/auth')
      return
    }
    
    const admin = await isAdmin()
    setIsAdminUser(admin)
  }

  async function fetchDeals() {
    try {
      const res = await fetch('/api/deals')
      const data = await res.json()
      setDeals(data.deals || [])
    } catch (error) {
      console.error('Error fetching deals:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchScraperStatus() {
    try {
      const res = await fetch('/api/scraper/status')
      const data = await res.json()
      setScraperStatus(data.status)
    } catch (error) {
      console.error('Error fetching scraper status:', error)
    }
  }

  async function runScraper() {
    setScraperRunning(true)
    try {
      const res = await fetch('/api/scraper', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        alert(`Successfully scraped ${data.dealsAdded} deals!`)
        fetchDeals()
        fetchScraperStatus()
      } else {
        alert('Scraper failed: ' + data.error)
      }
    } catch (error) {
      alert('Error running scraper')
    } finally {
      setScraperRunning(false)
    }
  }

  async function handleSignOut() {
    await signOut()
    router.push('/auth')
  }

  function exportToCSV() {
    const csv = Papa.unparse(filteredDeals.map(d => ({
      'Startup Name': d.startup_name,
      'Amount': d.funding_amount,
      'Stage': d.funding_stage,
      'Sector': d.sector,
      'Subsector': d.subsector,
      'Business Model': d.business_model,
      'Investors': d.investors,
      'Lead Investor': d.lead_investor,
      'Date': d.funding_date,
      'Article URL': d.article_url,
    })))
    
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `funding-deals-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  function exportToExcel() {
    const ws = XLSX.utils.json_to_sheet(filteredDeals.map(d => ({
      'Startup Name': d.startup_name,
      'Amount': d.funding_amount,
      'Stage': d.funding_stage,
      'Sector': d.sector,
      'Subsector': d.subsector,
      'Business Model': d.business_model,
      'Investors': d.investors,
      'Lead Investor': d.lead_investor,
      'Date': d.funding_date,
      'Article URL': d.article_url,
    })))
    
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Funding Deals')
    XLSX.writeFile(wb, `funding-deals-${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  const filteredDeals = deals.filter(deal => {
    if (searchTerm && !Object.values(deal).some(v => 
      String(v).toLowerCase().includes(searchTerm.toLowerCase())
    )) return false
    if (selectedStage && deal.funding_stage !== selectedStage) return false
    if (selectedSector && !deal.sector.toLowerCase().includes(selectedSector.toLowerCase())) return false
    if (startDate && deal.funding_date && deal.funding_date < startDate) return false
    if (endDate && deal.funding_date && deal.funding_date > endDate) return false
    return true
  })

  const stages = [...new Set(deals.map(d => d.funding_stage))].filter(Boolean)
  const sectors = [...new Set(deals.map(d => d.sector))].filter(Boolean)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              🚀 Indian Startup Funding Tracker
            </h1>
            <p className="text-gray-500 mt-1">Track weekly funding data from Inc42</p>
          </div>
          <div className="flex gap-4 items-center">
            <button
              onClick={runScraper}
              disabled={scraperRunning}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
            >
              {scraperRunning ? 'Running...' : 'Run Scraper Now'}
            </button>
            <button
              onClick={exportToCSV}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Export CSV
            </button>
            <button
              onClick={exportToExcel}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              Export Excel
            </button>
            {isAdminUser && (
              <button
                onClick={() => router.push('/admin')}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
              >
                Admin
              </button>
            )}
            <button
              onClick={handleSignOut}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Scraper Status */}
        {scraperStatus && (
          <div className="bg-white p-4 rounded-lg shadow mb-8">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-gray-500">Last Run: </span>
                <span className="font-medium">
                  {scraperStatus.last_run 
                    ? new Date(scraperStatus.last_run).toLocaleString() 
                    : 'Never'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">Status: </span>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  scraperStatus.status === 'success' ? 'bg-green-100 text-green-800' :
                  scraperStatus.status === 'running' ? 'bg-blue-100 text-blue-800' :
                  scraperStatus.status === 'failed' ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {scraperStatus.status}
                </span>
                {scraperStatus.deals_added > 0 && (
                  <span className="text-sm text-gray-500">
                    (+{scraperStatus.deals_added} deals)
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm text-gray-500">Total Deals</div>
            <div className="text-2xl font-bold">{deals.length}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm text-gray-500">This Week</div>
            <div className="text-2xl font-bold">
              {deals.filter(d => {
                const weekAgo = new Date()
                weekAgo.setDate(weekAgo.getDate() - 7)
                return d.funding_date && new Date(d.funding_date) >= weekAgo
              }).length}
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm text-gray-500">Total Amount</div>
            <div className="text-2xl font-bold">
              ${deals.reduce((sum, d) => {
                const match = d.funding_amount.match(/\$?([\d.]+)\s*(Mn|Bn)?/i)
                if (!match) return sum
                const amount = parseFloat(match[1])
                const unit = match[2]?.toLowerCase()
                return sum + (unit === 'bn' ? amount * 1000 : amount)
              }, 0).toFixed(1)} Mn
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm text-gray-500">Sectors</div>
            <div className="text-2xl font-bold">{sectors.length}</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="grid grid-cols-5 gap-4">
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border rounded-lg px-4 py-2"
            />
            <select
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value)}
              className="border rounded-lg px-4 py-2"
            >
              <option value="">All Stages</option>
              {stages.map(stage => (
                <option key={stage} value={stage}>{stage}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Filter by sector..."
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="border rounded-lg px-4 py-2"
            />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border rounded-lg px-4 py-2"
              placeholder="From"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border rounded-lg px-4 py-2"
              placeholder="To"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Startup
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Stage
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sector
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Investors
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredDeals.map((deal, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {deal.funding_date ? new Date(deal.funding_date).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{deal.startup_name}</div>
                    <div className="text-sm text-gray-500">{deal.subsector}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {deal.funding_amount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      {deal.funding_stage}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {deal.sector}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                    {deal.investors}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredDeals.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No deals found matching your filters
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
