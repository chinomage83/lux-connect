import { useEffect, useState, useCallback } from 'react'
import {
  Plus, Pencil, Trash2, X, ChevronDown, ChevronUp,
  Check, Mail, ShieldCheck,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const TABS = ['Videos', 'Announcements', 'Groups', 'Discord', 'Pathways', 'Users']

const VIDEO_CATEGORIES   = ['Sermon', 'Worship', 'Kids', 'Streaming', 'Training', 'Testimony']
const ANNOUNCE_AUDIENCES = ['all', 'admin', 'leader', 'host', 'kids_volunteer', 'parent']
const USER_ROLES         = ['admin', 'leader', 'host', 'kids_volunteer', 'parent']
const ROLE_LABELS        = { admin: 'Admin', leader: 'Leader', host: 'Host', kids_volunteer: 'LK Volunteer', parent: 'Parent' }

// ── Shared UI ─────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-7 h-7 border-4 border-lux-yellow border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

function EmptyState({ message }) {
  return (
    <div className="text-center py-12">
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
    <div
      className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 pt-16 overflow-y-auto"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-lux-surface border border-lux-border rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-lux-border">
          <h3 className="font-headline text-xl text-white uppercase tracking-wider">{title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-gray-400 text-xs font-body font-semibold uppercase tracking-wider mb-1.5">
        {label}
      </label>
      {children}
    </div>
  )
}

const inputCls = 'w-full bg-lux-bg border border-lux-border rounded-lg px-3 py-2.5 text-white text-sm font-body outline-none focus:border-lux-yellow placeholder-gray-600 transition-colors'
const selectCls = inputCls + ' cursor-pointer'

function SaveBtn({ loading, label = 'Save' }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full bg-lux-yellow hover:bg-yellow-400 disabled:opacity-40 text-lux-bg font-headline uppercase tracking-widest py-2.5 rounded-lg transition-colors text-sm"
    >
      {loading ? 'Saving…' : label}
    </button>
  )
}

function DeleteBtn({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="p-1.5 text-gray-600 hover:text-red-400 transition-colors"
      title="Delete"
    >
      <Trash2 size={15} />
    </button>
  )
}

function EditBtn({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="p-1.5 text-gray-600 hover:text-white transition-colors"
      title="Edit"
    >
      <Pencil size={15} />
    </button>
  )
}

function TableRow({ children }) {
  return <tr className="border-b border-lux-border hover:bg-white/[0.02]">{children}</tr>
}

function Td({ children, className = '' }) {
  return <td className={`px-4 py-3 text-sm font-body ${className}`}>{children}</td>
}

function Th({ children }) {
  return (
    <th className="px-4 py-2.5 text-left text-xs font-body font-semibold text-gray-500 uppercase tracking-wider">
      {children}
    </th>
  )
}

function SectionHeader({ title, onAdd }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="font-headline text-2xl text-white uppercase tracking-wider">{title}</h2>
      <button
        onClick={onAdd}
        className="flex items-center gap-1.5 bg-lux-yellow hover:bg-yellow-400 text-lux-bg font-body text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
      >
        <Plus size={14} /> Add
      </button>
    </div>
  )
}

async function confirmDelete(label, fn) {
  if (window.confirm(`Delete "${label}"? This cannot be undone.`)) await fn()
}

// ── Videos ────────────────────────────────────────────────────

function VideoForm({ initial, onSave, onClose }) {
  const blank = { title: '', url: '', category: 'Sermon', thumbnail: '', featured: false }
  const [form, setForm]     = useState(initial ? { ...blank, ...initial, thumbnail: initial.thumbnail ?? '' } : blank)
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState(null)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    const payload = {
      title: (form.title ?? '').trim(),
      url: (form.url ?? '').trim(),
      category: form.category,
      thumbnail: (form.thumbnail ?? '').trim() || null,
      featured: form.featured,
    }
    try {
      const { error } = initial?.id
        ? await supabase.from('videos').update(payload).eq('id', initial.id)
        : await supabase.from('videos').insert(payload)
      if (error) throw error
      onSave()
    } catch (e) {
      setErr(e.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Title">
        <input className={inputCls} value={form.title} onChange={e => set('title', e.target.value)} required />
      </Field>
      <Field label="URL">
        <input className={inputCls} value={form.url} onChange={e => set('url', e.target.value)} placeholder="YouTube, Vimeo, Drive, or MP4 URL" required />
      </Field>
      <Field label="Category">
        <select className={selectCls} value={form.category} onChange={e => set('category', e.target.value)}>
          {VIDEO_CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Thumbnail URL (optional — auto-fetched for YouTube)">
        <input className={inputCls} value={form.thumbnail} onChange={e => set('thumbnail', e.target.value)} placeholder="https://…" />
      </Field>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={form.featured} onChange={e => set('featured', e.target.checked)}
          className="w-4 h-4 accent-lux-yellow" />
        <span className="text-gray-300 text-sm font-body">Featured on Home page</span>
      </label>
      {err && <p className="text-red-400 text-xs font-body">{err}</p>}
      <SaveBtn loading={saving} />
    </form>
  )
}

function VideosTab() {
  const [videos, setVideos]   = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState(null) // null | 'add' | video obj

  const load = useCallback(async () => {
    const { data } = await supabase.from('videos').select('*').order('created_at', { ascending: false })
    setVideos(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function del(v) {
    await confirmDelete(v.title, () => supabase.from('videos').delete().eq('id', v.id))
    load()
  }

  if (loading) return <Spinner />

  return (
    <>
      <SectionHeader title="Videos" onAdd={() => setModal('add')} />
      {videos.length === 0 ? <EmptyState message="No videos yet." /> : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-lux-border"><Th>Title</Th><Th>Category</Th><Th>Featured</Th><Th /></tr></thead>
            <tbody>
              {videos.map(v => (
                <TableRow key={v.id}>
                  <Td className="text-white max-w-xs truncate">{v.title}</Td>
                  <Td className="text-gray-400">{v.category}</Td>
                  <Td>{v.featured && <Check size={14} className="text-lux-yellow" />}</Td>
                  <Td className="text-right">
                    <EditBtn onClick={() => setModal(v)} />
                    <DeleteBtn onClick={() => del(v)} />
                  </Td>
                </TableRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {modal && (
        <Modal title={modal === 'add' ? 'Add Video' : 'Edit Video'} onClose={() => setModal(null)}>
          <VideoForm initial={modal === 'add' ? null : modal} onSave={() => { setModal(null); load() }} onClose={() => setModal(null)} />
        </Modal>
      )}
    </>
  )
}

// ── Announcements ─────────────────────────────────────────────

function AnnouncementForm({ initial, onSave }) {
  const blank = { title: '', body: '', pinned: false, audience: 'all' }
  const [form, setForm]     = useState(initial ? { ...blank, ...initial, title: initial.title ?? '', body: initial.body ?? '' } : blank)
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState(null)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    const payload = { title: (form.title ?? '').trim(), body: (form.body ?? '').trim(), pinned: form.pinned, audience: form.audience }
    try {
      const { error } = initial?.id
        ? await supabase.from('announcements').update(payload).eq('id', initial.id)
        : await supabase.from('announcements').insert(payload)
      if (error) throw error
      onSave()
    } catch (e) {
      setErr(e.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Title">
        <input className={inputCls} value={form.title} onChange={e => set('title', e.target.value)} required />
      </Field>
      <Field label="Body">
        <textarea className={inputCls + ' resize-none'} rows={4} value={form.body} onChange={e => set('body', e.target.value)} required />
      </Field>
      <Field label="Audience">
        <select className={selectCls} value={form.audience} onChange={e => set('audience', e.target.value)}>
          {ANNOUNCE_AUDIENCES.map(a => <option key={a}>{a}</option>)}
        </select>
      </Field>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={form.pinned} onChange={e => set('pinned', e.target.checked)} className="w-4 h-4 accent-lux-yellow" />
        <span className="text-gray-300 text-sm font-body">Pin to Home page</span>
      </label>
      {err && <p className="text-red-400 text-xs font-body">{err}</p>}
      <SaveBtn loading={saving} />
    </form>
  )
}

function AnnouncementsTab() {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('announcements').select('*').order('created_at', { ascending: false })
    setItems(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function del(a) {
    await confirmDelete(a.title, () => supabase.from('announcements').delete().eq('id', a.id))
    load()
  }

  if (loading) return <Spinner />

  return (
    <>
      <SectionHeader title="Announcements" onAdd={() => setModal('add')} />
      {items.length === 0 ? <EmptyState message="No announcements yet." /> : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-lux-border"><Th>Title</Th><Th>Audience</Th><Th>Pinned</Th><Th /></tr></thead>
            <tbody>
              {items.map(a => (
                <TableRow key={a.id}>
                  <Td className="text-white max-w-xs truncate">{a.title}</Td>
                  <Td className="text-gray-400 capitalize">{a.audience}</Td>
                  <Td>{a.pinned && <Check size={14} className="text-lux-yellow" />}</Td>
                  <Td className="text-right">
                    <EditBtn onClick={() => setModal(a)} />
                    <DeleteBtn onClick={() => del(a)} />
                  </Td>
                </TableRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {modal && (
        <Modal title={modal === 'add' ? 'Add Announcement' : 'Edit Announcement'} onClose={() => setModal(null)}>
          <AnnouncementForm initial={modal === 'add' ? null : modal} onSave={() => { setModal(null); load() }} />
        </Modal>
      )}
    </>
  )
}

// ── Small Groups ──────────────────────────────────────────────

function GroupForm({ initial, onSave }) {
  const blank = { name: '', leader: '', schedule: '', location: '', description: '', discord_link: '', category: '' }
  const [form, setForm]     = useState(initial ? { ...blank, ...initial, schedule: initial.schedule ?? '', location: initial.location ?? '', description: initial.description ?? '', discord_link: initial.discord_link ?? '', category: initial.category ?? '' } : blank)
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState(null)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    const payload = {
      name: (form.name ?? '').trim(),
      leader: (form.leader ?? '').trim(),
      schedule: (form.schedule ?? '').trim() || null,
      location: (form.location ?? '').trim() || null,
      description: (form.description ?? '').trim() || null,
      discord_link: (form.discord_link ?? '').trim() || null,
      category: (form.category ?? '').trim() || null,
    }
    try {
      const { error } = initial?.id
        ? await supabase.from('small_groups').update(payload).eq('id', initial.id)
        : await supabase.from('small_groups').insert(payload)
      if (error) throw error
      onSave()
    } catch (e) {
      setErr(e.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Group Name"><input className={inputCls} value={form.name} onChange={e => set('name', e.target.value)} required /></Field>
      <Field label="Leader"><input className={inputCls} value={form.leader} onChange={e => set('leader', e.target.value)} required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Schedule"><input className={inputCls} value={form.schedule} onChange={e => set('schedule', e.target.value)} placeholder="Sundays 10am" /></Field>
        <Field label="Category"><input className={inputCls} value={form.category} onChange={e => set('category', e.target.value)} placeholder="Kids, Young Adults…" /></Field>
      </div>
      <Field label="Location"><input className={inputCls} value={form.location} onChange={e => set('location', e.target.value)} /></Field>
      <Field label="Description"><textarea className={inputCls + ' resize-none'} rows={3} value={form.description} onChange={e => set('description', e.target.value)} /></Field>
      <Field label="Discord Invite Link"><input className={inputCls} value={form.discord_link} onChange={e => set('discord_link', e.target.value)} placeholder="https://discord.gg/…" /></Field>
      {err && <p className="text-red-400 text-xs font-body">{err}</p>}
      <SaveBtn loading={saving} />
    </form>
  )
}

function GroupsTab() {
  const [groups, setGroups]   = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('small_groups').select('*').order('name')
    setGroups(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function del(g) {
    await confirmDelete(g.name, () => supabase.from('small_groups').delete().eq('id', g.id))
    load()
  }

  if (loading) return <Spinner />

  return (
    <>
      <SectionHeader title="Small Groups" onAdd={() => setModal('add')} />
      {groups.length === 0 ? <EmptyState message="No groups yet." /> : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-lux-border"><Th>Name</Th><Th>Leader</Th><Th>Category</Th><Th /></tr></thead>
            <tbody>
              {groups.map(g => (
                <TableRow key={g.id}>
                  <Td className="text-white">{g.name}</Td>
                  <Td className="text-gray-400">{g.leader}</Td>
                  <Td className="text-gray-400">{g.category ?? '—'}</Td>
                  <Td className="text-right">
                    <EditBtn onClick={() => setModal(g)} />
                    <DeleteBtn onClick={() => del(g)} />
                  </Td>
                </TableRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {modal && (
        <Modal title={modal === 'add' ? 'Add Group' : 'Edit Group'} onClose={() => setModal(null)}>
          <GroupForm initial={modal === 'add' ? null : modal} onSave={() => { setModal(null); load() }} />
        </Modal>
      )}
    </>
  )
}

// ── Discord Servers ───────────────────────────────────────────

function DiscordForm({ initial, onSave }) {
  const blank = { name: '', category: '', member_count: '', invite_link: '' }
  const [form, setForm]     = useState(initial ? { ...initial, member_count: initial.member_count ?? '' } : blank)
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState(null)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    const payload = {
      name: (form.name ?? '').trim(),
      category: (form.category ?? '').trim(),
      member_count: form.member_count !== '' ? parseInt(form.member_count, 10) : null,
      invite_link: (form.invite_link ?? '').trim(),
    }
    try {
      const { error } = initial?.id
        ? await supabase.from('discord_servers').update(payload).eq('id', initial.id)
        : await supabase.from('discord_servers').insert(payload)
      if (error) throw error
      onSave()
    } catch (e) {
      setErr(e.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Server Name"><input className={inputCls} value={form.name} onChange={e => set('name', e.target.value)} required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category"><input className={inputCls} value={form.category} onChange={e => set('category', e.target.value)} required /></Field>
        <Field label="Member Count"><input className={inputCls} type="number" value={form.member_count} onChange={e => set('member_count', e.target.value)} /></Field>
      </div>
      <Field label="Invite Link"><input className={inputCls} value={form.invite_link} onChange={e => set('invite_link', e.target.value)} placeholder="https://discord.gg/…" required /></Field>
      {err && <p className="text-red-400 text-xs font-body">{err}</p>}
      <SaveBtn loading={saving} />
    </form>
  )
}

function DiscordTab() {
  const [servers, setServers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('discord_servers').select('*').order('category')
    setServers(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function del(s) {
    await confirmDelete(s.name, () => supabase.from('discord_servers').delete().eq('id', s.id))
    load()
  }

  if (loading) return <Spinner />

  return (
    <>
      <SectionHeader title="Discord Servers" onAdd={() => setModal('add')} />
      {servers.length === 0 ? <EmptyState message="No servers yet." /> : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-lux-border"><Th>Name</Th><Th>Category</Th><Th>Members</Th><Th /></tr></thead>
            <tbody>
              {servers.map(s => (
                <TableRow key={s.id}>
                  <Td className="text-white">{s.name}</Td>
                  <Td className="text-gray-400">{s.category}</Td>
                  <Td className="text-gray-400">{s.member_count?.toLocaleString() ?? '—'}</Td>
                  <Td className="text-right">
                    <EditBtn onClick={() => setModal(s)} />
                    <DeleteBtn onClick={() => del(s)} />
                  </Td>
                </TableRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {modal && (
        <Modal title={modal === 'add' ? 'Add Server' : 'Edit Server'} onClose={() => setModal(null)}>
          <DiscordForm initial={modal === 'add' ? null : modal} onSave={() => { setModal(null); load() }} />
        </Modal>
      )}
    </>
  )
}

// ── Pathways ──────────────────────────────────────────────────

function StepForm({ pathwayId, initial, onSave }) {
  const blank = { title: '', description: '', order: 0 }
  const [form, setForm]     = useState(initial ? { ...blank, ...initial, title: initial.title ?? '', description: initial.description ?? '' } : blank)
  const [saving, setSaving] = useState(false)
  const [err, setErr]       = useState(null)

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    const payload = { pathway_id: pathwayId, title: (form.title ?? '').trim(), description: (form.description ?? '').trim() || null, order: Number(form.order) }
    try {
      const { error } = initial?.id
        ? await supabase.from('pathway_steps').update(payload).eq('id', initial.id)
        : await supabase.from('pathway_steps').insert(payload)
      if (error) throw error
      onSave()
    } catch (e) {
      setErr(e.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        <div className="col-span-3">
          <input className={inputCls} placeholder="Step title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
        </div>
        <input className={inputCls} type="number" placeholder="Order" value={form.order} onChange={e => setForm(f => ({ ...f, order: e.target.value }))} />
      </div>
      <input className={inputCls} placeholder="Description (optional)" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
      {err && <p className="text-red-400 text-xs font-body">{err}</p>}
      <button type="submit" disabled={saving} className="bg-lux-yellow hover:bg-yellow-400 disabled:opacity-40 text-lux-bg font-body text-xs font-semibold px-3 py-2 rounded-lg transition-colors">
        {saving ? 'Saving…' : initial ? 'Update Step' : 'Add Step'}
      </button>
    </form>
  )
}

function PathwayRow({ pathway, onDelete }) {
  const [open, setOpen]     = useState(false)
  const [steps, setSteps]   = useState([])
  const [editStep, setEditStep] = useState(null)
  const [addingStep, setAddingStep] = useState(false)

  const loadSteps = useCallback(async () => {
    const { data } = await supabase.from('pathway_steps').select('*').eq('pathway_id', pathway.id).order('order')
    setSteps(data ?? [])
  }, [pathway.id])

  useEffect(() => { if (open) loadSteps() }, [open, loadSteps])

  async function delStep(s) {
    await confirmDelete(s.title, () => supabase.from('pathway_steps').delete().eq('id', s.id))
    loadSteps()
  }

  return (
    <div className="bg-lux-bg border border-lux-border rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <button onClick={() => setOpen(o => !o)} className="flex items-center gap-2 flex-1 text-left">
          {open ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-500" />}
          <span className="font-headline text-lg text-white uppercase tracking-wider">{pathway.name}</span>
          <span className="text-gray-500 text-xs font-body ml-1">{pathway.description}</span>
        </button>
        <DeleteBtn onClick={() => onDelete(pathway)} />
      </div>

      {open && (
        <div className="px-4 pb-4 border-t border-lux-border pt-3 space-y-2">
          {steps.map(s => (
            <div key={s.id} className="flex items-start gap-2 bg-lux-surface border border-lux-border rounded-lg p-3">
              <span className="text-gray-600 text-xs font-body w-5 flex-shrink-0 mt-0.5">{s.order}.</span>
              <div className="flex-1 min-w-0">
                {editStep?.id === s.id ? (
                  <StepForm pathwayId={pathway.id} initial={s} onSave={() => { setEditStep(null); loadSteps() }} />
                ) : (
                  <>
                    <p className="text-white text-sm font-body font-semibold">{s.title}</p>
                    {s.description && <p className="text-gray-500 text-xs font-body mt-0.5">{s.description}</p>}
                  </>
                )}
              </div>
              {editStep?.id !== s.id && (
                <div className="flex-shrink-0">
                  <EditBtn onClick={() => setEditStep(s)} />
                  <DeleteBtn onClick={() => delStep(s)} />
                </div>
              )}
            </div>
          ))}

          {addingStep ? (
            <div className="bg-lux-surface border border-lux-border rounded-lg p-3">
              <StepForm pathwayId={pathway.id} onSave={() => { setAddingStep(false); loadSteps() }} />
              <button onClick={() => setAddingStep(false)} className="text-gray-500 text-xs font-body mt-2 hover:text-white">Cancel</button>
            </div>
          ) : (
            <button
              onClick={() => setAddingStep(true)}
              className="flex items-center gap-1.5 text-gray-400 hover:text-white text-xs font-body transition-colors"
            >
              <Plus size={13} /> Add Step
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function PathwayForm({ onSave }) {
  const [form, setForm]     = useState({ name: '', description: '' })
  const [saving, setSaving] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('pathways').insert({ name: form.name.trim(), description: form.description.trim() || null })
    onSave()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Pathway Name"><input className={inputCls} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></Field>
      <Field label="Description"><input className={inputCls} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></Field>
      <SaveBtn loading={saving} label="Create Pathway" />
    </form>
  )
}

function PathwaysTab() {
  const [pathways, setPathways] = useState([])
  const [loading, setLoading]   = useState(true)
  const [modal, setModal]       = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('pathways').select('*').order('name')
    setPathways(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function del(p) {
    await confirmDelete(p.name, () => supabase.from('pathways').delete().eq('id', p.id))
    load()
  }

  if (loading) return <Spinner />

  return (
    <>
      <SectionHeader title="Pathways" onAdd={() => setModal(true)} />
      {pathways.length === 0 ? <EmptyState message="No pathways yet." /> : (
        <div className="space-y-3">
          {pathways.map(p => <PathwayRow key={p.id} pathway={p} onDelete={del} />)}
        </div>
      )}
      {modal && (
        <Modal title="New Pathway" onClose={() => setModal(false)}>
          <PathwayForm onSave={() => { setModal(false); load() }} />
        </Modal>
      )}
    </>
  )
}

// ── Users ─────────────────────────────────────────────────────

function UsersTab() {
  const [users, setUsers]     = useState([])
  const [loading, setLoading] = useState(true)
  const [invite, setInvite]   = useState('')
  const [inviteRole, setInviteRole] = useState('host')
  const [sending, setSending] = useState(false)
  const [inviteMsg, setInviteMsg] = useState(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    setUsers(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function sendInvite(e) {
    e.preventDefault()
    if (!invite.trim()) return
    setSending(true)
    setInviteMsg(null)
    const email = invite.trim()
    // Send a magic link — creates the user if they don't exist and emails them a login link
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    })
    if (error) {
      setInviteMsg({ type: 'error', text: error.message })
    } else {
      // Update the role if not the default; profile row is created by the DB trigger on auth.users insert
      if (inviteRole !== 'host') {
        await supabase.from('profiles').update({ role: inviteRole }).eq('email', email)
      }
      setInviteMsg({ type: 'success', text: `Login link sent to ${email}` })
      setInvite('')
      setInviteRole('host')
      setTimeout(load, 1500)
    }
    setSending(false)
  }

  async function updateRole(userId, role) {
    await supabase.from('profiles').update({ role }).eq('id', userId)
    setUsers(u => u.map(p => p.id === userId ? { ...p, role } : p))
  }

  if (loading) return <Spinner />

  return (
    <div className="space-y-6">
      {/* Invite */}
      <div>
        <h2 className="font-headline text-2xl text-white uppercase tracking-wider mb-3">Invite User</h2>
        <form onSubmit={sendInvite} className="flex gap-2 max-w-lg">
          <div className="relative flex-1">
            <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
            <input
              type="email"
              value={invite}
              onChange={e => setInvite(e.target.value)}
              placeholder="user@church.com"
              required
              className={inputCls + ' pl-9'}
            />
          </div>
          <select
            value={inviteRole}
            onChange={e => setInviteRole(e.target.value)}
            className="bg-lux-bg border border-lux-border rounded-lg px-3 py-2 text-xs font-body text-white outline-none focus:border-lux-yellow cursor-pointer transition-colors flex-shrink-0"
          >
            {USER_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
          <button
            type="submit"
            disabled={sending}
            className="bg-lux-yellow hover:bg-yellow-400 disabled:opacity-40 text-lux-bg font-headline uppercase tracking-widest text-sm px-4 py-2 rounded-lg transition-colors flex-shrink-0"
          >
            {sending ? '…' : 'Send Invite'}
          </button>
        </form>
        {inviteMsg && (
          <p className={`text-xs font-body mt-2 ${inviteMsg.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
            {inviteMsg.text}
          </p>
        )}
        <p className="text-gray-600 text-xs font-body mt-1.5">
          Sends a magic-link login email. The selected role is assigned immediately.
        </p>
      </div>

      {/* User table */}
      <div>
        <h2 className="font-headline text-2xl text-white uppercase tracking-wider mb-3">
          Members <span className="text-gray-500 text-lg">({users.length})</span>
        </h2>
        {users.length === 0 ? <EmptyState message="No users yet." /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-lux-border">
                  <Th>Email</Th><Th>Role</Th><Th>Joined</Th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <TableRow key={u.id}>
                    <Td className="text-white">{u.email}</Td>
                    <Td>
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck size={13} className="text-gray-600 flex-shrink-0" />
                        <select
                          value={u.role}
                          onChange={e => updateRole(u.id, e.target.value)}
                          className="bg-lux-bg border border-lux-border rounded-md px-2 py-1 text-xs font-body text-white outline-none focus:border-lux-yellow cursor-pointer transition-colors"
                        >
                          {USER_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                        </select>
                      </div>
                    </Td>
                    <Td className="text-gray-500">
                      {new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </Td>
                  </TableRow>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────

export default function AdminPanel() {
  const [tab, setTab] = useState('Videos')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Admin Panel
        </h1>
        <p className="text-gray-500 font-body text-sm mt-1">
          Manage all content and users.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-lux-surface border border-lux-border rounded-xl p-1 flex-wrap">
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

      {/* Content */}
      <div className="bg-lux-surface border border-lux-border rounded-xl p-5">
        {tab === 'Videos'        && <VideosTab />}
        {tab === 'Announcements' && <AnnouncementsTab />}
        {tab === 'Groups'        && <GroupsTab />}
        {tab === 'Discord'       && <DiscordTab />}
        {tab === 'Pathways'      && <PathwaysTab />}
        {tab === 'Users'         && <UsersTab />}
      </div>
    </div>
  )
}
