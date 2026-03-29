import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Users, UserCheck, UserX, CalendarClock, Wallet, UserPlus } from 'lucide-react'
import { getDashboardStats, getLast7DaysAttendanceSeries } from '../lib/db'

function StatCard({ title, value, icon, sub }) {
  const Icon = icon
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex gap-4">
      <div className="w-12 h-12 rounded-lg bg-green-100 text-green-700 flex items-center justify-center shrink-0">
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900 truncate">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [series, setSeries] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setErr(null)
      try {
        const [s, ser] = await Promise.all([getDashboardStats(), getLast7DaysAttendanceSeries()])
        if (!cancelled) {
          setStats(s)
          setSeries(ser)
        }
      } catch (e) {
        if (!cancelled) setErr(e.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const maxIn = Math.max(1, ...series.map((d) => d.inCount))

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <p className="text-gray-500">Loading dashboard…</p>
      </div>
    )
  }

  if (err) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 text-red-800 px-4 py-3 text-sm">{err}</div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard title="Total students (active)" value={stats?.totalStudents ?? '—'} icon={Users} />
        <StatCard title="IN today" value={stats?.inToday ?? '—'} icon={UserCheck} sub="Default is IN" />
        <StatCard title="OUT today" value={stats?.outToday ?? '—'} icon={UserX} />
        <StatCard
          title="Tomorrow forecast (IN)"
          value={stats?.tomorrowForecastIn ?? '—'}
          icon={CalendarClock}
          sub="Headcount for meals"
        />
        <StatCard
          title="This month billing total"
          value={stats?.monthBillingTotal != null ? `Rs. ${stats.monthBillingTotal.toLocaleString()}` : '—'}
          icon={Wallet}
        />
        <StatCard title="New registrations (7 days)" value={stats?.newRegistrationsWeek ?? '—'} icon={UserPlus} />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Last 7 days — IN headcount</h2>
        {series.length === 0 ? (
          <p className="text-sm text-gray-500">No data yet.</p>
        ) : (
          <div className="flex items-end gap-2 h-48">
            {series.map((d) => {
              const h = Math.round((d.inCount / maxIn) * 100)
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-2 min-w-0">
                  <div className="w-full flex flex-col justify-end h-36 bg-gray-50 rounded-lg overflow-hidden border border-gray-100">
                    <div
                      className="w-full bg-green-600 rounded-t transition-all"
                      style={{ height: `${h}%` }}
                      title={`${d.inCount} IN`}
                    />
                  </div>
                  <span className="text-xs text-gray-500 truncate w-full text-center">{d.label}</span>
                  <span className="text-xs font-medium text-green-800">{d.inCount}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
