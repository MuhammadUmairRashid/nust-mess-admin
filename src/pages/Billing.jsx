import { useCallback, useEffect, useState } from 'react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import {
  getBillingByMonth,
  getBillingRateForMonth,
  upsertBillingRate,
  computeAllBilling,
  finalizeBilling,
  exportBillingCSV,
  downloadTextFile,
} from '../lib/db'

// HTML <input type="month"> requires "yyyy-MM" format
// Database requires "yyyy-MM-dd" format
// We keep state as "yyyy-MM" and append "-01" when talking to DB

export default function Billing() {
  const [month, setMonth] = useState(() => format(new Date(), 'yyyy-MM'))
  const [rateInput, setRateInput] = useState('')
  const [isRamadanMonth, setIsRamadanMonth] = useState(false)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)

  // Convert "yyyy-MM" → "yyyy-MM-dd" for all DB calls
  const dbMonth = month + '-01'

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [bill, rateRow] = await Promise.all([
        getBillingByMonth(dbMonth),
        getBillingRateForMonth(dbMonth),
      ])
      setRows(bill)
      if (rateRow) {
        setRateInput(String(rateRow.rate_per_day ?? ''))
        setIsRamadanMonth(Boolean(rateRow.is_ramadan_month))
      } else {
        setRateInput('')
        setIsRamadanMonth(false)
      }
    } catch (e) {
      toast.error(e.message)
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [dbMonth])

  useEffect(() => {
    load()
  }, [load])

  const saveRate = async () => {
    const r = parseFloat(rateInput)
    if (Number.isNaN(r) || r < 0) {
      toast.error('Enter a valid rate per day')
      return
    }
    setWorking(true)
    try {
      await upsertBillingRate(dbMonth, r, isRamadanMonth)
      toast.success('Rate saved')
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setWorking(false)
    }
  }

  const runCompute = async () => {
    setWorking(true)
    try {
      await computeAllBilling(dbMonth)
      toast.success('Billing computed')
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setWorking(false)
    }
  }

  const runFinalize = async () => {
    if (!window.confirm('Finalize billing for this month? This cannot be undone.')) return
    setWorking(true)
    try {
      await finalizeBilling(dbMonth)
      toast.success('Month finalized')
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setWorking(false)
    }
  }

  const exportCsv = () => {
    exportBillingCSV(dbMonth).then((csv) => {
      downloadTextFile(`billing-${month}.csv`, csv)
      toast.success('CSV downloaded')
    })
  }

  const monthTotal = rows.reduce((s, r) => s + (Number(r.total_amount) || 0), 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
        <p className="text-sm text-gray-500 mt-1">Bill = days IN × rate per day. No manual overrides.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col lg:flex-row gap-6 flex-wrap">
        <label className="text-sm">
          Month
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="block mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm flex-1 min-w-[120px]">
          Rate per day (Rs.)
          <input
            type="number"
            min="0"
            step="0.01"
            value={rateInput}
            onChange={(e) => setRateInput(e.target.value)}
            className="block mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="inline-flex items-center gap-2 text-sm mt-6 lg:mt-8">
          <input
            type="checkbox"
            checked={isRamadanMonth}
            onChange={(e) => setIsRamadanMonth(e.target.checked)}
          />
          Ramadan month (higher rate)
        </label>
        <div className="flex items-end gap-2 flex-wrap">
          <button
            type="button"
            disabled={working}
            onClick={saveRate}
            className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
          >
            Save rate
          </button>
          <button
            type="button"
            disabled={working}
            onClick={runCompute}
            className="px-4 py-2 rounded-lg border border-green-600 text-green-800 text-sm font-semibold hover:bg-green-50 disabled:opacity-50"
          >
            Compute all
          </button>
          <button
            type="button"
            disabled={working || rows.length === 0}
            onClick={runFinalize}
            className="px-4 py-2 rounded-lg bg-gray-800 text-white text-sm font-semibold hover:bg-gray-900 disabled:opacity-50"
          >
            Finalize month
          </button>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={exportCsv}
            className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium hover:bg-gray-50"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex justify-between items-center">
        <p className="text-sm text-gray-600">
          Month total:{' '}
          <span className="font-bold text-gray-900">
            Rs. {monthTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </span>
        </p>
        <p className="text-sm text-gray-400">{rows.length} students</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading billing…</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No billing rows. Set a rate and click Compute all.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Roll #</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Department</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Days IN</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Days OUT</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Rate/day</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Total</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Finalized</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono text-xs">{r.students?.roll_number}</td>
                    <td className="py-3 px-4">{r.students?.full_name}</td>
                    <td className="py-3 px-4 text-gray-500">{r.students?.department ?? '—'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {r.days_in}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        {r.days_out}
                      </span>
                    </td>
                    <td className="py-3 px-4">Rs. {Number(r.rate_per_day).toLocaleString()}</td>
                    <td className="py-3 px-4 font-semibold">
                      Rs. {Number(r.total_amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      {r.is_finalized ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Yes
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                          No
                        </span>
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