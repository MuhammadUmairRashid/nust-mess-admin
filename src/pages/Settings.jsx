import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { updateAppSettings } from '../lib/db'
import { useAppStore } from '../store/useAppStore'

export default function Settings() {
  const fetchSettings = useAppStore((s) => s.fetchSettings)
  const settings = useAppStore((s) => s.settings)
  const loading = useAppStore((s) => s.loading)

  const [hour, setHour] = useState(22)
  const [minute, setMinute] = useState(0)
  const [ramadan, setRamadan] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  useEffect(() => {
    setHour(settings.cutoff_hour ?? 22)
    setMinute(settings.cutoff_minute ?? 0)
    setRamadan(Boolean(settings.is_ramadan_mode))
  }, [settings])

  const save = async () => {
    setSaving(true)
    try {
      await updateAppSettings({
        cutoff_hour: Number(hour),
        cutoff_minute: Number(minute),
        is_ramadan_mode: ramadan,
      })
      await fetchSettings()
      toast.success('Settings saved')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const hours = Array.from({ length: 24 }, (_, i) => i)
  const minutes = [0, 15, 30, 45]

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          OUT marking cutoff (10 PM default). Ramadan mode updates meal labels app-wide.
        </p>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading settings…</p>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3">OUT cutoff (local time)</h2>
            <p className="text-xs text-gray-500 mb-3">
              Students are IN by default. Only OUT before this time is allowed — no overrides.
            </p>
            <div className="flex flex-wrap gap-3 items-center">
              <label className="text-sm">
                Hour
                <select
                  value={hour}
                  onChange={(e) => setHour(Number(e.target.value))}
                  className="block mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {hours.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Minute
                <select
                  value={minute}
                  onChange={(e) => setMinute(Number(e.target.value))}
                  className="block mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {minutes.map((m) => (
                    <option key={m} value={m}>
                      {String(m).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={ramadan}
                onChange={(e) => setRamadan(e.target.checked)}
                className="rounded border-gray-300 text-green-600 focus:ring-green-600"
              />
              <span className="text-sm font-medium text-gray-900">Ramadan mode</span>
            </label>
            <p className="text-xs text-gray-500 mt-2 ml-7">
              Breakfast → Sehri, lunch → Iftari, dinner unchanged.
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={save}
            className="px-5 py-2.5 rounded-lg bg-green-600 text-white font-semibold text-sm hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      )}
    </div>
  )
}
