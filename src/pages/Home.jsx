import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Video,
  Users,
  Map,
  User,
  Radio,
  Monitor,
  BookOpen,
  MessageSquare,
  Baby,
  ChevronRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="bg-lux-card border border-lux-border rounded-xl p-5 flex items-center gap-4">
      <div className="w-11 h-11 rounded-lg bg-lux-yellow/15 flex items-center justify-center flex-shrink-0">
        <Icon size={20} className="text-lux-yellow" />
      </div>
      <div>
        <p className="font-headline text-3xl text-white leading-none">
          {value ?? <span className="text-gray-600">—</span>}
        </p>
        <p className="text-gray-500 text-xs font-body uppercase tracking-wider mt-0.5">{label}</p>
      </div>
    </div>
  )
}

function ExploreCard({ to, icon: Icon, title, description, roles, userRole }) {
  if (roles && !roles.includes(userRole)) return null
  return (
    <Link
      to={to}
      className="bg-lux-card border border-lux-border rounded-xl px-5 py-4 flex items-center gap-4 hover:border-lux-yellow/40 hover:bg-lux-yellow/5 transition-all group"
    >
      <div className="w-10 h-10 rounded-lg bg-lux-yellow/15 flex items-center justify-center flex-shrink-0">
        <Icon size={18} className="text-lux-yellow" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-headline text-white uppercase tracking-wider text-base leading-none group-hover:text-lux-yellow transition-colors">
          {title}
        </p>
        <p className="text-gray-500 text-xs font-body mt-0.5">{description}</p>
      </div>
      <ChevronRight size={16} className="text-gray-600 flex-shrink-0" />
    </Link>
  )
}

export default function Home() {
  const { role } = useAuth()
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [
        { count: videoCount },
        { count: groupCount },
        { count: pathwayCount },
        { count: memberCount },
      ] = await Promise.all([
        supabase.from('videos').select('*', { count: 'exact', head: true }),
        supabase.from('small_groups').select('*', { count: 'exact', head: true }),
        supabase.from('pathways').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
      ])
      setStats({ videoCount, groupCount, pathwayCount, memberCount })
      setLoading(false)
    }
    load()
  }, [])

  const exploreItems = [
    {
      to: '/campus-hub',
      icon: Radio,
      title: 'Campus Hub',
      description: 'Twitch, co-streams & watch parties',
      roles: null,
    },
    {
      to: '/videos',
      icon: Monitor,
      title: 'Watch Videos',
      description: 'Sermons, kids content, training',
      roles: null,
    },
    {
      to: '/small-groups',
      icon: Users,
      title: 'Small Groups',
      description: 'Find your community',
      roles: null,
    },
    {
      to: '/pathways',
      icon: Map,
      title: 'Training Pathways',
      description: 'Grow and serve',
      roles: null,
    },
    {
      to: '/leadership',
      icon: BookOpen,
      title: 'Leadership',
      description: 'Discipleship training & docs',
      roles: ['leader', 'admin'],
    },
    {
      to: '/community',
      icon: MessageSquare,
      title: 'Discord Community',
      description: 'Online connections',
      roles: null,
    },
    {
      to: '/lux-kids',
      icon: Baby,
      title: 'Lux Kids',
      description: "Children's ministry hub",
      roles: ['kids_volunteer', 'parent', 'admin'],
    },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Welcome to Lux Connect
        </h1>
        <p className="text-gray-400 font-body text-sm mt-2">
          Your central hub for community, growth, and service at Lux Church.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Video}  label="Videos"       value={loading ? null : stats.videoCount}   />
        <StatCard icon={Users}  label="Small Groups" value={loading ? null : stats.groupCount}   />
        <StatCard icon={Map}    label="Pathways"     value={loading ? null : stats.pathwayCount} />
        <StatCard icon={User}   label="Members"      value={loading ? null : stats.memberCount}  />
      </div>

      {/* Explore */}
      <div>
        <h2 className="font-headline text-2xl text-white uppercase tracking-wider mb-4">
          Explore
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {exploreItems.map(item => (
            <ExploreCard key={item.to} {...item} userRole={role} />
          ))}
        </div>
      </div>
    </div>
  )
}
