import { useEffect, useState } from 'react'
import {
  Users, MapPin, Clock, ExternalLink, Hash, AlertCircle,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const PCO_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pco-proxy`

const TABS = ['Small Groups', 'Planning Center', 'Discord']


// ── Shared helpers ────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-4 border-lux-yellow border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

function EmptyState({ message }) {
  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl p-12 text-center">
      <p className="text-gray-500 font-body text-sm">{message}</p>
    </div>
  )
}

// ── Small Groups ──────────────────────────────────────────────

function GroupCard({ group }) {
  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl p-5 space-y-3">
      <div>
        <h3 className="font-headline text-xl text-white uppercase tracking-wider leading-tight">
          {group.name}
        </h3>
        {group.category && (
          <span className="text-xs font-body text-lux-yellow uppercase tracking-wider">
            {group.category}
          </span>
        )}
      </div>

      {group.description && (
        <p className="text-gray-400 text-sm font-body leading-relaxed">{group.description}</p>
      )}

      <div className="space-y-1.5">
        {group.leader && (
          <div className="flex items-center gap-2 text-gray-400 text-xs font-body">
            <Users size={13} className="flex-shrink-0 text-gray-600" />
            <span>{group.leader}</span>
          </div>
        )}
        {group.schedule && (
          <div className="flex items-center gap-2 text-gray-400 text-xs font-body">
            <Clock size={13} className="flex-shrink-0 text-gray-600" />
            <span>{group.schedule}</span>
          </div>
        )}
        {group.location && (
          <div className="flex items-center gap-2 text-gray-400 text-xs font-body">
            <MapPin size={13} className="flex-shrink-0 text-gray-600" />
            <span>{group.location}</span>
          </div>
        )}
      </div>

      {group.discord_link && (
        <a
          href={group.discord_link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-body text-[#5865F2] hover:text-[#7289da] transition-colors"
        >
          <ExternalLink size={12} />
          Join Discord
        </a>
      )}
    </div>
  )
}

function SmallGroupsTab() {
  const [groups, setGroups]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('small_groups')
      .select('*')
      .order('name')
      .then(({ data }) => {
        setGroups(data ?? [])
        setLoading(false)
      })
  }, [])

  if (loading) return <Spinner />
  if (groups.length === 0) return <EmptyState message="No small groups yet. Add some in the Admin Panel." />

  const categories = [...new Set(groups.map(g => g.category ?? 'General'))].sort()

  return (
    <div className="space-y-8">
      {categories.map(cat => {
        const catGroups = groups.filter(g => (g.category ?? 'General') === cat)
        return (
          <div key={cat}>
            <h2 className="font-headline text-xl text-white uppercase tracking-wider mb-3">{cat}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {catGroups.map(g => <GroupCard key={g.id} group={g} />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Planning Center ───────────────────────────────────────────

function PcoEvent({ event }) {
  const start = event.attributes.starts_at ? new Date(event.attributes.starts_at) : null
  const registrationUrl = event.attributes.registration_url

  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl p-5 flex gap-4">
      {start && (
        <div className="flex-shrink-0 w-14 text-center">
          <p className="font-headline text-2xl text-lux-yellow leading-none">{start.getDate()}</p>
          <p className="text-gray-500 text-xs font-body uppercase tracking-wider">
            {start.toLocaleString('en-US', { month: 'short' })}
          </p>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <h3 className="font-headline text-lg text-white uppercase tracking-wider leading-tight">
          {event.attributes.name}
        </h3>
        {event.attributes.description && (
          <p className="text-gray-400 text-xs font-body mt-1 line-clamp-2 leading-relaxed">
            {event.attributes.description}
          </p>
        )}
        {start && (
          <p className="text-gray-500 text-xs font-body mt-1.5 flex items-center gap-1">
            <Clock size={11} />
            {start.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
          </p>
        )}
        {registrationUrl && (
          <a
            href={registrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-body text-lux-blue hover:underline mt-2"
          >
            Register <ExternalLink size={11} />
          </a>
        )}
      </div>
    </div>
  )
}

function PlanningCenterTab() {
  const [events, setEvents]   = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    fetch(PCO_FUNCTION_URL)
      .then(r => {
        if (!r.ok) throw new Error(`Error ${r.status}`)
        return r.json()
      })
      .then(json => {
        if (json.error) throw new Error(json.error)
        setEvents(json.data ?? [])
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  if (loading) return <Spinner />

  if (error) {
    return (
      <div className="bg-lux-surface border border-lux-border rounded-xl p-8 flex gap-4 items-start">
        <AlertCircle size={20} className="text-lux-yellow flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-white font-body font-semibold text-sm">Could not load Planning Center events</p>
          <p className="text-gray-400 text-sm font-body mt-1">{error}</p>
          <p className="text-gray-500 text-xs font-body mt-2">
            Make sure <code className="text-gray-300">PCO_APP_ID</code> and <code className="text-gray-300">PCO_SECRET</code> are set via <code className="text-gray-300">supabase secrets set</code>.
          </p>
        </div>
      </div>
    )
  }

  if (events.length === 0) return <EmptyState message="No upcoming events in Planning Center." />

  return (
    <div className="space-y-3">
      {events.map(e => <PcoEvent key={e.id} event={e} />)}
    </div>
  )
}

// ── Discord Directory ─────────────────────────────────────────

function DiscordCard({ server }) {
  return (
    <a
      href={server.invite_link}
      target="_blank"
      rel="noopener noreferrer"
      className="bg-lux-surface border border-lux-border rounded-xl p-5 flex items-center gap-4 hover:border-[#5865F2]/50 hover:bg-[#5865F2]/5 transition-all group"
    >
      <div className="w-10 h-10 rounded-xl bg-[#5865F2]/20 flex items-center justify-center flex-shrink-0">
        <Hash size={18} className="text-[#5865F2]" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-body font-semibold group-hover:text-[#7289da] transition-colors truncate">
          {server.name}
        </p>
        {server.member_count != null && (
          <p className="text-gray-500 text-xs font-body mt-0.5">
            {server.member_count.toLocaleString()} members
          </p>
        )}
      </div>
      <ExternalLink size={14} className="text-gray-600 group-hover:text-[#5865F2] flex-shrink-0 transition-colors" />
    </a>
  )
}

function DiscordTab() {
  const [servers, setServers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('discord_servers')
      .select('*')
      .order('category')
      .then(({ data }) => {
        setServers(data ?? [])
        setLoading(false)
      })
  }, [])

  if (loading) return <Spinner />
  if (servers.length === 0) return <EmptyState message="No Discord servers yet. Add some in the Admin Panel." />

  const categories = [...new Set(servers.map(s => s.category))].sort()

  return (
    <div className="space-y-8">
      {categories.map(cat => {
        const catServers = servers.filter(s => s.category === cat)
        return (
          <div key={cat}>
            <h2 className="font-headline text-xl text-white uppercase tracking-wider mb-3">{cat}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {catServers.map(s => <DiscordCard key={s.id} server={s} />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────

export default function Community() {
  const [tab, setTab] = useState('Small Groups')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Community
        </h1>
        <p className="text-gray-500 font-body text-sm mt-1">
          Groups, events, and online spaces.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-lux-surface border border-lux-border rounded-xl p-1 w-fit">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-body transition-all ${
              tab === t
                ? 'bg-lux-yellow text-lux-bg font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Small Groups'    && <SmallGroupsTab />}
      {tab === 'Planning Center' && <PlanningCenterTab />}
      {tab === 'Discord'         && <DiscordTab />}
    </div>
  )
}
