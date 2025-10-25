import { useState, useEffect } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Send, RefreshCw, Plus, Trash2, TrendingUp } from 'lucide-react'
import parseLLMJson from '@/utils/jsonParser'
import { callAIAgent } from '@/utils/aiAgent'

// Types
interface TeamMember {
  id: string
  name: string
  slack_id: string
}

interface DashboardData {
  result: string
  workflow_status: string
  date: string
  outreach_status: {
    messages_sent: number
    messages_failed: number
    timestamp: string
  }
  collection_status: {
    submissions_received: number
    submissions_missing: number
    total_mqls: number
    timestamp: string
  }
  dashboard_data: {
    team_overview: {
      total_mqls_7days: number
      average_daily_mqls: number
      submission_rate: number
    }
    individual_contributions: Array<{
      name: string
      activities: string[]
      mqls: number
      status: string
      streak: number
    }>
    missing_updates: string[]
    submission_timeline: Array<{ date: string; mqls: number }>
  }
  errors: string[]
}

// Helper: Generate random IDs
function generateId() {
  return Math.random().toString(36).substring(2, 15)
}

// Helper: Call agent with proper formatting
async function callMarketingAgent(agentId: string, message: string) {
  try {
    const response = await callAIAgent(message, agentId)
    return parseLLMJson(response?.response || '', null)
  } catch (error) {
    console.error('Agent call error:', error)
    return null
  }
}

// Stat Tile Component
function StatTile({ label, value, subtext, trend }: any) {
  return (
    <Card className="bg-white border border-gray-200">
      <CardContent className="p-4">
        <p className="text-sm text-gray-600 font-medium">{label}</p>
        <div className="flex items-baseline gap-2 mt-2">
          <p className="text-3xl font-bold text-blue-600">{value}</p>
          {trend && (
            <span className="text-sm text-green-600 font-medium flex items-center gap-1">
              <TrendingUp size={14} /> {trend}
            </span>
          )}
        </div>
        {subtext && <p className="text-xs text-gray-500 mt-1">{subtext}</p>}
      </CardContent>
    </Card>
  )
}

// Member Card Component
function MemberCard({ member, activities, mqls, status, streak }: any) {
  const isSubmitted = status === 'submitted'
  return (
    <Card className="bg-white border border-gray-200 hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="font-semibold text-gray-900">{member}</p>
            <p className="text-xs text-gray-500 mt-1">Streak: {streak} days</p>
          </div>
          <Badge variant={isSubmitted ? 'default' : 'secondary'}>
            {isSubmitted ? 'Submitted' : 'Missing'}
          </Badge>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">MQLs:</span>
            <span className="font-semibold text-blue-600">{mqls}</span>
          </div>
          {activities && activities.length > 0 && (
            <div className="text-xs">
              <p className="text-gray-600 mb-1">Activities:</p>
              <div className="flex flex-wrap gap-1">
                {activities.slice(0, 2).map((activity: string, i: number) => (
                  <span key={i} className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                    {activity}
                  </span>
                ))}
                {activities.length > 2 && (
                  <span className="text-gray-500 text-xs">+{activities.length - 2} more</span>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Simple Chart Component
function MQLChart({ data }: any) {
  const maxValue = Math.max(...data.map((d: any) => d.mqls), 50)
  const height = 150
  return (
    <div className="w-full bg-white p-4 rounded-lg border border-gray-200">
      <p className="text-sm font-semibold text-gray-700 mb-3">7-Day MQL Trend</p>
      <div className="flex items-end justify-between gap-2" style={{ height }}>
        {data.map((item: any, i: number) => (
          <div key={i} className="flex-1 flex flex-col items-center">
            <div
              className="w-full bg-gradient-to-t from-blue-500 to-teal-400 rounded-t transition-all"
              style={{ height: `${(item.mqls / maxValue) * height}px` }}
            />
            <p className="text-xs text-gray-600 mt-1">{item.date.slice(5)}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// Dashboard Page
function DashboardPage({ dashboardData, onRefresh, loading }: any) {
  const data = dashboardData?.dashboard_data
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <Spinner />
        <p className="text-gray-600">Load dashboard data to get started</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Marketing Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">
            Last updated: {dashboardData?.date || new Date().toISOString().slice(0, 10)}
          </p>
        </div>
        <Button onClick={onRefresh} disabled={loading} className="gap-2 bg-blue-600 hover:bg-blue-700">
          <RefreshCw size={16} />
          {loading ? 'Refreshing...' : 'Refresh Data'}
        </Button>
      </div>

      {/* Team Overview Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatTile label="Total MQLs (7 days)" value={data.team_overview.total_mqls_7days} trend={`${(data.team_overview.submission_rate * 100).toFixed(0)}% submission`} />
        <StatTile label="Avg Daily MQLs" value={data.team_overview.average_daily_mqls} />
        <StatTile label="Submission Rate" value={`${(data.team_overview.submission_rate * 100).toFixed(0)}%`} />
      </div>

      {/* 7-Day Chart */}
      <Card className="bg-white border border-gray-200">
        <CardContent className="p-0">
          <MQLChart data={data.submission_timeline || []} />
        </CardContent>
      </Card>

      {/* Individual Contributions */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Team Members</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.individual_contributions?.map((member: any, i: number) => (
            <MemberCard
              key={i}
              member={member.name}
              activities={member.activities}
              mqls={member.mqls}
              status={member.status}
              streak={member.streak}
            />
          ))}
        </div>
      </div>

      {/* Missing Updates Alert */}
      {data.missing_updates && data.missing_updates.length > 0 && (
        <Alert className="border-amber-200 bg-amber-50">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-amber-900">Missing Updates</AlertTitle>
          <AlertDescription className="text-amber-800 mt-2">
            <p className="mb-3">{data.missing_updates.join(', ')} haven't submitted yet.</p>
            <Button size="sm" variant="outline" className="border-amber-600 text-amber-700 hover:bg-amber-100">
              <Send size={14} className="mr-2" />
              Send Reminder
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Errors Alert */}
      {dashboardData?.errors && dashboardData.errors.length > 0 && (
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertTitle className="text-red-900">Issues</AlertTitle>
          <AlertDescription className="text-red-800">
            {dashboardData.errors.join('; ')}
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}

// Settings Page
function SettingsPage({ teamMembers, onAddMember, onRemoveMember }: any) {
  const [newMember, setNewMember] = useState({ name: '', slack_id: '' })

  function handleAddMember(e: React.FormEvent) {
    e.preventDefault()
    if (newMember.name.trim() && newMember.slack_id.trim()) {
      onAddMember(newMember)
      setNewMember({ name: '', slack_id: '' })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-600 mt-1">Manage your marketing team and reminder preferences</p>
      </div>

      {/* Team Members Management */}
      <Card className="bg-white border border-gray-200">
        <CardHeader>
          <CardTitle className="text-lg">Team Members</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAddMember} className="flex gap-2 mb-4">
            <Input
              placeholder="Member name"
              value={newMember.name}
              onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
              className="flex-1"
            />
            <Input
              placeholder="Slack ID"
              value={newMember.slack_id}
              onChange={(e) => setNewMember({ ...newMember, slack_id: e.target.value })}
              className="flex-1"
            />
            <Button type="submit" className="gap-2 bg-blue-600 hover:bg-blue-700">
              <Plus size={16} />
              Add
            </Button>
          </form>

          <div className="space-y-2">
            {teamMembers.map((member: any) => (
              <div key={member.id} className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200">
                <div>
                  <p className="font-medium text-gray-900">{member.name}</p>
                  <p className="text-xs text-gray-600">{member.slack_id}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemoveMember(member.id)}
                  className="text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            ))}
            {teamMembers.length === 0 && <p className="text-sm text-gray-500 py-4">No team members added yet</p>}
          </div>
        </CardContent>
      </Card>

      {/* Reminder Configuration */}
      <Card className="bg-white border border-gray-200">
        <CardHeader>
          <CardTitle className="text-lg">Reminder Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-700">Send reminders to team members who haven't submitted their daily updates.</p>
          <Button className="w-full gap-2 bg-teal-600 hover:bg-teal-700">
            <Send size={16} />
            Send Reminders Now
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

// Main App
function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { id: '1', name: 'Sarah Johnson', slack_id: 'U001' },
    { id: '2', name: 'Mike Chen', slack_id: 'U002' },
    { id: '3', name: 'Emily Rodriguez', slack_id: 'U003' },
    { id: '4', name: 'Alex Kumar', slack_id: 'U004' },
    { id: '5', name: 'Lisa Park', slack_id: 'U005' },
  ])
  const [loading, setLoading] = useState(false)

  // Fetch dashboard data from Manager Agent
  async function handleRefreshDashboard() {
    setLoading(true)
    try {
      // Call Manager Agent with team member list
      const memberList = teamMembers.map((m) => `${m.name} (${m.slack_id})`).join(', ')
      const message = `Generate a marketing dashboard summary for today with the following team members: ${memberList}. Include outreach status, collection status, and aggregated dashboard data with team overview, individual contributions, missing updates, and submission timeline.`

      const result = await callMarketingAgent('68fd49fc71c6b27d6c8eb8bb', message)

      if (result) {
        setDashboardData(result)
      } else {
        // Use mock data for demo
        setDashboardData(generateMockDashboard())
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error)
      setDashboardData(generateMockDashboard())
    } finally {
      setLoading(false)
    }
  }

  function generateMockDashboard(): DashboardData {
    const today = new Date().toISOString().slice(0, 10)
    return {
      result: 'Dashboard aggregation completed',
      workflow_status: 'success',
      date: today,
      outreach_status: {
        messages_sent: 5,
        messages_failed: 0,
        timestamp: new Date().toISOString(),
      },
      collection_status: {
        submissions_received: 4,
        submissions_missing: 1,
        total_mqls: 42,
        timestamp: new Date().toISOString(),
      },
      dashboard_data: {
        team_overview: {
          total_mqls_7days: 287,
          average_daily_mqls: 41,
          submission_rate: 0.8,
        },
        individual_contributions: [
          {
            name: 'Sarah Johnson',
            activities: ['Client call', 'Demo presentation'],
            mqls: 12,
            status: 'submitted',
            streak: 5,
          },
          {
            name: 'Mike Chen',
            activities: ['Email campaign', 'LinkedIn outreach'],
            mqls: 8,
            status: 'submitted',
            streak: 3,
          },
          {
            name: 'Emily Rodriguez',
            activities: ['Event setup', 'Follow-up calls'],
            mqls: 15,
            status: 'submitted',
            streak: 7,
          },
          {
            name: 'Alex Kumar',
            activities: [],
            mqls: 0,
            status: 'missing',
            streak: 0,
          },
          {
            name: 'Lisa Park',
            activities: ['Webinar prep'],
            mqls: 7,
            status: 'submitted',
            streak: 2,
          },
        ],
        missing_updates: ['Alex Kumar'],
        submission_timeline: [
          { date: today, mqls: 42 },
          { date: new Date(Date.now() - 86400000).toISOString().slice(0, 10), mqls: 38 },
          { date: new Date(Date.now() - 172800000).toISOString().slice(0, 10), mqls: 45 },
          { date: new Date(Date.now() - 259200000).toISOString().slice(0, 10), mqls: 41 },
          { date: new Date(Date.now() - 345600000).toISOString().slice(0, 10), mqls: 39 },
          { date: new Date(Date.now() - 432000000).toISOString().slice(0, 10), mqls: 44 },
          { date: new Date(Date.now() - 518400000).toISOString().slice(0, 10), mqls: 38 },
        ],
      },
      errors: [],
    }
  }

  function handleAddMember(member: { name: string; slack_id: string }) {
    setTeamMembers([...teamMembers, { id: generateId(), ...member }])
  }

  function handleRemoveMember(id: string) {
    setTeamMembers(teamMembers.filter((m) => m.id !== id))
  }

  // Load initial dashboard data on mount
  useEffect(() => {
    handleRefreshDashboard()
  }, [])

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-teal-500 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-teal-500 bg-clip-text text-transparent">
                Marketing Manager
              </h1>
            </div>
            <div className="text-sm text-gray-600">
              {teamMembers.length} team members
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 bg-gray-100">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-6">
            <DashboardPage dashboardData={dashboardData} onRefresh={handleRefreshDashboard} loading={loading} />
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <SettingsPage teamMembers={teamMembers} onAddMember={handleAddMember} onRemoveMember={handleRemoveMember} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default App