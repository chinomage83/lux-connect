import { useEffect, useState } from 'react'
import { Tv2, ExternalLink, Radio } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { VideoCard, VideoModal } from '../components/VideoComponents'

const TWITCH_URL  = 'https://twitch.tv/luxdigitalchurch'
const DISCORD_URL = 'https://discord.gg/luxdigitalchurch'

export default function CampusHub() {
  const [streams, setStreams]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    supabase
      .from('videos')
      .select('*')
      .eq('category', 'Streaming')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setStreams(data ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Campus Hub
        </h1>
        <p className="text-gray-400 font-body text-sm mt-2">
          Twitch, co-streams & watch parties.
        </p>
      </div>

      {/* Twitch live banner */}
      <a
        href={TWITCH_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-5 bg-[#9146FF]/10 border border-[#9146FF]/30 rounded-xl px-6 py-5 hover:bg-[#9146FF]/20 transition-colors group"
      >
        <div className="w-12 h-12 rounded-xl bg-[#9146FF] flex items-center justify-center flex-shrink-0">
          <Tv2 size={22} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-headline text-2xl text-white uppercase tracking-wider leading-none">
            Watch Live on Twitch
          </p>
          <p className="text-gray-400 text-sm font-body mt-1">twitch.tv/luxdigitalchurch</p>
        </div>
        <ExternalLink size={18} className="text-[#9146FF] flex-shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
      </a>

      {/* Discord watch party */}
      <a
        href={DISCORD_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-5 bg-[#5865F2]/10 border border-[#5865F2]/30 rounded-xl px-6 py-5 hover:bg-[#5865F2]/20 transition-colors group"
      >
        <div className="w-12 h-12 rounded-xl bg-[#5865F2] flex items-center justify-center flex-shrink-0">
          <Radio size={22} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-headline text-2xl text-white uppercase tracking-wider leading-none">
            Join Watch Parties
          </p>
          <p className="text-gray-400 text-sm font-body mt-1">Hang out in the Discord during streams</p>
        </div>
        <ExternalLink size={18} className="text-[#5865F2] flex-shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
      </a>

      {/* Past streams */}
      <div>
        <h2 className="font-headline text-2xl text-white uppercase tracking-wider mb-4">
          Past Streams
        </h2>
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-lux-yellow border-t-transparent rounded-full animate-spin" />
          </div>
        ) : streams.length === 0 ? (
          <div className="bg-lux-card border border-lux-border rounded-xl p-10 text-center">
            <p className="text-gray-500 font-body text-sm">
              No past streams yet. Add videos with the "Streaming" category in the Admin Panel.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {streams.map(v => (
              <VideoCard key={v.id} video={v} onClick={() => setSelected(v)} />
            ))}
          </div>
        )}
      </div>

      {selected && <VideoModal video={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
