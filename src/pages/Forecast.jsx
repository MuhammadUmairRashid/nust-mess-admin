import { useEffect, useState } from 'react'
import { addDays, format } from 'date-fns'
import toast from 'react-hot-toast'
import { getForecast } from '../lib/db'
import { getMealLabel } from '../utils/mealSlot'
import { useAppStore } from '../store/useAppStore'

export default function Forecast() {
  const isRamadan = useAppStore((s) => s.settings.is_ramadan_mode)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const today = new Date()
        const end = addDays(today, 6)
        const data = await getForecast(today, end)
        if (!cancelled) setRows(data)
      } catch (e) {
        toast.error(e.message)
        if (!cancelled) setRows([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Forecast</h1>
        <p className="text-sm text-gray-500 mt-1">Next 7 days — IN headcount per meal slot (same count per slot)</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading forecast…</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No data.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    {getMealLabel('breakfast', isRamadan)}
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    {getMealLabel('lunch', isRamadan)}
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    {getMealLabel('dinner', isRamadan)}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.date}>
                    <td className="py-3 px-4 font-medium text-gray-900">
                      {format(new Date(r.date + 'T12:00:00'), 'EEE, MMM d')}
                    </td>
                    <td className="py-3 px-4 text-green-800 font-semibold">{r.breakfast}</td>
                    <td className="py-3 px-4 text-green-800 font-semibold">{r.lunch}</td>
                    <td className="py-3 px-4 text-green-800 font-semibold">{r.dinner}</td>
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
