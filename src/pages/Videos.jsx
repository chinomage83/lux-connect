import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { VideoCard, VideoModal } from '../components/VideoComponents'

const CATEGORIES = ['All', 'Sermon', 'Worship', 'Kids', 'Streaming', 'Training', 'Testimony']

export default function Videos() {
  const [videos, setVideos]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [category, setCategory] = useState('All')
  const [search, setSearch]     = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    supabase
      .from('videos')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setVideos(data ?? [])
        setLoading(false)
      })
  }, [])

  const filtered = videos.filter(v => {
    const matchCat    = category === 'All' || v.category === category
    const matchSearch = v.title.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Videos
        </h1>
        <p className="text-gray-400 font-body text-sm mt-2">
          Sermons, worship, kids content, training, and more.
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search videos…"
          className="w-full bg-lux-card border border-lux-border rounded-lg pl-10 pr-4 py-2.5 text-white text-sm font-body outline-none focus:border-lux-yellow placeholder-gray-600 transition-colors"
        />
      </div>

      {/* Category filters */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-sm font-body border transition-all ${
              category === cat
                ? 'bg-lux-yellow text-lux-bg border-lux-yellow font-semibold'
                : 'bg-lux-card text-gray-400 border-lux-border hover:border-gray-500 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-lux-yellow border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-lux-card border border-lux-border rounded-xl p-12 text-center">
          <p className="text-gray-500 font-body text-sm">
            {videos.length === 0
              ? 'No videos yet. Add some in the Admin Panel.'
              : 'No videos match your search.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(v => (
            <VideoCard key={v.id} video={v} onClick={() => setSelected(v)} />
          ))}
        </div>
      )}

      {selected && <VideoModal video={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
