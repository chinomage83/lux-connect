import { useEffect, useState } from 'react'
import { CheckCircle2, Circle, ChevronDown, ChevronUp, Lock } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

// ── Progress bar ──────────────────────────────────────────────

function ProgressBar({ value, total }) {
  const pct = total === 0 ? 0 : Math.round((value / total) * 100)
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-lux-bg rounded-full overflow-hidden">
        <div
          className="h-full bg-lux-yellow rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-gray-400 text-xs font-body flex-shrink-0">
        {value}/{total}
      </span>
    </div>
  )
}

// ── Step row ──────────────────────────────────────────────────

function StepRow({ step, completed, locked, onToggle }) {
  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-lg border transition-all ${
        completed
          ? 'border-lux-yellow/30 bg-lux-yellow/5'
          : locked
          ? 'border-lux-border bg-lux-bg opacity-50 cursor-not-allowed'
          : 'border-lux-border bg-lux-bg hover:border-gray-600'
      }`}
    >
      <button
        onClick={() => !locked && onToggle(step.id, completed)}
        disabled={locked}
        className="flex-shrink-0 mt-0.5 transition-colors"
        aria-label={completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {completed ? (
          <CheckCircle2 size={20} className="text-lux-yellow" />
        ) : locked ? (
          <Lock size={20} className="text-gray-600" />
        ) : (
          <Circle size={20} className="text-gray-500 hover:text-gray-300" />
        )}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-body font-semibold leading-tight ${completed ? 'text-lux-yellow' : 'text-white'}`}>
          {step.title}
        </p>
        {step.description && (
          <p className="text-gray-500 text-xs font-body mt-1 leading-relaxed">
            {step.description}
          </p>
        )}
      </div>
    </div>
  )
}

// ── Pathway card ──────────────────────────────────────────────

function PathwayCard({ pathway, steps, completedIds, onToggle }) {
  const [open, setOpen] = useState(false)
  const completed = steps.filter(s => completedIds.has(s.id)).length
  const total = steps.length
  const allDone = total > 0 && completed === total

  return (
    <div className="bg-lux-surface border border-lux-border rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-white/5 transition-colors"
      >
        <div className="flex-1 min-w-0 pr-4">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-headline text-2xl text-white uppercase tracking-wider leading-none">
              {pathway.name}
            </h2>
            {allDone && (
              <span className="bg-lux-yellow text-lux-bg text-xs font-headline uppercase tracking-wider px-2 py-0.5 rounded">
                Complete
              </span>
            )}
          </div>
          {pathway.description && (
            <p className="text-gray-500 text-xs font-body">{pathway.description}</p>
          )}
          <div className="mt-3">
            <ProgressBar value={completed} total={total} />
          </div>
        </div>
        {open ? (
          <ChevronUp size={18} className="text-gray-500 flex-shrink-0" />
        ) : (
          <ChevronDown size={18} className="text-gray-500 flex-shrink-0" />
        )}
      </button>

      {/* Steps */}
      {open && (
        <div className="px-5 pb-5 space-y-2 border-t border-lux-border pt-4">
          {steps.length === 0 ? (
            <p className="text-gray-600 text-sm font-body">No steps added yet.</p>
          ) : (
            steps.map((step, i) => {
              // A step is locked if the previous step is not completed
              const prevCompleted = i === 0 || completedIds.has(steps[i - 1].id)
              const isCompleted = completedIds.has(step.id)
              const isLocked = !isCompleted && !prevCompleted
              return (
                <StepRow
                  key={step.id}
                  step={step}
                  completed={isCompleted}
                  locked={isLocked}
                  onToggle={onToggle}
                />
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────

export default function Leadership() {
  const { user } = useAuth()
  const [pathways, setPathways]       = useState([])
  const [steps, setSteps]             = useState({})   // { pathway_id: [steps] }
  const [completedIds, setCompleted]  = useState(new Set())
  const [loading, setLoading]         = useState(true)

  useEffect(() => {
    async function load() {
      const [
        { data: pathwayData },
        { data: stepData },
        { data: progressData },
      ] = await Promise.all([
        supabase.from('pathways').select('*').order('name'),
        supabase.from('pathway_steps').select('*').order('order'),
        supabase.from('user_progress').select('step_id').eq('user_id', user.id),
      ])

      setPathways(pathwayData ?? [])

      // Group steps by pathway_id
      const grouped = {}
      for (const s of stepData ?? []) {
        if (!grouped[s.pathway_id]) grouped[s.pathway_id] = []
        grouped[s.pathway_id].push(s)
      }
      setSteps(grouped)

      setCompleted(new Set((progressData ?? []).map(p => p.step_id)))
      setLoading(false)
    }
    load()
  }, [user.id])

  async function handleToggle(stepId, isCompleted) {
    if (isCompleted) {
      await supabase
        .from('user_progress')
        .delete()
        .eq('user_id', user.id)
        .eq('step_id', stepId)
      setCompleted(s => { const n = new Set(s); n.delete(stepId); return n })
    } else {
      await supabase
        .from('user_progress')
        .insert({ user_id: user.id, step_id: stepId })
      setCompleted(s => new Set([...s, stepId]))
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Leadership
        </h1>
        <p className="text-gray-500 font-body text-sm mt-1">
          Training pathways for leaders and volunteers.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-lux-yellow border-t-transparent rounded-full animate-spin" />
        </div>
      ) : pathways.length === 0 ? (
        <div className="bg-lux-surface border border-lux-border rounded-xl p-12 text-center">
          <p className="text-gray-500 font-body text-sm">
            No pathways yet. Add some in the Admin Panel.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pathways.map(p => (
            <PathwayCard
              key={p.id}
              pathway={p}
              steps={steps[p.id] ?? []}
              completedIds={completedIds}
              onToggle={handleToggle}
            />
          ))}
        </div>
      )}
    </div>
  )
}
