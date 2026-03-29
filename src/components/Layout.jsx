import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  CalendarDays,
  UtensilsCrossed,
  Wallet,
  FileBarChart,
  Settings,
  UserCog,
  LogOut,
} from 'lucide-react'
import { useAuthStore } from '../store/useAuthStore'

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/attendance', label: 'Attendance', icon: ClipboardList },
  { to: '/forecast', label: 'Forecast', icon: CalendarDays },
  { to: '/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/billing', label: 'Billing', icon: Wallet },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/staff', label: 'Staff', icon: UserCog },
]

export default function Layout() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const signOut = useAuthStore((s) => s.signOut)

  const handleLogout = async () => {
    try {
      await signOut()
      toast.success('Signed out')
      navigate('/login', { replace: true })
    } catch (e) {
      toast.error(e.message ?? 'Sign out failed')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-56 shrink-0 bg-green-800 text-white flex flex-col shadow-lg">
        <div className="p-4 border-b border-green-700">
          <p className="text-lg font-semibold tracking-tight">NUST Mess</p>
          <p className="text-xs text-green-200">Hostel Admin</p>
        </div>
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {nav.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? 'bg-green-900 text-white' : 'text-green-100 hover:bg-green-700/80'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0 opacity-90" />
                {item.label}
              </NavLink>
            )
          })}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm">
          <p className="text-sm text-gray-500 truncate" />
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-700 truncate max-w-[200px]">
              {user?.email ?? user?.user_metadata?.full_name ?? 'Admin'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-green-800 bg-green-100 hover:bg-green-200 border border-green-200"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
