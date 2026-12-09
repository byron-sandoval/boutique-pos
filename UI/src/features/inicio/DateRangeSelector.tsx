import { useId, useRef, useState } from 'react'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { DateRange } from './data'
import './date-range-selector.css'

const dateFormatter = new Intl.DateTimeFormat('es-NI', { day: 'numeric', month: 'short', year: 'numeric' })
function displayDate(value: string) {
  return dateFormatter.format(new Date(`${value}T12:00:00`))
}

export function DateRangeSelector({ range, onChange }: { range: DateRange; onChange: (range: DateRange) => void }) {
  const [draft, setDraft] = useState(range)
  const details = useRef<HTMLDetailsElement>(null)
  const id = useId()

  return <details className="dashboard-date-range" ref={details} onKeyDown={event => {
    if (event.key === 'Escape') {
      details.current?.removeAttribute('open')
      details.current?.querySelector('summary')?.focus()
    }
  }}>
    <summary aria-label={`Fechas de ventas recientes: ${displayDate(range.start)} a ${displayDate(range.end)}`}>
      <CalendarDays size={15} aria-hidden="true" />
      <span>{displayDate(range.start)} – {displayDate(range.end)}</span>
      <ChevronDown size={14} className="date-range-chevron" aria-hidden="true" />
    </summary>
    <form className="date-range-options" onSubmit={event => {
      event.preventDefault()
      onChange(draft)
      details.current?.removeAttribute('open')
      details.current?.querySelector('summary')?.focus()
    }}>
      <label htmlFor={`${id}-start`}>Desde</label>
      <input id={`${id}-start`} type="date" required value={draft.start} max={draft.end} onChange={event => setDraft({ ...draft, start: event.target.value })} />
      <label htmlFor={`${id}-end`}>Hasta</label>
      <input id={`${id}-end`} type="date" required value={draft.end} min={draft.start} onChange={event => setDraft({ ...draft, end: event.target.value })} />
      <Button type="submit">Aplicar</Button>
    </form>
  </details>
}
