import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getStaffAccounts, upsertStaffAccount } from '../lib/db'

export default function Staff() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [pin, setPin] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const data = await getStaffAccounts()
      setRows(data)
    } catch (e) {
      toast.error(e.message)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const addStaff = async (e) => {
    e.preventDefault()
    if (!name.trim() || !role.trim() || !pin.trim()) {
      toast.error('Fill name, role, and PIN')
      return
    }
    setSaving(true)
    try {
      await upsertStaffAccount({ name: name.trim(), role: role.trim(), pin_code: pin.trim() })
      toast.success('Staff added')
      setName('')
      setRole('')
      setPin('')
      await load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (row) => {
    try {
      await upsertStaffAccount({
        id: row.id,
        name: row.name,
        role: row.role,
        pin_code: row.pin_code,
        is_active: !row.is_active,
      })
      toast.success('Updated')
      await load()
    } catch (e) {
      toast.error(e.message)
    }
  }

  const resetPin = async (row) => {
    const next = window.prompt('New PIN for ' + row.name + '?', '')
    if (next == null || !next.trim()) return
    try {
      await upsertStaffAccount({
        id: row.id,
        name: row.name,
        role: row.role,
        pin_code: next.trim(),
        is_active: row.is_active,
      })
      toast.success('PIN updated')
      await load()
    } catch (e) {
      toast.error(e.message)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Staff</h1>
        <p className="text-sm text-gray-500 mt-1">Terminal and mess staff accounts</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 max-w-lg">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Add staff</h2>
        <form onSubmit={addStaff} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="e.g. Counter"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PIN</label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-green-600 text-white font-semibold text-sm hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Add staff'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No staff yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Role</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-medium">{r.name}</td>
                    <td className="py-3 px-4 text-gray-600">{r.role}</td>
                    <td className="py-3 px-4">
                      {r.is_active ? (
                        <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => toggleActive(r)}
                        className="text-sm font-medium text-green-700 hover:underline"
                      >
                        {r.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => resetPin(r)}
                        className="text-sm font-medium text-gray-700 hover:underline"
                      >
                        Reset PIN
                      </button>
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
