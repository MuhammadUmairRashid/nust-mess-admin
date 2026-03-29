import { useEffect, useState, useMemo } from 'react'
import {
  addWeeks,
  eachDayOfInterval,
  endOfWeek,
  format,
  parseISO,
  startOfWeek,
} from 'date-fns'
import toast from 'react-hot-toast'
import { getMenuByDateRange, upsertMenu } from '../lib/db'
import { MEAL_SLOTS, getMealLabel } from '../utils/mealSlot'
import { useAppStore } from '../store/useAppStore'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Menu() {
  const isRamadan = useAppStore((s) => s.settings.is_ramadan_mode)
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  )
  const weekEnd = useMemo(() => endOfWeek(weekStart, { weekStartsOn: 1 }), [weekStart])
  const days = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: weekEnd }),
    [weekStart, weekEnd]
  )

  const [menuMap, setMenuMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const rows = await getMenuByDateRange(weekStart, weekEnd)
        const map = {}
        for (const r of rows) {
          const key = `${r.date}|${r.meal_slot}`
          map[key] = typeof r.items === 'string' ? r.items : JSON.stringify(r.items)
        }
        if (!cancelled) setMenuMap(map)
      } catch (e) {
        toast.error(e.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [weekStart, weekEnd])

  const getField = (dateStr, slot) => menuMap[`${dateStr}|${slot}`] ?? ''

  const setFieldLocal = (dateStr, slot, value) => {
    setMenuMap((m) => ({ ...m, [`${dateStr}|${slot}`]: value }))
  }

  const saveDay = async (dateStr) => {
    setSaving(true)
    try {
      for (const slot of MEAL_SLOTS) {
        const items = getField(dateStr, slot)
        await upsertMenu(dateStr, slot, items)
      }
      toast.success(`Menu saved for ${dateStr}`)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Menu</h1>
          <p className="text-sm text-gray-500 mt-1">Week view — click a day to edit all three meals, then save</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekStart((w) => addWeeks(w, -1))}
            className="p-2 rounded-lg border border-gray-300 hover:bg-white bg-gray-50"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-medium text-gray-700 min-w-[180px] text-center">
            {format(weekStart, 'MMM d')} – {format(weekEnd, 'MMM d, yyyy')}
          </span>
          <button
            type="button"
            onClick={() => setWeekStart((w) => addWeeks(w, 1))}
            className="p-2 rounded-lg border border-gray-300 hover:bg-white bg-gray-50"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-gray-500">Loading menu…</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {days.map((d) => {
            const ds = format(d, 'yyyy-MM-dd')
            const isSel = selected === ds
            return (
              <button
                key={ds}
                type="button"
                onClick={() => setSelected(ds)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  isSel
                    ? 'border-green-600 bg-green-50 ring-2 ring-green-200'
                    : 'border-gray-200 bg-white hover:border-green-300'
                }`}
              >
                <p className="text-xs text-gray-500">{format(d, 'EEE')}</p>
                <p className="text-lg font-semibold text-gray-900">{format(d, 'd')}</p>
              </button>
            )
          })}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Edit — {selected ? format(parseISO(selected + 'T12:00:00'), 'EEEE, MMM d, yyyy') : ''}
        </h2>
        {MEAL_SLOTS.map((slot) => (
          <div key={slot}>
            <label className="block text-sm font-medium text-gray-700 mb-1">{getMealLabel(slot, isRamadan)}</label>
            <textarea
              value={getField(selected, slot)}
              onChange={(e) => setFieldLocal(selected, slot, e.target.value)}
              rows={3}
              placeholder="Items (one per line or comma-separated)"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        ))}
        <button
          type="button"
          disabled={saving || !selected}
          onClick={() => saveDay(selected)}
          className="px-5 py-2.5 rounded-lg bg-green-600 text-white font-semibold text-sm hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save this day'}
        </button>
      </div>
    </div>
  )
}
