import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { formatDate } from '../model/dates'
import type { CvLanguage } from '../model/types'

export function MonthPicker({ label, value, language, onChange }: { label: string; value: string; language: CvLanguage; onChange: (value: string) => void }) {
  const id = useId()
  const [today] = useState(() => new Date())
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(today.getFullYear())
  const [activeMonth, setActiveMonth] = useState(today.getMonth())
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const monthRefs = useRef<(HTMLButtonElement | null)[]>([])
  const locale = language === 'fr' ? 'fr-FR' : 'en-GB'
  const formatter = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
  const months = Array.from({ length: 12 }, (_, index) => formatter.format(new Date(Date.UTC(2020, index, 1))))
  const words = language === 'fr'
    ? { choose: 'Choisir une date', dialog: `Choisir ${label.toLowerCase()}`, previous: 'Année précédente', next: 'Année suivante', months: 'Mois', yearOnly: 'Année seule', clear: 'Effacer' }
    : { choose: 'Choose a date', dialog: 'Choose a date', previous: 'Previous year', next: 'Next year', months: 'Months', yearOnly: 'Year only', clear: 'Clear' }

  function close() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  function show() {
    setYear(value ? Number(value.slice(0, 4)) : today.getFullYear())
    setActiveMonth(value.length === 7 ? Number(value.slice(5, 7)) - 1 : today.getMonth())
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    monthRefs.current[activeMonth]?.focus()
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, activeMonth])

  function choose(month?: number) {
    const selected = String(year).padStart(4, '0')
    onChange(month === undefined ? selected : `${selected}-${String(month + 1).padStart(2, '0')}`)
    close()
  }

  function moveMonth(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offset: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }
    if (!(event.key in offset)) return
    event.preventDefault()
    const next = (index + offset[event.key] + 12) % 12
    setActiveMonth(next)
    monthRefs.current[next]?.focus()
  }

  return (
    <div className="month-field" ref={wrapperRef}>
      <span className="month-label" id={id}>{label}</span>
      <button type="button" className={`month-trigger${value ? '' : ' empty'}`} ref={triggerRef} aria-labelledby={`${id} ${id}-value`}
        aria-haspopup="dialog" aria-expanded={open} onClick={() => open ? close() : show()}>
        <span id={`${id}-value`}>{value ? formatDate(value, language) : words.choose}</span>
      </button>
      {open && <div className="month-dialog" role="dialog" aria-label={words.dialog} lang={language} onKeyDown={(event) => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() }
      }}>
        <div className="month-year">
          <button type="button" aria-label={words.previous} disabled={year <= 1} onClick={() => setYear(year - 1)}>‹</button>
          <strong>{year}</strong>
          <button type="button" aria-label={words.next} disabled={year >= 9999} onClick={() => setYear(year + 1)}>›</button>
        </div>
        <div className="month-grid" role="group" aria-label={words.months}>
          {months.map((month, index) => <button key={month} type="button" ref={(node) => { monthRefs.current[index] = node }}
            tabIndex={index === activeMonth ? 0 : -1}
            className={year === today.getFullYear() && index === today.getMonth() ? 'current-month' : undefined}
            aria-pressed={value === `${String(year).padStart(4, '0')}-${String(index + 1).padStart(2, '0')}`}
            onFocus={() => setActiveMonth(index)} onKeyDown={(event) => moveMonth(event, index)} onClick={() => choose(index)}>
            {month}
          </button>)}
        </div>
        <div className="month-options">
          <button type="button" onClick={() => choose()}>{words.yearOnly}</button>
          <button type="button" onClick={() => { onChange(''); close() }}>{words.clear}</button>
        </div>
      </div>}
    </div>
  )
}
