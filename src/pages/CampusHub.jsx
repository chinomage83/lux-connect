import { useEffect, useState, useRef } from 'react'
import { X, Search, ThumbsUp, Heart, Flame, HandMetal, MessageCircle, Send, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

const CATEGORIES = ['All', 'Sermon', 'Worship', 'Kids', 'Streaming', 'Training', 'Testimony']

const REACTIONS = [
  { type: 'like',  emoji: '👍', icon: ThumbsUp,  label: 'Like'  },
  { type: 'love',  emoji: '❤️', icon: Heart,     label: 'Love'  },
  { type: 'fire',  emoji: '🔥', icon: Flame,     label: 'Fire'  },
  { type: 'pray',  emoji: '🙌', icon: HandMetal, label: 'Pray'  },
]

// ── Embed URL helpers ─────────────────────────────────────────

function getEmbedUrl(url) {
  if (!url) return null
  try {
    const u = new URL(url)

    // YouTube
    if (u.hostname.includes('youtube.com') || u.hostname === 'youtu.be') {
      let id = u.hostname === 'youtu.be'
        ? u.pathname.slice(1)
        : u.searchParams.get('v')
      if (!id) {
        // handle /embed/ urls
        const m = u.pathname.match(/\/embed\/([^/?]+)/)
        if (m) id = m[1]
      }
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` : null
    }

    // Vimeo
    if (u.hostname.includes('vimeo.com')) {
      const m = u.pathname.match(/\/(\d+)/)
      return m ? `https://player.vimeo.com/video/${m[1]}?autoplay=1` : null
    }

    // Google Drive
    if (u.hostname === 'drive.google.com') {
      const m = u.pathname.match(/\/d\/([^/]+)/)
      return m ? `https://drive.google.com/file/d/${m[1]}/preview` : null
    }

    // MP4 / direct video — handled separately
    if (url.match(/\.(mp4|webm|ogg)(\?|$)/i)) return url

    return null
  } catch {
    return null
  }
}

function isDirectVideo(url) {
  return /\.(mp4|webm|ogg)(\?|$)/i.test(url ?? '')
}

function getThumbnail(video) {
  if (video.thumbnail) return video.thumbnail
  try {
    const u = new URL(video.url)
    if (u.hostname.includes('youtube.com') || u.hostname === 'youtu.be') {
      let id = u.hostname === 'youtu.be'
        ? u.pathname.slice(1)
        : u.searchParams.get('v')
      if (id) return `https://img.youtube.com/vi/${id}/hqdefault.jpg`
    }
  } catch { /* ignore */ }
  return null
}

// ── Video embed ───────────────────────────────────────────────

function VideoEmbed({ url }) {
  const embedUrl = getEmbedUrl(url)

  if (!embedUrl) {
    return (
      <div className="w-full aspect-video bg-black flex items-center justify-center rounded-xl">
        <p className="text-gray-500 text-sm font-body">Unable to embed this video.</p>
      </div>
    )
  }

  if (isDirectVideo(url)) {
    return (
      <video
        src={embedUrl}
        controls
        autoPlay
        className="w-full aspect-video rounded-xl bg-black"
      />
    )
  }

  return (
    <iframe
      src={embedUrl}
      title="Video player"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className="w-full aspect-video rounded-xl bg-black"
    />
  )
}

// ── Reactions bar ─────────────────────────────────────────────

function ReactionsBar({ videoId }) {
  const { user } = useAuth()
  const [counts, setCounts]   = useState({})
  const [myReactions, setMy] = useState(new Set())

  useEffect(() => {
    if (!videoId) return
    async function load() {
      const { data } = await supabase
        .from('reactions')
        .select('type, user_id')
        .eq('video_id', videoId)
      if (!data) return
      const c = {}
      const mine = new Set()
      data.forEach(r => {
        c[r.type] = (c[r.type] ?? 0) + 1
        if (r.user_id === user?.id) mine.add(r.type)
      })
      setCounts(c)
      setMy(mine)
    }
    load()
  }, [videoId, user?.id])

  async function toggle(type) {
    if (!user) return
    if (myReactions.has(type)) {
      await supabase
        .from('reactions')
        .delete()
        .eq('video_id', videoId)
        .eq('user_id', user.id)
        .eq('type', type)
      setCounts(c => ({ ...c, [type]: Math.max(0, (c[type] ?? 1) - 1) }))
      setMy(s => { const n = new Set(s); n.delete(type); return n })
    } else {
      await supabase.from('reactions').insert({ video_id: videoId, user_id: user.id, type })
      setCounts(c => ({ ...c, [type]: (c[type] ?? 0) + 1 }))
      setMy(s => new Set([...s, type]))
    }
  }

  return (
    <div className="flex gap-2 flex-wrap">
      {REACTIONS.map(r => (
        <button
          key={r.type}
          onClick={() => toggle(r.type)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-body border transition-all ${
            myReactions.has(r.type)
              ? 'bg-lux-yellow/20 border-lux-yellow text-lux-yellow'
              : 'bg-lux-bg border-lux-border text-gray-400 hover:border-gray-500 hover:text-white'
          }`}
        >
          <span>{r.emoji}</span>
          {counts[r.type] ? <span>{counts[r.type]}</span> : null}
        </button>
      ))}
    </div>
  )
}

// ── Comments section ──────────────────────────────────────────

function CommentsSection({ videoId }) {
  const { user, role } = useAuth()
  const [comments, setComments] = useState([])
  const [body, setBody]         = useState('')
  const [submitting, setSub]    = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    if (!videoId) return
    async function load() {
      const { data } = await supabase
        .from('comments')
        .select('id, body, created_at, user_id, profiles(email)')
        .eq('video_id', videoId)
        .order('created_at', { ascending: true })
      setComments(data ?? [])
    }
    load()
  }, [videoId])

  async function submit(e) {
    e.preventDefault()
    if (!body.trim() || !user) return
    setSub(true)
    const { data, error } = await supabase
      .from('comments')
      .insert({ video_id: videoId, user_id: user.id, body: body.trim() })
      .select('id, body, created_at, user_id, profiles(email)')
      .single()
    if (!error && data) {
      setComments(c => [...c, data])
      setBody('')
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    }
    setSub(false)
  }

  async function deleteComment(id) {
    await supabase.from('comments').delete().eq('id', id)
    setComments(c => c.filter(x => x.id !== id))
  }

  return (
    <div className="space-y-4">
      <h3 className="font-headline text-xl text-white uppercase tracking-wider flex items-center gap-2">
        <MessageCircle size={18} className="text-gray-400" />
        Comments {comments.length > 0 && <span className="text-gray-500 text-base">({comments.length})</span>}
      </h3>

      {/* Comment list */}
      <div className="space-y-3 max-h-64 overflow-y-auto scrollbar-thin pr-1">
        {comments.length === 0 && (
          <p className="text-gray-600 text-sm font-body">No comments yet. Be the first!</p>
        )}
        {comments.map(c => (
          <div key={c.id} className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-lux-yellow/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-lux-yellow text-xs font-headline uppercase">
                {c.profiles?.email?.[0] ?? '?'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-white text-xs font-body font-semibold truncate">
                  {c.profiles?.email ?? 'Unknown'}
                </span>
                <span className="text-gray-600 text-xs font-body flex-shrink-0">
                  {new Date(c.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
              <p className="text-gray-300 text-sm font-body mt-0.5 break-words">{c.body}</p>
            </div>
            {(c.user_id === user?.id || role === 'admin') && (
              <button
                onClick={() => deleteComment(c.id)}
                className="text-gray-600 hover:text-red-400 flex-shrink-0 mt-1 transition-colors"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={body}
          onChange={e => setBody(e.target.value)}
          placeholder="Add a comment…"
          className="flex-1 bg-lux-bg border border-lux-border rounded-lg px-3 py-2 text-white text-sm font-body outline-none focus:border-lux-yellow placeholder-gray-600 transition-colors"
        />
        <button
          type="submit"
          disabled={submitting || !body.trim()}
          className="bg-lux-yellow hover:bg-yellow-400 disabled:opacity-40 disabled:cursor-not-allowed text-lux-bg px-3 py-2 rounded-lg transition-colors"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  )
}

// ── Video modal ───────────────────────────────────────────────

function VideoModal({ video, onClose }) {
  // Close on backdrop click
  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose()
  }

  // Close on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 pt-8 overflow-y-auto"
      onClick={handleBackdrop}
    >
      <div className="bg-lux-surface border border-lux-border rounded-2xl w-full max-w-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between p-5 pb-0">
          <div className="pr-4">
            <span className="text-xs font-headline uppercase tracking-wider text-lux-yellow">
              {video.category}
            </span>
            <h2 className="font-headline text-2xl text-white uppercase tracking-wider leading-tight mt-0.5">
              {video.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white transition-colors flex-shrink-0 mt-1"
          >
            <X size={20} />
          </button>
        </div>

        {/* Player */}
        <div className="p-5">
          <VideoEmbed url={video.url} />
        </div>

        {/* Reactions + Comments */}
        <div className="px-5 pb-6 space-y-6 border-t border-lux-border pt-5">
          <ReactionsBar videoId={video.id} />
          <CommentsSection videoId={video.id} />
        </div>
      </div>
    </div>
  )
}

// ── Video card ────────────────────────────────────────────────

function VideoCard({ video, onClick }) {
  const thumb = getThumbnail(video)

  return (
    <button
      onClick={onClick}
      className="bg-lux-surface border border-lux-border rounded-xl overflow-hidden hover:border-lux-yellow/40 transition-all group text-left w-full"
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
            <div className="w-12 h-12 rounded-full bg-lux-yellow/10 flex items-center justify-center">
              <div className="w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-l-[14px] border-l-lux-yellow ml-1" />
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full bg-lux-yellow/90 flex items-center justify-center">
            <div className="w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-l-[14px] border-l-lux-bg ml-1" />
          </div>
        </div>
        <span className="absolute bottom-2 left-2 bg-black/70 text-lux-yellow text-xs font-headline uppercase tracking-wider px-2 py-0.5 rounded">
          {video.category}
        </span>
      </div>
      <div className="p-4">
        <p className="text-white text-sm font-body font-semibold leading-tight line-clamp-2 group-hover:text-lux-yellow transition-colors">
          {video.title}
        </p>
        <p className="text-gray-600 text-xs font-body mt-1">
          {new Date(video.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
      </div>
    </button>
  )
}

// ── Main page ─────────────────────────────────────────────────

export default function CampusHub() {
  const [videos, setVideos]         = useState([])
  const [loading, setLoading]       = useState(true)
  const [category, setCategory]     = useState('All')
  const [search, setSearch]         = useState('')
  const [selected, setSelected]     = useState(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('videos')
        .select('*')
        .order('created_at', { ascending: false })
      setVideos(data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const filtered = videos.filter(v => {
    const matchCat = category === 'All' || v.category === category
    const matchSearch = v.title.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Campus Hub
        </h1>
        <p className="text-gray-500 font-body text-sm mt-1">
          Sermons, worship, training, and more.
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search videos…"
          className="w-full bg-lux-surface border border-lux-border rounded-lg pl-10 pr-4 py-2.5 text-white text-sm font-body outline-none focus:border-lux-yellow placeholder-gray-600 transition-colors"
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
                : 'bg-lux-surface text-gray-400 border-lux-border hover:border-gray-500 hover:text-white'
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
        <div className="bg-lux-surface border border-lux-border rounded-xl p-12 text-center">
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

      {/* Modal */}
      {selected && (
        <VideoModal video={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
