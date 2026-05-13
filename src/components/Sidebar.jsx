import { NavLink, useNavigate } from 'react-router-dom'
import {
  Home,
  Radio,
  Monitor,
  Users,
  Map,
  BookOpen,
  MessageSquare,
  Baby,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

const NAV_ITEMS = [
  { to: '/home',        label: 'Home',         icon: Home,           roles: null },
  { to: '/campus-hub',  label: 'Campus Hub',   icon: Radio,          roles: null },
  { to: '/videos',      label: 'Videos',       icon: Monitor,        roles: null },
  { to: '/small-groups',label: 'Small Groups', icon: Users,          roles: null },
  { to: '/pathways',    label: 'Pathways',     icon: Map,            roles: null },
  { to: '/leadership',  label: 'Leadership',   icon: BookOpen,       roles: ['leader', 'admin'] },
  { to: '/community',   label: 'Community',    icon: MessageSquare,  roles: null },
  { to: '/lux-kids',    label: 'Lux Kids',     icon: Baby,           roles: ['kids_volunteer', 'parent', 'admin'] },
]

const ADMIN_ITEM = { to: '/admin', label: 'Admin', icon: ShieldCheck, roles: ['admin'] }

function NavItem({ item, onClick }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2 rounded-md text-xs font-headline tracking-widest uppercase transition-all ${
          isActive
            ? 'bg-lux-blue/10 text-white border-l-4 border-lux-blue pl-2'
            : 'text-gray-400 hover:text-white hover:bg-white/5 border-l-4 border-transparent pl-2'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={16} className={`flex-shrink-0 ${isActive ? 'text-lux-yellow' : 'text-lux-yellow/60'}`} />
          <span>{item.label}</span>
        </>
      )}
    </NavLink>
  )
}

export default function Sidebar() {
  const { profile, role, signOut } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  function visibleItems() {
    return NAV_ITEMS.filter(item => !item.roles || item.roles.includes(role))
  }

  const showAdmin = role === 'admin'
  const close = () => setMobileOpen(false)

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-lux-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-lux-yellow flex items-center justify-center flex-shrink-0">
            <Home size={14} className="text-lux-surface" />
          </div>
          <div>
            <p className="font-headline text-lux-yellow text-base uppercase tracking-widest leading-none">
              Lux Connect
            </p>
            <p className="text-gray-500 text-xs font-body mt-0.5 tracking-wider uppercase">Lux Digital Church</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto scrollbar-thin">
        {visibleItems().map(item => (
          <NavItem key={item.to} item={item} onClick={close} />
        ))}

        {showAdmin && (
          <>
            <div className="my-3 border-t border-lux-border" />
            <NavItem item={ADMIN_ITEM} onClick={close} />
          </>
        )}
      </nav>

      {/* User / Sign out */}
      <div className="px-4 py-4 border-t border-lux-border">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-7 h-7 rounded-full bg-lux-yellow/20 flex items-center justify-center flex-shrink-0">
            <span className="text-lux-yellow text-xs font-headline uppercase">
              {profile?.email?.[0] ?? '?'}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-white text-xs font-body font-semibold truncate">
              {profile?.email ?? ''}
            </p>
            <p className="text-gray-500 text-xs font-body capitalize">
              {role?.replace('_', ' ') ?? ''}
            </p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 text-gray-600 hover:text-red-400 text-xs font-body transition-colors w-full"
        >
          <LogOut size={13} />
          Sign out
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 w-10 h-10 bg-lux-surface border border-lux-border rounded-lg flex items-center justify-center text-gray-400 hover:text-white"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-40"
          onClick={close}
        />
      )}

      {/* Mobile drawer */}
      <aside
        className={`lg:hidden fixed top-0 left-0 h-full w-60 bg-lux-surface border-r border-lux-border z-50 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <button
          onClick={close}
          className="absolute top-4 right-4 text-gray-500 hover:text-white"
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
        {sidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 bg-lux-surface border-r border-lux-border flex-shrink-0">
        {sidebarContent}
      </aside>
    </>
  )
}
