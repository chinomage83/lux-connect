import { useEffect, useState, useCallback } from 'react'
import {
  Plus, X, Check, CheckCircle2, Circle, ChevronLeft, ChevronRight,
  Download, Upload, ExternalLink, AlertCircle, Users,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

// ── Constants ─────────────────────────────────────────────────

const CONTENT_ORDER = ['parent_video','worship','emily','table_talks','activity','prayers']
const CONTENT_LABELS = {
  parent_video: 'Parent Video',
  worship:      'Worship',
  emily:        'Emily the Elephant',
  table_talks:  'Table Talks',
  activity:     'Activity',
  prayers:      'Daily Prayers',
}

const STATUS_STYLE = {
  planning:      'bg-gray-700/60 text-gray-300',
  in_production: 'bg-lux-yellow/20 text-lux-yellow',
  shipped:       'bg-[#06A7F9]/20 text-[#06A7F9]',
  launched:      'bg-green-900/40 text-green-400',
}
const STATUS_LABEL = {
  planning:      'Planning',
  in_production: 'In Production',
  shipped:       'Shipped',
  launched:      'Launched',
}

const RESOURCE_TYPES = ['activity_sheet','prayer_card','table_talks','welcome_letter','other']
const RESOURCE_LABELS = {
  activity_sheet: 'Activity Sheet',
  prayer_card:    'Prayer Card',
  table_talks:    'Table Talks',
  welcome_letter: 'Welcome Letter',
  other:          'Other',
}

const LANES = ['Leadership','Curriculum','Design','Video','Production','Assembly']
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

// ── Date helpers ──────────────────────────────────────────────

function getMondayOf(date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function toDateStr(date) {
  return date.toISOString().split('T')[0]
}

function addWeeks(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n * 7)
  return d
}

function formatWeek(monday) {
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

// ── Shared UI ─────────────────────────────────────────────────

const KIDS_BLUE = '#06A7F9'

function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-7 h-7 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: `${KIDS_BLUE} transparent transparent transparent` }} />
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

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const fn = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [onClose])
  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 pt-16 overflow-y-auto"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-lux-surface border border-lux-border rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-lux-border">
          <h3 className="font-headline text-xl text-white uppercase tracking-wider">{title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors"><X size={18} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

const inputCls = 'w-full bg-lux-bg border border-lux-border rounded-lg px-3 py-2.5 text-white text-sm font-body outline-none focus:border-[#06A7F9] placeholder-gray-600 transition-colors'
const selectCls = inputCls + ' cursor-pointer'

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-gray-400 text-xs font-body font-semibold uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  )
}

function SaveBtn({ loading, label = 'Save' }) {
  return (
    <button type="submit" disabled={loading}
      className="w-full text-white font-headline uppercase tracking-widest py-2.5 rounded-lg transition-colors text-sm disabled:opacity-40"
      style={{ backgroundColor: KIDS_BLUE }}>
      {loading ? 'Saving…' : label}
    </button>
  )
}

function TypeBadge({ type }) {
  return (
    <span className="text-xs font-headline uppercase tracking-wider px-2 py-0.5 rounded"
      style={{ backgroundColor: `${KIDS_BLUE}25`, color: KIDS_BLUE }}>
      {CONTENT_LABELS[type] ?? type}
    </span>
  )
}

// ── YouTube embed helper ──────────────────────────────────────

function getYouTubeId(url) {
  if (!url) return null
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtube.com')) return u.searchParams.get('v')
    if (u.hostname === 'youtu.be') return u.pathname.slice(1)
  } catch { /* ignore */ }
  return null
}

// ── SECTION 1: Weekly Content ─────────────────────────────────

function ContentCard({ item }) {
  const [expanded, setExpanded] = useState(false)
  const ytId = getYouTubeId(item.url)

  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl overflow-hidden">
      <div className="p-4 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <TypeBadge type={item.content_type} />
          <p className="text-white font-body font-semibold text-sm mt-1.5 leading-tight">{item.title}</p>
          {item.description && <p className="text-gray-500 text-xs font-body mt-1 leading-relaxed">{item.description}</p>}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {item.url && !ytId && (
            <a href={item.url} target="_blank" rel="noopener noreferrer"
              className="text-xs font-body flex items-center gap-1 transition-colors hover:underline"
              style={{ color: KIDS_BLUE }}>
              Open <ExternalLink size={11} />
            </a>
          )}
          {ytId && (
            <button onClick={() => setExpanded(v => !v)}
              className="text-xs font-body px-2.5 py-1 rounded-lg border transition-colors"
              style={expanded
                ? { backgroundColor: `${KIDS_BLUE}20`, borderColor: KIDS_BLUE, color: KIDS_BLUE }
                : { borderColor: '#444', color: '#9ca3af' }}>
              {expanded ? 'Hide' : 'Watch'}
            </button>
          )}
        </div>
      </div>
      {expanded && ytId && (
        <div className="px-4 pb-4">
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?rel=0`}
            title={item.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full aspect-video rounded-lg bg-black"
          />
        </div>
      )}
    </div>
  )
}

function AddContentForm({ weekStart, onSave }) {
  const { user } = useAuth()
  const [form, setForm] = useState({ content_type: 'parent_video', title: '', url: '', description: '' })
  const [saving, setSaving] = useState(false)
  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('luxkids_content').insert({
      week_start: weekStart,
      content_type: form.content_type,
      title: form.title.trim(),
      url: form.url.trim() || null,
      description: form.description.trim() || null,
      posted_by: user.id,
    })
    onSave()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Type">
        <select className={selectCls} value={form.content_type} onChange={e => set('content_type', e.target.value)}>
          {CONTENT_ORDER.map(t => <option key={t} value={t}>{CONTENT_LABELS[t]}</option>)}
        </select>
      </Field>
      <Field label="Title"><input className={inputCls} value={form.title} onChange={e => set('title', e.target.value)} required /></Field>
      <Field label="URL (YouTube, Google Drive, or direct link)">
        <input className={inputCls} value={form.url} onChange={e => set('url', e.target.value)} placeholder="https://…" />
      </Field>
      <Field label="Description (optional)">
        <textarea className={inputCls + ' resize-none'} rows={2} value={form.description} onChange={e => set('description', e.target.value)} />
      </Field>
      <SaveBtn loading={saving} label="Post Content" />
    </form>
  )
}

function WeeklyContentTab() {
  const { role } = useAuth()
  const [monday, setMonday] = useState(() => getMondayOf(new Date()))
  const [items, setItems]   = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal]   = useState(false)
  const canPost = role === 'admin' || role === 'kids_team'

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('luxkids_content')
      .select('*')
      .eq('week_start', toDateStr(monday))
      .order('created_at')
    setItems(data ?? [])
    setLoading(false)
  }, [monday])

  useEffect(() => { load() }, [load])

  // Sort by defined content order
  const sorted = [...items].sort((a, b) =>
    CONTENT_ORDER.indexOf(a.content_type) - CONTENT_ORDER.indexOf(b.content_type)
  )

  return (
    <div className="space-y-4">
      {/* Week navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => setMonday(d => addWeeks(d, -1))}
            className="p-1.5 text-gray-500 hover:text-white border border-lux-border rounded-lg transition-colors">
            <ChevronLeft size={16} />
          </button>
          <span className="text-white text-sm font-body font-semibold">{formatWeek(monday)}</span>
          <button onClick={() => setMonday(d => addWeeks(d, 1))}
            className="p-1.5 text-gray-500 hover:text-white border border-lux-border rounded-lg transition-colors">
            <ChevronRight size={16} />
          </button>
        </div>
        {canPost && (
          <button onClick={() => setModal(true)}
            className="flex items-center gap-1.5 text-white font-body text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
            style={{ backgroundColor: KIDS_BLUE }}>
            <Plus size={14} /> Post Content
          </button>
        )}
      </div>

      {loading ? <Spinner /> : sorted.length === 0 ? (
        <EmptyState message="No content posted for this week yet." />
      ) : (
        <div className="space-y-3">
          {sorted.map(item => <ContentCard key={item.id} item={item} />)}
        </div>
      )}

      {modal && (
        <Modal title="Post Weekly Content" onClose={() => setModal(false)}>
          <AddContentForm weekStart={toDateStr(monday)} onSave={() => { setModal(false); load() }} />
        </Modal>
      )}
    </div>
  )
}

// ── SECTION 2: Resource Library ───────────────────────────────

function ResourceCard({ resource }) {
  const [downloading, setDownloading] = useState(false)

  async function download() {
    if (!resource.file_url) return
    setDownloading(true)
    const { data, error } = await supabase.storage
      .from('luxkids-resources')
      .createSignedUrl(resource.file_url, 60)
    if (!error && data?.signedUrl) {
      window.open(data.signedUrl, '_blank')
    }
    setDownloading(false)
  }

  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl p-4 flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${KIDS_BLUE}20` }}>
        <Download size={16} style={{ color: KIDS_BLUE }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-body font-semibold leading-tight">{resource.title}</p>
        {resource.description && <p className="text-gray-500 text-xs font-body mt-0.5">{resource.description}</p>}
        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          <span className="text-xs font-body px-2 py-0.5 rounded bg-lux-bg border border-lux-border text-gray-400">
            {RESOURCE_LABELS[resource.resource_type] ?? resource.resource_type}
          </span>
          {resource.month && resource.year && (
            <span className="text-gray-600 text-xs font-body">
              {MONTHS[resource.month - 1]} {resource.year}
            </span>
          )}
        </div>
      </div>
      {resource.file_url && (
        <button onClick={download} disabled={downloading}
          className="flex-shrink-0 text-xs font-body px-2.5 py-1.5 rounded-lg border transition-colors disabled:opacity-40"
          style={{ borderColor: KIDS_BLUE, color: KIDS_BLUE }}>
          {downloading ? '…' : 'Download'}
        </button>
      )}
    </div>
  )
}

function UploadResourceForm({ onSave }) {
  const { user } = useAuth()
  const [form, setForm] = useState({ title: '', description: '', resource_type: 'activity_sheet', month: '', year: new Date().getFullYear() })
  const [file, setFile]   = useState(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr]     = useState(null)
  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    let fileUrl = null

    if (file) {
      const path = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`
      const { error: upErr } = await supabase.storage.from('luxkids-resources').upload(path, file)
      if (upErr) { setErr(upErr.message); setSaving(false); return }
      fileUrl = path
    }

    await supabase.from('luxkids_resources').insert({
      title: form.title.trim(),
      description: form.description.trim() || null,
      resource_type: form.resource_type,
      month: form.month ? parseInt(form.month) : null,
      year: form.year ? parseInt(form.year) : null,
      file_url: fileUrl,
      uploaded_by: user.id,
    })
    onSave()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Title"><input className={inputCls} value={form.title} onChange={e => set('title', e.target.value)} required /></Field>
      <Field label="Type">
        <select className={selectCls} value={form.resource_type} onChange={e => set('resource_type', e.target.value)}>
          {RESOURCE_TYPES.map(t => <option key={t} value={t}>{RESOURCE_LABELS[t]}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Month">
          <select className={selectCls} value={form.month} onChange={e => set('month', e.target.value)}>
            <option value="">Any</option>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </Field>
        <Field label="Year">
          <input className={inputCls} type="number" value={form.year} onChange={e => set('year', e.target.value)} />
        </Field>
      </div>
      <Field label="Description (optional)">
        <textarea className={inputCls + ' resize-none'} rows={2} value={form.description} onChange={e => set('description', e.target.value)} />
      </Field>
      <Field label="File">
        <input type="file" onChange={e => setFile(e.target.files[0])}
          className="w-full text-sm font-body text-gray-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:text-lux-bg cursor-pointer"
          style={{ '--file-bg': KIDS_BLUE }}
        />
      </Field>
      {err && <p className="text-red-400 text-xs font-body">{err}</p>}
      <SaveBtn loading={saving} label="Upload Resource" />
    </form>
  )
}

function ResourcesTab() {
  const { role } = useAuth()
  const [resources, setResources] = useState([])
  const [loading, setLoading]     = useState(true)
  const [filterType, setFilterType] = useState('all')
  const [filterMonth, setFilterMonth] = useState('')
  const [modal, setModal]         = useState(false)
  const canUpload = role === 'admin' || role === 'kids_team'

  const load = useCallback(async () => {
    const { data } = await supabase.from('luxkids_resources').select('*').order('created_at', { ascending: false })
    setResources(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = resources.filter(r => {
    const matchType  = filterType === 'all' || r.resource_type === filterType
    const matchMonth = !filterMonth || r.month === parseInt(filterMonth)
    return matchType && matchMonth
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2 flex-wrap">
          <select className="bg-lux-surface border border-lux-border rounded-lg px-3 py-2 text-sm font-body text-gray-300 outline-none focus:border-[#06A7F9] cursor-pointer"
            value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="all">All Types</option>
            {RESOURCE_TYPES.map(t => <option key={t} value={t}>{RESOURCE_LABELS[t]}</option>)}
          </select>
          <select className="bg-lux-surface border border-lux-border rounded-lg px-3 py-2 text-sm font-body text-gray-300 outline-none focus:border-[#06A7F9] cursor-pointer"
            value={filterMonth} onChange={e => setFilterMonth(e.target.value)}>
            <option value="">All Months</option>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </div>
        {canUpload && (
          <button onClick={() => setModal(true)}
            className="flex items-center gap-1.5 text-white font-body text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
            style={{ backgroundColor: KIDS_BLUE }}>
            <Upload size={14} /> Upload
          </button>
        )}
      </div>

      {loading ? <Spinner /> : filtered.length === 0 ? (
        <EmptyState message="No resources yet." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map(r => <ResourceCard key={r.id} resource={r} />)}
        </div>
      )}

      {modal && (
        <Modal title="Upload Resource" onClose={() => setModal(false)}>
          <UploadResourceForm onSave={() => { setModal(false); load() }} />
        </Modal>
      )}
    </div>
  )
}

// ── SECTION 3: Production Tracker ────────────────────────────

function ChecklistItem({ item, onToggle }) {
  const today = new Date()
  const overdue = !item.completed && (() => {
    const d = item.deadline_label
    const match = d.match(/(\d+)(?:st|nd|rd|th)/)
    if (!match) return false
    const day = parseInt(match[1])
    // "By 1st" / "By 1st" = next month threshold — not overdue unless month has passed
    if (d.includes('1st') && day === 1) return false
    return today.getDate() > day
  })()

  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border transition-all ${
      item.completed
        ? 'border-green-800/40 bg-green-950/20'
        : overdue
        ? 'border-[#F95806]/40 bg-[#F95806]/5'
        : 'border-lux-border bg-lux-bg'
    }`}>
      <button onClick={() => onToggle(item)} className="flex-shrink-0 mt-0.5">
        {item.completed
          ? <CheckCircle2 size={18} className="text-green-400" />
          : <Circle size={18} className={overdue ? 'text-[#F95806]' : 'text-gray-500'} />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-body leading-tight ${item.completed ? 'line-through text-gray-500' : overdue ? 'text-[#F95806]' : 'text-white'}`}>
          {item.task}
        </p>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className={`text-xs font-body px-1.5 py-0.5 rounded ${item.owner_role === 'admin' ? 'bg-lux-yellow/10 text-lux-yellow' : 'bg-[#06A7F9]/10 text-[#06A7F9]'}`}>
            {item.owner_role === 'admin' ? 'Pastor' : 'Team'}
          </span>
          <span className="text-gray-600 text-xs font-body">{item.deadline_label}</span>
          {item.completed && item.completed_at && (
            <span className="text-gray-600 text-xs font-body">
              ✓ {new Date(item.completed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function MonthCard({ monthData, checklist, onCheckToggle, onStatusChange }) {
  const { role } = useAuth()
  const canEdit = role === 'admin' || role === 'kids_team'
  const completed = checklist.filter(i => i.completed).length
  const total = checklist.length
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100)
  const monthName = monthData
    ? `${MONTHS[monthData.month - 1]} ${monthData.year}`
    : 'Not set up'

  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-lux-border">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-headline text-2xl text-white uppercase tracking-wider leading-none">{monthName}</h3>
          {monthData && (
            canEdit ? (
              <select
                value={monthData.status}
                onChange={e => onStatusChange(monthData.id, e.target.value)}
                className="text-xs font-body px-2 py-1 rounded-lg border border-lux-border bg-lux-bg text-white outline-none focus:border-[#06A7F9] cursor-pointer"
              >
                {Object.keys(STATUS_LABEL).map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            ) : (
              <span className={`text-xs font-headline uppercase tracking-wider px-2 py-1 rounded-lg ${STATUS_STYLE[monthData.status]}`}>
                {STATUS_LABEL[monthData.status]}
              </span>
            )
          )}
        </div>

        {monthData && (
          <div className="mt-3 space-y-1">
            {monthData.theme && (
              <p className="text-gray-300 text-xs font-body">
                <span className="text-gray-500">Theme: </span>{monthData.theme}
              </p>
            )}
            {monthData.scripture && (
              <p className="text-gray-300 text-xs font-body">
                <span className="text-gray-500">Scripture: </span>{monthData.scripture}
              </p>
            )}
            {monthData.rnm_series && (
              <p className="text-gray-300 text-xs font-body">
                <span className="text-gray-500">RNM: </span>{monthData.rnm_series}
              </p>
            )}
            {monthData.ship_date && (
              <p className="text-gray-300 text-xs font-body">
                <span className="text-gray-500">Ships: </span>
                {new Date(monthData.ship_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
              </p>
            )}
          </div>
        )}

        {/* Progress bar */}
        {total > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-gray-500 text-xs font-body">Progress</span>
              <span className="text-gray-400 text-xs font-body">{completed}/{total} · {pct}%</span>
            </div>
            <div className="h-2 bg-lux-bg rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: pct === 100 ? '#4ade80' : KIDS_BLUE }} />
            </div>
          </div>
        )}
      </div>

      {/* Checklist */}
      <div className="p-4 space-y-2 flex-1 overflow-y-auto max-h-[480px] scrollbar-thin">
        {checklist.length === 0 ? (
          <p className="text-gray-600 text-xs font-body text-center py-4">No checklist for this month.</p>
        ) : (
          checklist.map(item => (
            <ChecklistItem key={item.id} item={item} onToggle={onCheckToggle} />
          ))
        )}
      </div>
    </div>
  )
}

function ProductionTrackerTab() {
  const { user } = useAuth()
  const [months, setMonths]     = useState([])
  const [checklist, setChecklist] = useState([])
  const [loading, setLoading]   = useState(true)

  const now = new Date()
  const thisMonth = now.getMonth() + 1
  const thisYear  = now.getFullYear()
  const nextMonth = thisMonth === 12 ? 1 : thisMonth + 1
  const nextYear  = thisMonth === 12 ? thisYear + 1 : thisYear

  const load = useCallback(async () => {
    const [{ data: mData }, { data: cData }] = await Promise.all([
      supabase.from('luxkids_months').select('*')
        .or(`and(month.eq.${thisMonth},year.eq.${thisYear}),and(month.eq.${nextMonth},year.eq.${nextYear})`),
      supabase.from('luxkids_checklist').select('*')
        .or(`and(month.eq.${thisMonth},year.eq.${thisYear}),and(month.eq.${nextMonth},year.eq.${nextYear})`)
        .order('sort_order'),
    ])
    setMonths(mData ?? [])
    setChecklist(cData ?? [])
    setLoading(false)
  }, [thisMonth, thisYear, nextMonth, nextYear])

  useEffect(() => { load() }, [load])

  async function handleCheckToggle(item) {
    if (item.completed) {
      await supabase.from('luxkids_checklist').update({
        completed: false, completed_by: null, completed_at: null
      }).eq('id', item.id)
    } else {
      await supabase.from('luxkids_checklist').update({
        completed: true, completed_by: user.id, completed_at: new Date().toISOString()
      }).eq('id', item.id)
    }
    setChecklist(prev => prev.map(i =>
      i.id === item.id
        ? { ...i, completed: !item.completed, completed_by: item.completed ? null : user.id, completed_at: item.completed ? null : new Date().toISOString() }
        : i
    ))
  }

  async function handleStatusChange(monthId, status) {
    await supabase.from('luxkids_months').update({ status }).eq('id', monthId)
    setMonths(prev => prev.map(m => m.id === monthId ? { ...m, status } : m))
  }

  const getMonth = (m, y) => months.find(x => x.month === m && x.year === y) ?? null
  const getChecklist = (m, y) => checklist.filter(x => x.month === m && x.year === y)

  if (loading) return <Spinner />

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <MonthCard
        monthData={getMonth(thisMonth, thisYear)}
        checklist={getChecklist(thisMonth, thisYear)}
        onCheckToggle={handleCheckToggle}
        onStatusChange={handleStatusChange}
      />
      <MonthCard
        monthData={getMonth(nextMonth, nextYear)}
        checklist={getChecklist(nextMonth, nextYear)}
        onCheckToggle={handleCheckToggle}
        onStatusChange={handleStatusChange}
      />
    </div>
  )
}

// ── SECTION 4: Team Directory ─────────────────────────────────

function TeamTab() {
  const { role: myRole } = useAuth()
  const [members, setMembers] = useState([])
  const [lanes, setLanes]     = useState({}) // { user_id: lane }
  const [loading, setLoading] = useState(true)
  const canEdit = myRole === 'admin'

  const load = useCallback(async () => {
    const [{ data: profiles }, { data: laneData }] = await Promise.all([
      supabase.from('profiles').select('*').in('role', ['kids_team', 'admin']).order('role'),
      supabase.from('luxkids_team_lanes').select('*'),
    ])
    setMembers(profiles ?? [])
    const laneMap = {}
    for (const l of laneData ?? []) laneMap[l.user_id] = l.lane
    setLanes(laneMap)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function setLane(userId, lane) {
    await supabase.from('luxkids_team_lanes').upsert({ user_id: userId, lane }, { onConflict: 'user_id' })
    setLanes(prev => ({ ...prev, [userId]: lane }))
  }

  if (loading) return <Spinner />
  if (members.length === 0) return <EmptyState message="No kids_team or admin members found." />

  return (
    <div className="space-y-2">
      {members.map(m => (
        <div key={m.id} className="bg-lux-surface border border-lux-border rounded-xl px-4 py-3 flex items-center gap-4">
          <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${KIDS_BLUE}20` }}>
            <span className="font-headline text-sm uppercase" style={{ color: KIDS_BLUE }}>
              {m.email[0]}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-body font-semibold truncate">{m.email}</p>
            <p className="text-gray-500 text-xs font-body capitalize">{m.role.replace('_', ' ')}</p>
          </div>
          {canEdit ? (
            <select
              value={lanes[m.id] ?? ''}
              onChange={e => setLane(m.id, e.target.value)}
              className="bg-lux-bg border border-lux-border rounded-lg px-2 py-1.5 text-xs font-body text-white outline-none focus:border-[#06A7F9] cursor-pointer"
            >
              <option value="">No Lane</option>
              {LANES.map(l => <option key={l}>{l}</option>)}
            </select>
          ) : (
            <span className="text-xs font-body px-2 py-1 rounded bg-lux-bg border border-lux-border text-gray-400">
              {lanes[m.id] ?? 'No lane'}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

// ── SECTION 5: Families ───────────────────────────────────────

function FamiliesTab() {
  const [families, setFamilies] = useState([])
  const [loading, setLoading]   = useState(true)
  const { user } = useAuth()

  const load = useCallback(async () => {
    const { data } = await supabase.from('luxkids_families').select('*, profiles(email)').order('created_at', { ascending: false })
    setFamilies(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function update(id, patch) {
    await supabase.from('luxkids_families').update(patch).eq('id', id)
    setFamilies(prev => prev.map(f => f.id === id ? { ...f, ...patch } : f))
  }

  async function approve(f) {
    const patch = { approved: !f.approved, approved_by: !f.approved ? user.id : null }
    await update(f.id, patch)
  }

  if (loading) return <Spinner />
  if (families.length === 0) return <EmptyState message="No families registered yet." />

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-lux-border">
            {['Family','Email','Children','Scholarship','Subscription','Approved',''].map(h => (
              <th key={h} className="px-4 py-2.5 text-left text-xs font-body font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {families.map(f => (
            <tr key={f.id} className="border-b border-lux-border hover:bg-white/[0.02]">
              <td className="px-4 py-3 text-white text-sm font-body font-semibold">{f.family_name}</td>
              <td className="px-4 py-3 text-gray-400 text-sm font-body">{f.profiles?.email ?? '—'}</td>
              <td className="px-4 py-3 text-gray-400 text-sm font-body">{f.child_count}</td>
              <td className="px-4 py-3">
                <button onClick={() => update(f.id, { scholarship: !f.scholarship })}
                  className={`text-xs px-2 py-1 rounded font-body border transition-colors ${f.scholarship ? 'border-lux-yellow/50 text-lux-yellow bg-lux-yellow/10' : 'border-lux-border text-gray-500 hover:text-white'}`}>
                  {f.scholarship ? 'Yes' : 'No'}
                </button>
              </td>
              <td className="px-4 py-3">
                <button onClick={() => update(f.id, { subscription_active: !f.subscription_active })}
                  className={`text-xs px-2 py-1 rounded font-body border transition-colors ${f.subscription_active ? 'border-green-700 text-green-400 bg-green-900/20' : 'border-lux-border text-gray-500 hover:text-white'}`}>
                  {f.subscription_active ? 'Active' : 'Inactive'}
                </button>
              </td>
              <td className="px-4 py-3">
                <button onClick={() => approve(f)}
                  className={`text-xs px-2 py-1 rounded font-body border transition-colors ${f.approved ? 'border-[#06A7F9]/50 text-[#06A7F9] bg-[#06A7F9]/10' : 'border-lux-border text-gray-500 hover:text-white'}`}>
                  {f.approved ? 'Approved' : 'Pending'}
                </button>
              </td>
              <td className="px-4 py-3 text-right">
                <a href="https://people.planningcenter.com" target="_blank" rel="noopener noreferrer"
                  className="text-xs font-body flex items-center gap-1 justify-end transition-colors hover:underline"
                  style={{ color: KIDS_BLUE }}>
                  PCO <ExternalLink size={11} />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────

export default function LuxKids() {
  const { role } = useAuth()
  const isKidsTeam = role === 'admin' || role === 'kids_team'
  const isAdmin    = role === 'admin'

  const TABS = [
    { id: 'content',    label: 'Weekly Content',      show: true },
    { id: 'resources',  label: 'Resources',            show: true },
    { id: 'tracker',    label: 'Production Tracker',   show: isKidsTeam },
    { id: 'team',       label: 'Team',                 show: isKidsTeam },
    { id: 'families',   label: 'Families',             show: isAdmin },
  ].filter(t => t.show)

  const [tab, setTab] = useState('content')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${KIDS_BLUE}20` }}>
          <span className="font-headline text-xl leading-none" style={{ color: KIDS_BLUE }}>K</span>
        </div>
        <div>
          <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
            Lux Kids
          </h1>
          <p className="text-gray-500 font-body text-sm mt-0.5">Operations hub for the Kids ministry.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-lux-surface border border-lux-border rounded-xl p-1 flex-wrap">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-body transition-all ${
              tab === t.id ? 'text-lux-bg font-semibold' : 'text-gray-400 hover:text-white'
            }`}
            style={tab === t.id ? { backgroundColor: KIDS_BLUE } : {}}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === 'content'   && <WeeklyContentTab />}
      {tab === 'resources' && <ResourcesTab />}
      {tab === 'tracker'   && <ProductionTrackerTab />}
      {tab === 'team'      && <TeamTab />}
      {tab === 'families'  && <FamiliesTab />}
    </div>
  )
}
