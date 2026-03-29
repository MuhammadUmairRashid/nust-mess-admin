import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, parseISO } from 'date-fns'
import { getStudentById, getStudentAttendance, getBillingForStudentMonths } from '../lib/db'

function CalendarMonth({ monthDate, attendanceRows }) {
  const start = startOfMonth(monthDate)
  const end = endOfMonth(monthDate)
  const days = eachDayOfInterval({ start, end })
  const startWeekday = start.getDay()
  const padding = (startWeekday + 6) % 7

  const outByDate = new Set(
    (attendanceRows ?? []).filter((r) => r.status === 'out').map((r) => r.date)
  )

  const cells = []
  for (let i = 0; i < padding; i++) cells.push(null)
  for (const d of days) {
    const ds = format(d, 'yyyy-MM-dd')
    const isOut = outByDate.has(ds)
    cells.push({ date: d, ds, isOut })
  }

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500 mb-2">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, i) =>
          c ? (
            <div
              key={c.ds}
              title={c.ds}
              className={`aspect-square rounded-lg flex items-center justify-center text-xs font-medium border ${
                c.isOut
                  ? 'bg-red-100 text-red-800 border-red-200'
                  : 'bg-green-100 text-green-800 border-green-200'
              }`}
            >
              {format(c.date, 'd')}
            </div>
          ) : (
            <div key={`pad-${i}`} />
          )
        )}
      </div>
      <p className="text-xs text-gray-500 mt-3">
        Green = IN (default). Red = marked OUT. Admin cannot override attendance from here.
      </p>
    </div>
  )
}

export default function StudentDetail() {
  const { id } = useParams()
  const [student, setStudent] = useState(null)
  const [month, setMonth] = useState(() => format(new Date(), 'yyyy-MM'))
  const [monthDate, setMonthDate] = useState(() => parseISO(`${format(new Date(), 'yyyy-MM')}-01`))
  const [attendance, setAttendance] = useState([])
  const [billing, setBilling] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setMonthDate(parseISO(`${month}-01`))
  }, [month])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!id) return
      setLoading(true)
      try {
        const [st, att, bill] = await Promise.all([
          getStudentById(id),
          getStudentAttendance(id, month),
          getBillingForStudentMonths(id, 6),
        ])
        if (!cancelled) {
          setStudent(st)
          setAttendance(att)
          setBilling(bill)
        }
      } catch (e) {
        toast.error(e.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id, month])

  if (loading && !student) {
    return <div className="text-gray-500">Loading…</div>
  }

  if (!student) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">
        Student not found.
        <Link to="/students" className="block mt-4 text-green-600 font-medium">
          Back to list
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <Link
        to="/students"
        className="inline-flex items-center gap-2 text-sm font-medium text-green-700 hover:text-green-800"
      >
        <ArrowLeft className="w-4 h-4" />
        Students
      </Link>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col sm:flex-row gap-6">
        <div className="w-28 h-28 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden shrink-0">
          {student.photo_url ? (
            <img src={student.photo_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">No photo</div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">{student.full_name}</h1>
          <p className="text-sm text-gray-500 font-mono mt-1">{student.roll_number}</p>
          <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-gray-500">Email</dt>
              <dd className="text-gray-900">{student.email ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Department</dt>
              <dd className="text-gray-900">{student.department ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Room</dt>
              <dd className="text-gray-900">{student.room_number ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Status</dt>
              <dd>
                {student.is_active ? (
                  <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Active
                  </span>
                ) : (
                  <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                    Inactive
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Attendance — {format(monthDate, 'MMMM yyyy')}</h2>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        {loading ? (
          <p className="text-gray-500">Loading calendar…</p>
        ) : (
          <CalendarMonth monthDate={monthDate} attendanceRows={attendance} />
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Billing history (last 6 months)</h2>
        </div>
        {billing.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No billing rows yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Month</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Days IN</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Rate / day</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Total</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Finalized</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {billing.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-mono">{b.month}</td>
                    <td className="py-3 px-4">{b.days_in}</td>
                    <td className="py-3 px-4">{Number(b.rate_per_day).toLocaleString()}</td>
                    <td className="py-3 px-4 font-medium">Rs. {Number(b.total_amount).toLocaleString()}</td>
                    <td className="py-3 px-4">
                      {b.is_finalized ? (
                        <span className="text-green-800 text-xs font-medium">Yes</span>
                      ) : (
                        <span className="text-gray-500 text-xs">No</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
