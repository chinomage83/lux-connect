import { Monitor } from 'lucide-react'

export default function Videos() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-5xl text-white uppercase tracking-widest leading-none">
          Videos
        </h1>
        <p className="text-gray-400 font-body text-sm mt-2">
          Sermons, kids content, training, and more.
        </p>
      </div>
      <div className="bg-lux-card border border-lux-border rounded-xl p-12 flex flex-col items-center gap-4 text-center">
        <Monitor size={40} className="text-lux-yellow/40" />
        <p className="text-gray-500 font-body text-sm">Video library coming soon.</p>
      </div>
    </div>
  )
}
