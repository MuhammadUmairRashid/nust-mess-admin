import { useEffect, useState } from 'react'
import { format, subDays } from 'date-fns'
import toast from 'react-hot-toast'
import {
  getDailyAttendanceSummary,
  getMonthlyBillingSummary,
  getVerificationLogRange,
} from '../lib/db'

export default function Reports() {
  const [attStart, setAttStart] = useState(() => format(subDays(new Date(), 6), 'yyyy-MM-dd'))
  const [attEnd, setAttEnd] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [attRows, setAttRows] = useState([])
  const [attLoading, setAttLoading] = useState(true)

  const [billRows, setBillRows] = useState([])
  const [billLoading, setBillLoading] = useState(true)

  const [logStart, setLogStart] = useState(() => format(subDays(new Date(), 7), 'yyyy-MM-dd'))
  const [logEnd, setLogEnd] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [logRows, setLogRows] = useState([])
  const [logLoading, setLogLoading] = useState(true)

  useEffect(() => {
    let c = false
    ;(async () => {
      setAttLoading(true)
      try {
        const data = await getDailyAttendanceSummary(attStart, attEnd)
        if (!c) setAttRows(data)
      } catch (e) {
        toast.error(e.message)
        if (!c) setAttRows([])
      } finally {
        if (!c) setAttLoading(false)
      }
    })()
    return () => {
      c = true
    }
  }, [attStart, attEnd])

  useEffect(() => {
    let c = false
    ;(async () => {
      setBillLoading(true)
      try {
        const data = await getMonthlyBillingSummary()
        if (!c) setBillRows(data)
      } catch (e) {
        toast.error(e.message)
        if (!c) setBillRows([])
      } finally {
        if (!c) setBillLoading(false)
      }
    })()
    return () => {
      c = true
    }
  }, [])

  useEffect(() => {
    let c = false
    ;(async () => {
      setLogLoading(true)
      try {
        const data = await getVerificationLogRange(logStart, logEnd)
        if (!c) setLogRows(data)
      } catch (e) {
        toast.error(e.message)
        if (!c) setLogRows([])
      } finally {
        if (!c) setLogLoading(false)
      }
    })()
    return () => {
      c = true
    }
  }, [logStart, logEnd])

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500 mt-1">Summaries and verification audit</p>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Daily attendance summary</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <label className="text-sm">
            From
            <input
              type="date"
              value={attStart}
              onChange={(e) => setAttStart(e.target.value)}
              className="block mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm">
            To
            <input
              type="date"
              value={attEnd}
              onChange={(e) => setAttEnd(e.target.value)}
              className="block mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {attLoading ? (
            <div className="p-8 text-center text-gray-500">Loading…</div>
          ) : attRows.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No rows.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">IN</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">OUT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {attRows.map((r) => (
                    <tr key={r.date}>
                      <td className="py-3 px-4 font-mono">{r.date}</td>
                      <td className="py-3 px-4 text-green-800 font-medium">{r.inCount}</td>
                      <td className="py-3 px-4 text-red-800 font-medium">{r.outCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Monthly billing summary</h2>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {billLoading ? (
            <div className="p-8 text-center text-gray-500">Loading…</div>
          ) : billRows.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No billing data yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Month</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Total amount</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Rows</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Finalized rows</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {billRows.map((r) => (
                    <tr key={r.month}>
                      <td className="py-3 px-4 font-mono">{r.month}</td>
                      <td className="py-3 px-4">Rs. {r.totalAmount.toLocaleString()}</td>
                      <td className="py-3 px-4">{r.rowCount}</td>
                      <td className="py-3 px-4">{r.finalizedCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Verification log</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <label className="text-sm">
            From
            <input
              type="date"
              value={logStart}
              onChange={(e) => setLogStart(e.target.value)}
              className="block mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm">
            To
            <input
              type="date"
              value={logEnd}
              onChange={(e) => setLogEnd(e.target.value)}
              className="block mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {logLoading ? (
            <div className="p-8 text-center text-gray-500">Loading…</div>
          ) : logRows.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No verification events in this range.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Checked at</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Roll #</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Meal</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {logRows.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 text-gray-700">
                        {r.checked_at ? format(new Date(r.checked_at), 'yyyy-MM-dd HH:mm') : '—'}
                      </td>
                      <td className="py-3 px-4 font-mono">{r.roll_number ?? '—'}</td>
                      <td className="py-3 px-4 capitalize">{r.meal_slot ?? '—'}</td>
                      <td className="py-3 px-4">{r.result ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
