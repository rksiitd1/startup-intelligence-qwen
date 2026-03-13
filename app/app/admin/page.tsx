'use client'

import { useState, useEffect } from 'react'
import { supabase, isAdmin } from '@/lib/auth'
import { useRouter } from 'next/navigation'

interface TeamMember {
  id: string
  email: string
  role: 'admin' | 'member'
}

interface EmailSettings {
  provider: string
  api_key: string
  from_email: string
}

export default function AdminPage() {
  const [loading, setLoading] = useState(true)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [emailSettings, setEmailSettings] = useState<EmailSettings>({
    provider: 'resend',
    api_key: '',
    from_email: ''
  })
  const [newEmail, setNewEmail] = useState('')
  const [newRole, setNewRole] = useState<'admin' | 'member'>('member')
  const router = useRouter()

  useEffect(() => {
    checkAuth()
  }, [])

  async function checkAuth() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      router.push('/auth')
      return
    }
    
    const admin = await isAdmin()
    if (!admin) {
      alert('Access denied. Admin only.')
      router.push('/app')
      return
    }
    setIsAdminUser(true)
    fetchTeamMembers()
    fetchEmailSettings()
  }

  async function fetchTeamMembers() {
    try {
      const res = await fetch('/api/admin/team')
      const data = await res.json()
      setTeamMembers(data.members || [])
    } catch (error) {
      console.error('Error fetching team members:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchEmailSettings() {
    try {
      const res = await fetch('/api/admin/email')
      const data = await res.json()
      if (data.settings) {
        setEmailSettings(data.settings)
      }
    } catch (error) {
      console.error('Error fetching email settings:', error)
    }
  }

  async function addTeamMember() {
    if (!newEmail) return
    
    try {
      const res = await fetch('/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newEmail, role: newRole })
      })
      
      if (res.ok) {
        setNewEmail('')
        fetchTeamMembers()
        alert('Team member added!')
      } else {
        const data = await res.json()
        alert('Error: ' + data.error)
      }
    } catch (error) {
      alert('Error adding team member')
    }
  }

  async function deleteTeamMember(id: string) {
    if (!confirm('Remove this team member?')) return
    
    try {
      const res = await fetch(`/api/admin/team?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchTeamMembers()
        alert('Team member removed!')
      }
    } catch (error) {
      alert('Error removing team member')
    }
  }

  async function saveEmailSettings() {
    try {
      const res = await fetch('/api/admin/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailSettings)
      })
      
      if (res.ok) {
        alert('Email settings saved!')
      } else {
        const data = await res.json()
        alert('Error: ' + data.error)
      }
    } catch (error) {
      alert('Error saving email settings')
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Settings</h1>
          <button
            onClick={() => router.push('/app')}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Back to Dashboard
          </button>
        </div>

        {/* Team Members */}
        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h2 className="text-xl font-semibold mb-4">Team Members</h2>
          
          <div className="flex gap-4 mb-4">
            <input
              type="email"
              placeholder="Email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="flex-1 border rounded-lg px-4 py-2"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as 'admin' | 'member')}
              className="border rounded-lg px-4 py-2"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <button
              onClick={addTeamMember}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Add Member
            </button>
          </div>

          <table className="min-w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Email</th>
                <th className="text-left py-2">Role</th>
                <th className="text-left py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {teamMembers.map(member => (
                <tr key={member.id} className="border-b">
                  <td className="py-2">{member.email}</td>
                  <td className="py-2">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      member.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {member.role}
                    </span>
                  </td>
                  <td className="py-2">
                    <button
                      onClick={() => deleteTeamMember(member.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Email Settings */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Email Notifications</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Provider</label>
              <select
                value={emailSettings.provider}
                onChange={(e) => setEmailSettings({...emailSettings, provider: e.target.value})}
                className="mt-1 block w-full border rounded-lg px-4 py-2"
              >
                <option value="resend">Resend</option>
                <option value="sendgrid">SendGrid</option>
                <option value="nodemailer">Nodemailer (SMTP)</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700">API Key</label>
              <input
                type="password"
                value={emailSettings.api_key}
                onChange={(e) => setEmailSettings({...emailSettings, api_key: e.target.value})}
                className="mt-1 block w-full border rounded-lg px-4 py-2"
                placeholder="re_xxxxxxxxxxxxx"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700">From Email</label>
              <input
                type="email"
                value={emailSettings.from_email}
                onChange={(e) => setEmailSettings({...emailSettings, from_email: e.target.value})}
                className="mt-1 block w-full border rounded-lg px-4 py-2"
                placeholder="noreply@yourdomain.com"
              />
            </div>
            
            <button
              onClick={saveEmailSettings}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
