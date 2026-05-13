import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Video,
  Users,
  Star,
  Baby,
  ShieldCheck,
  MapPin,
  Tv2,
  ExternalLink,
  Pin,
  ChevronRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

// ── Stat card ────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl p-5 flex items-center gap-4">
      <div
        className="w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${color}20` }}
      >
        <Icon size={20} style={{ color }} />
      </div>
      <div>
        <p className="text-gray-500 text-xs font-body uppercase tracking-wider">{label}</p>
        <p className="font-headline text-3xl text-white leading-none mt-0.5">
          {value ?? <span className="text-gray-600">—</span>}
        </p>
      </div>
    </div>
  )
}

// ── Twitch live banner ────────────────────────────────────────
function TwitchBanner() {
  return (
    <a
      href="https://twitch.tv/luxdigitalchurch"
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-4 bg-[#9146FF]/10 border border-[#9146FF]/30 rounded-xl px-5 py-4 hover:bg-[#9146FF]/20 transition-colors group"
    >
      <div className="w-10 h-10 rounded-lg bg-[#9146FF] flex items-center justify-center flex-shrink-0">
        <Tv2 size={18} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-headline text-lg text-white uppercase tracking-wider leading-none">
          Watch Live on Twitch
        </p>
        <p className="text-gray-400 text-xs font-body mt-0.5">twitch.tv/luxdigitalchurch</p>
      </div>
      <ExternalLink
        size={16}
        className="text-[#9146FF] flex-shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
      />
    </a>
  )
}

// ── Quick nav card ────────────────────────────────────────────
function QuickCard({ to, icon: Icon, label, color }) {
  return (
    <Link
      to={to}
      className="bg-lux-surface border border-lux-border rounded-xl p-5 flex flex-col items-center gap-3 hover:border-lux-yellow/40 hover:bg-lux-yellow/5 transition-all group"
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${color}20` }}
      >
        <Icon size={22} style={{ color }} />
      </div>
      <p className="font-headline text-sm text-white uppercase tracking-wider text-center leading-tight group-hover:text-lux-yellow transition-colors">
        {label}
      </p>
    </Link>
  )
}

// ── Announcement card ─────────────────────────────────────────
function AnnouncementCard({ item }) {
  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl p-5">
      <div className="flex items-start gap-3">
        {item.pinned && (
          <Pin size={14} className="text-lux-yellow flex-shrink-0 mt-1" />
        )}
        <div className="min-w-0">
          <h3 className="font-headline text-lg text-white uppercase tracking-wider leading-tight">
            {item.title}
          </h3>
          <p className="text-gray-400 text-sm font-body mt-1 leading-relaxed">{item.body}</p>
          <p className="text-gray-600 text-xs font-body mt-2">
            {new Date(item.created_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
        </div>
      </div>
    </div>
  )
}

// ── Featured video card ───────────────────────────────────────
function VideoCard({ video }) {
  const thumb = video.thumbnail || youtubeThumbnail(video.url)

  return (
    <Link
      to="/campus-hub"
      className="bg-lux-surface border border-lux-border rounded-xl overflow-hidden hover:border-lux-yellow/40 transition-colors group"
    >
      <div className="aspect-video bg-lux-bg relative overflow-hidden">
        {thumb ? (
          <img
            src={thumb}
            alt={video.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Video size={32} className="text-gray-600" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <span className="absolute bottom-2 left-2 bg-lux-yellow text-lux-bg text-xs font-headline uppercase tracking-wider px-2 py-0.5 rounded">
          {video.category}
        </span>
      </div>
      <div className="p-4">
        <p className="text-white text-sm font-body font-semibold leading-tight line-clamp-2 group-hover:text-lux-yellow transition-colors">
          {video.title}
        </p>
      </div>
    </Link>
  )
}

function youtubeThumbnail(url) {
  try {
    const u = new URL(url)
    let id = null
    if (u.hostname.includes('youtube.com')) id = u.searchParams.get('v')
    else if (u.hostname === 'youtu.be') id = u.pathname.slice(1)
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null
  } catch {
    return null
  }
}

// ── Main page ─────────────────────────────────────────────────
export default function Home() {
  const { role } = useAuth()

  const [stats, setStats]               = useState({})
  const [announcements, setAnnouncements] = useState([])
  const [featured, setFeatured]         = useState([])
  const [loading, setLoading]           = useState(true)

  useEffect(() => {
    async function load() {
      const [
        { count: videoCount },
        { count: groupCount },
        { count: pathwayCount },
        { count: memberCount },
        { data: announceData },
        { data: featuredData },
      ] = await Promise.all([
        supabase.from('videos').select('*', { count: 'exact', head: true }),
        supabase.from('small_groups').select('*', { count: 'exact', head: true }),
        supabase.from('pathways').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase
          .from('announcements')
          .select('*')
          .eq('pinned', true)
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('videos')
          .select('*')
          .eq('featured', true)
          .order('created_at', { ascending: false })
          .limit(4),
      ])

      setStats({ videoCount, groupCount, pathwayCount, memberCount })
      setAnnouncements(announceData ?? [])
      setFeatured(featuredData ?? [])
      setLoading(false)
    }

    load()
  }, [])

  const quickLinks = [
    { to: '/campus-hub', icon: Video,      label: 'Campus Hub',  color: '#06A7F9', roles: null },
    { to: '/leadership', icon: Star,       label: 'Leadership',  color: '#FABB26', roles: ['leader', 'admin'] },
    { to: '/community',  icon: Users,      label: 'Community',   color: '#F95806', roles: null },
    { to: '/lux-kids',   icon: Baby,       label: 'Lux Kids',    color: '#06A7F9', roles: ['kids_volunteer', 'parent', 'admin'] },
    { to: '/admin',      icon: ShieldCheck, label: 'Admin Panel', color: '#F95806', roles: ['admin'] },
  ].filter(l => !l.roles || l.roles.includes(role))

  return (
    <div className="space-y-8">

      {/* Header */}
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Welcome Home
        </h1>
        <p className="text-gray-500 font-body text-sm mt-1">
          Your hub for everything Lux Digital Church.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Video}   label="Videos"   value={loading ? null : stats.videoCount}   color="#06A7F9" />
        <StatCard icon={MapPin}  label="Groups"   value={loading ? null : stats.groupCount}   color="#F95806" />
        <StatCard icon={Star}    label="Pathways" value={loading ? null : stats.pathwayCount} color="#FABB26" />
        <StatCard icon={Users}   label="Members"  value={loading ? null : stats.memberCount}  color="#06A7F9" />
      </div>

      {/* Quick nav */}
      <div>
        <h2 className="font-headline text-2xl text-white uppercase tracking-wider mb-3">
          Quick Nav
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {quickLinks.map(l => (
            <QuickCard key={l.to} {...l} />
          ))}
        </div>
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <div>
          <h2 className="font-headline text-2xl text-white uppercase tracking-wider mb-3">
            Pinned Announcements
          </h2>
          <div className="space-y-3">
            {announcements.map(a => (
              <AnnouncementCard key={a.id} item={a} />
            ))}
          </div>
        </div>
      )}

      {/* Featured videos */}
      {featured.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline text-2xl text-white uppercase tracking-wider">
              Featured Videos
            </h2>
            <Link
              to="/campus-hub"
              className="flex items-center gap-1 text-lux-yellow text-xs font-body hover:underline"
            >
              View all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map(v => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        </div>
      )}

      {/* Empty state when no announcements or featured */}
      {!loading && announcements.length === 0 && featured.length === 0 && (
        <div className="bg-lux-surface border border-lux-border rounded-xl p-8 text-center">
          <p className="text-gray-500 font-body text-sm">
            No announcements or featured videos yet. Add some in the Admin Panel.
          </p>
        </div>
      )}

    </div>
  )
}
