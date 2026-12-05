import type { TimelineDay } from './timelineUtils'

export function StatCard({
  label,
  value,
}: {
  label: string
  value: string | number
}) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-quiet">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">
        {value}
      </p>
    </div>
  )
}

export function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {label}
    </span>
  )
}

export function TimelineGrid({ days }: { days: TimelineDay[] }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 grid"
      style={{
        gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
      }}
    >
      {days.map(({ key }) => (
        <div key={key} className="border-r border-line/40" />
      ))}
    </div>
  )
}

export function TodayLine({
  position,
  total,
}: {
  position: number
  total: number
}) {
  return (
    <div
      className="pointer-events-none absolute inset-y-0 z-[4] border-l-2 border-rose-500"
      style={{ left: `${((position + 0.5) / total) * 100}%` }}
    >
      <span className="absolute left-1 top-1 whitespace-nowrap rounded bg-rose-500 px-1.5 py-0.5 text-[8px] font-bold text-white">
        Today
      </span>
    </div>
  )
}
