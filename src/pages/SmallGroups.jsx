import { Users } from 'lucide-react'

export default function SmallGroups() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Small Groups
        </h1>
        <p className="text-gray-400 font-body text-sm mt-2">
          Find your community and grow together.
        </p>
      </div>
      <div className="bg-lux-card border border-lux-border rounded-xl p-12 flex flex-col items-center gap-4 text-center">
        <Users size={40} className="text-lux-yellow/40" />
        <p className="text-gray-500 font-body text-sm">Small groups directory coming soon.</p>
      </div>
    </div>
  )
}
