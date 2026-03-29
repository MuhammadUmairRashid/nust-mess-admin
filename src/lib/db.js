import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  subDays,
  subMonths,
} from 'date-fns'
import { supabase } from './supabase'

function toDateStr(d) {
  return format(typeof d === 'string' ? parseISO(d) : d, 'yyyy-MM-dd')
}

function monthInterval(month) {
  const base = parseISO(`${month}-01`)
  return {
    start: startOfMonth(base),
    end: endOfMonth(base),
  }
}

/** Student is IN for a day unless there is an explicit `out` record (default IN). */
export function isStudentInForDay(attendanceRowsForDay) {
  if (!attendanceRowsForDay?.length) return true
  const out = attendanceRowsForDay.find((r) => r.status === 'out')
  return !out
}

export async function getStudents() {
  const { data, error } = await supabase
    .from('students')
    .select('id, roll_number, full_name, email, department, room_number, photo_url, is_active, registered_at')
    .eq('is_active', true)
    .order('roll_number', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function getAllStudentsForAdmin() {
  const { data, error } = await supabase
    .from('students')
    .select('id, roll_number, full_name, email, department, room_number, photo_url, is_active, registered_at')
    .order('roll_number', { ascending: true })
  if (error) throw error
  return data ?? []
}

/**
 * Paginated students with optional filters. `activeOnly`: true = active only, false = inactive only, null = all.
 */
export async function getStudentsPage({ page = 1, pageSize = 20, search = '', department = '', activeOnly = null }) {
  let q = supabase
    .from('students')
    .select('id, roll_number, full_name, email, department, room_number, photo_url, is_active, registered_at', {
      count: 'exact',
    })

  if (activeOnly === true) q = q.eq('is_active', true)
  if (activeOnly === false) q = q.eq('is_active', false)
  if (department) q = q.eq('department', department)
  if (search?.trim()) {
    const t = `%${search.trim()}%`
    q = q.or(`full_name.ilike.${t},roll_number.ilike.${t}`)
  }

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const { data, error, count } = await q.order('roll_number', { ascending: true }).range(from, to)
  if (error) throw error
  return { rows: data ?? [], total: count ?? 0 }
}

export async function getDepartments() {
  const { data, error } = await supabase.from('students').select('department').not('department', 'is', null)
  if (error) throw error
  const set = new Set((data ?? []).map((r) => r.department).filter(Boolean))
  return Array.from(set).sort()
}

export async function getStudentById(id) {
  const { data, error } = await supabase.from('students').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function toggleStudentActive(id, is_active) {
  const { data, error } = await supabase.from('students').update({ is_active }).eq('id', id).select().maybeSingle()
  if (error) throw error
  return data
}

export async function getAttendanceByDate(date) {
  const dateStr = toDateStr(date)
  const { data: students, error: e1 } = await supabase
    .from('students')
    .select('id, roll_number, full_name, department, room_number, is_active')
    .order('roll_number')
  if (e1) throw e1

  const { data: rows, error: e2 } = await supabase
    .from('attendance')
    .select('id, student_id, date, status, marked_by, marked_at')
    .eq('date', dateStr)
  if (e2) throw e2

  const byStudent = {}
  for (const r of rows ?? []) {
    if (!byStudent[r.student_id]) byStudent[r.student_id] = []
    byStudent[r.student_id].push(r)
  }

  return (students ?? []).map((s) => {
    const dayRows = byStudent[s.id] ?? []
    const status = isStudentInForDay(dayRows) ? 'in' : 'out'
    return {
      ...s,
      attendance_status: status,
      attendance_rows: dayRows,
    }
  })
}

export async function getStudentAttendance(studentId, month) {
  const { start, end } = monthInterval(month)
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('student_id', studentId)
    .gte('date', toDateStr(start))
    .lte('date', toDateStr(end))
  if (error) throw error
  return data ?? []
}

export async function getMenuByDateRange(start, end) {
  const { data, error } = await supabase
    .from('menu')
    .select('*')
    .gte('date', toDateStr(start))
    .lte('date', toDateStr(end))
    .order('date')
    .order('meal_slot')
  if (error) throw error
  return data ?? []
}

export async function upsertMenu(date, meal_slot, items) {
  const row = {
    date: toDateStr(date),
    meal_slot,
    items: typeof items === 'string' ? items : JSON.stringify(items ?? ''),
  }
  const { data, error } = await supabase
    .from('menu')
    .upsert(row, { onConflict: 'date,meal_slot' })
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getBillingRates() {
  const { data, error } = await supabase.from('billing_rates').select('*').order('month', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function upsertBillingRate(month, rate_per_day, is_ramadan_month) {
  const { data, error } = await supabase
    .from('billing_rates')
    .upsert({ month, rate_per_day, is_ramadan_month: Boolean(is_ramadan_month) }, { onConflict: 'month' })
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getBillingRateForMonth(month) {
  const { data, error } = await supabase.from('billing_rates').select('*').eq('month', month).maybeSingle()
  if (error) throw error
  return data
}

export async function getBillingByMonth(month) {
  const { data, error } = await supabase
    .from('billing')
    .select(
      `
      *,
      students (
        id,
        roll_number,
        full_name,
        department,
        room_number
      )
    `
    )
    .eq('month', month)
  if (error) throw error
  const rows = data ?? []
  rows.sort((a, b) => String(a.students?.roll_number ?? '').localeCompare(String(b.students?.roll_number ?? '')))
  return rows
}

async function countDaysInForStudent(studentId, month, rate_per_day) {
  const { start, end } = monthInterval(month)
  const days = eachDayOfInterval({ start, end })
  const { data: outs, error } = await supabase
    .from('attendance')
    .select('date')
    .eq('student_id', studentId)
    .eq('status', 'out')
    .gte('date', toDateStr(start))
    .lte('date', toDateStr(end))
  if (error) throw error
  const outSet = new Set((outs ?? []).map((o) => o.date))
  let days_in = 0
  for (const d of days) {
    const ds = toDateStr(d)
    if (!outSet.has(ds)) days_in++
  }
  const days_out = days.length - days_in
  const total_amount = Math.round(days_in * Number(rate_per_day) * 100) / 100
  return { days_in, days_out, total_amount }
}

async function upsertBillingRow(student_id, month, rateRow) {
  const rate = Number(rateRow?.rate_per_day ?? 0)
  const { days_in, days_out, total_amount } = await countDaysInForStudent(student_id, month, rate)
  const payload = {
    student_id,
    month,
    days_in,
    days_out,
    rate_per_day: rate,
    total_amount,
    is_finalized: false,
  }
  const { data, error } = await supabase
    .from('billing')
    .upsert(payload, { onConflict: 'student_id,month' })
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function computeAllBilling(month) {
  const rateRow = await getBillingRateForMonth(month)
  if (!rateRow) {
    throw new Error('Set a billing rate for this month before computing.')
  }

  const { data: students, error: se } = await supabase.from('students').select('id').eq('is_active', true)
  if (se) throw se

  for (const s of students ?? []) {
    const { error: rpcErr } = await supabase.rpc('compute_monthly_billing', {
      p_month: month,
      p_student_id: s.id,
    })
    if (rpcErr) {
      await upsertBillingRow(s.id, month, rateRow)
    }
  }
}

export async function finalizeBilling(month) {
  const { error } = await supabase.from('billing').update({ is_finalized: true }).eq('month', month)
  if (error) throw error
}

export async function exportBillingCSV(month) {
  const rows = await getBillingByMonth(month)
  const headers = [
    'roll_number',
    'full_name',
    'department',
    'room_number',
    'days_in',
    'days_out',
    'rate_per_day',
    'total_amount',
    'is_finalized',
  ]
  const lines = [headers.join(',')]
  for (const r of rows) {
    const st = r.students
    lines.push(
      [
        csvEscape(st?.roll_number),
        csvEscape(st?.full_name),
        csvEscape(st?.department),
        csvEscape(st?.room_number),
        r.days_in,
        r.days_out,
        r.rate_per_day,
        r.total_amount,
        r.is_finalized,
      ].join(',')
    )
  }
  return lines.join('\n')
}

function csvEscape(v) {
  if (v == null) return ''
  const s = String(v)
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export async function getVerificationLog(date) {
  const d = typeof date === 'string' ? parseISO(date) : date
  return getVerificationLogRange(d, d)
}

/** Broader fetch for verification log when `checked_at` is timestamptz */
export async function getVerificationLogRange(start, end) {
  const s = toDateStr(start)
  const e = toDateStr(end)
  const { data, error } = await supabase
    .from('verification_log')
    .select('*')
    .gte('checked_at', `${s}T00:00:00`)
    .lte('checked_at', `${e}T23:59:59.999Z`)
    .order('checked_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getAppSettings() {
  const { data, error } = await supabase.from('app_settings').select('*').limit(1).maybeSingle()
  if (error) throw error
  return data
}

export async function updateAppSettings(settings) {
  const existing = await getAppSettings()
  const payload = {
    cutoff_hour: settings.cutoff_hour,
    cutoff_minute: settings.cutoff_minute,
    is_ramadan_mode: Boolean(settings.is_ramadan_mode),
  }
  if (existing?.id) {
    const { data, error } = await supabase.from('app_settings').update(payload).eq('id', existing.id).select().single()
    if (error) throw error
    return data
  }
  const { data, error } = await supabase.from('app_settings').insert(payload).select().single()
  if (error) throw error
  return data
}

export async function getStaffAccounts() {
  const { data, error } = await supabase.from('staff_accounts').select('*').order('name')
  if (error) throw error
  return data ?? []
}

export async function upsertStaffAccount(data) {
  const payload = {
    name: data.name,
    role: data.role,
    pin_code: data.pin_code,
    is_active: data.is_active !== false,
  }
  if (data.id) {
    const { data: row, error } = await supabase.from('staff_accounts').update(payload).eq('id', data.id).select().single()
    if (error) throw error
    return row
  }
  const { data: row, error } = await supabase.from('staff_accounts').insert(payload).select().single()
  if (error) throw error
  return row
}

export async function getForecast(startDate, endDate) {
  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate
  const days = eachDayOfInterval({ start, end })

  const { data: activeStudents, error: e1 } = await supabase.from('students').select('id').eq('is_active', true)
  if (e1) throw e1
  const total = (activeStudents ?? []).length

  const { data: outs, error: e2 } = await supabase
    .from('attendance')
    .select('student_id, date')
    .eq('status', 'out')
    .gte('date', toDateStr(start))
    .lte('date', toDateStr(end))
  if (e2) throw e2

  const outsByDate = {}
  for (const o of outs ?? []) {
    if (!outsByDate[o.date]) outsByDate[o.date] = new Set()
    outsByDate[o.date].add(o.student_id)
  }

  return days.map((d) => {
    const ds = toDateStr(d)
    const outSet = outsByDate[ds] ?? new Set()
    const inCount = total - outSet.size
    return {
      date: ds,
      breakfast: inCount,
      lunch: inCount,
      dinner: inCount,
    }
  })
}

export async function getDashboardStats() {
  const today = new Date()
  const todayStr = toDateStr(today)
  const tomorrowStr = toDateStr(addDays(today, 1))
  const weekAgo = subDays(today, 7)
  const monthStr = format(startOfMonth(today), 'yyyy-MM-dd')

  const [{ count: totalStudents }, attendanceToday, billingRows, { count: newCount, error: regErr }] =
    await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('is_active', true),
      getAttendanceByDate(todayStr),
      getBillingByMonth(monthStr),
      supabase
        .from('students')
        .select('id', { count: 'exact', head: true })
        .gte('registered_at', weekAgo.toISOString()),
    ])

  const inToday = (attendanceToday ?? []).filter((r) => r.attendance_status === 'in').length
  const outToday = (attendanceToday ?? []).filter((r) => r.attendance_status === 'out').length

  const forecastRows = await getForecast(parseISO(tomorrowStr), parseISO(tomorrowStr))
  const tomorrowIn = forecastRows[0]?.breakfast ?? 0

  const billingTotal =
    (billingRows ?? []).reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0) ?? 0

  return {
    totalStudents: totalStudents ?? 0,
    inToday,
    outToday,
    tomorrowForecastIn: tomorrowIn,
    monthBillingTotal: Math.round(billingTotal * 100) / 100,
    newRegistrationsWeek: !regErr && newCount != null ? newCount : 0,
  }
}

export async function getLast7DaysAttendanceSeries() {
  const today = new Date()
  const start = subDays(today, 6)
  const days = eachDayOfInterval({ start, end: today })

  const { data: outs, error } = await supabase
    .from('attendance')
    .select('student_id, date')
    .eq('status', 'out')
    .gte('date', toDateStr(start))
    .lte('date', toDateStr(today))
  if (error) throw error

  const { count: totalActive } = await supabase
    .from('students')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true)

  const outsByDate = {}
  for (const o of outs ?? []) {
    if (!outsByDate[o.date]) outsByDate[o.date] = new Set()
    outsByDate[o.date].add(o.student_id)
  }

  const total = totalActive ?? 0
  return days.map((d) => {
    const ds = toDateStr(d)
    const outN = outsByDate[ds]?.size ?? 0
    return {
      date: ds,
      label: format(d, 'EEE'),
      inCount: Math.max(0, total - outN),
      outCount: outN,
    }
  })
}

export async function getBillingForStudentMonths(studentId, monthsBack = 6) {
  const end = new Date()
  const rangeStart = subMonths(startOfMonth(end), monthsBack - 1)
  const { data, error } = await supabase
    .from('billing')
    .select('*')
    .eq('student_id', studentId)
    .gte('month', format(rangeStart, 'yyyy-MM-dd'))
    .lte('month', format(end, 'yyyy-MM-dd'))
    .order('month', { ascending: false })
  if (error) throw error
  return data ?? []
}

export function exportAttendanceCSV(rows) {
  const headers = ['roll_number', 'full_name', 'department', 'room', 'status']
  const lines = [headers.join(',')]
  for (const r of rows) {
    lines.push(
      [csvEscape(r.roll_number), csvEscape(r.full_name), csvEscape(r.department), csvEscape(r.room_number), r.attendance_status].join(
        ','
      )
    )
  }
  return lines.join('\n')
}

export function downloadTextFile(filename, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export async function getDailyAttendanceSummary(rangeStart, rangeEnd) {
  const start = typeof rangeStart === 'string' ? parseISO(rangeStart) : rangeStart
  const end = typeof rangeEnd === 'string' ? parseISO(rangeEnd) : rangeEnd
  const days = eachDayOfInterval({ start, end })
  const result = []
  for (const d of days) {
    const rows = await getAttendanceByDate(d)
    const ins = rows.filter((r) => r.attendance_status === 'in').length
    const outs = rows.filter((r) => r.attendance_status === 'out').length
    result.push({ date: toDateStr(d), inCount: ins, outCount: outs })
  }
  return result
}

export async function getMonthlyBillingSummary() {
  const { data, error } = await supabase.from('billing').select('month, total_amount, is_finalized')
  if (error) throw error
  const byMonth = {}
  for (const r of data ?? []) {
    if (!byMonth[r.month]) {
      byMonth[r.month] = { month: r.month, totalAmount: 0, rowCount: 0, finalizedCount: 0 }
    }
    byMonth[r.month].totalAmount += Number(r.total_amount) || 0
    byMonth[r.month].rowCount += 1
    if (r.is_finalized) byMonth[r.month].finalizedCount += 1
  }
  return Object.values(byMonth)
    .sort((a, b) => b.month.localeCompare(a.month))
    .map((m) => ({
      ...m,
      totalAmount: Math.round(m.totalAmount * 100) / 100,
    }))
}
