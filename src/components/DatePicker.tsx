import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { formatBirthDate, isValidIsoDate } from '../model/dates'
import type { CvLanguage } from '../model/types'

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
}

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function DatePicker({ label, value, language, onChange }: {
  label: string; value: string; language: CvLanguage; onChange: (value: string) => void
}) {
  const [today] = useState(() => new Date())
  const maxYear = today.getFullYear()
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(maxYear)
  const [month, setMonth] = useState(today.getMonth())
  const [day, setDay] = useState(today.getDate())
  const trigger = useRef<HTMLButtonElement>(null)
  const wrapper = useRef<HTMLDivElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const days = useRef<(HTMLButtonElement | null)[]>([])
  const focusGrid = useRef(false)
  const [position, setPosition] = useState({ left: 0, top: 0 })
  const id = useId()
  const locale = language === 'fr' ? 'fr-FR' : 'en-GB'
  const words = language === 'fr'
    ? { choose: 'Choisir une date', dialog: 'Choisir une date', month: 'Mois', year: 'Année',
      previous: 'Mois précédent', next: 'Mois suivant', clear: 'Effacer', close: 'Fermer' }
    : { choose: 'Choose a date', dialog: 'Choose a date', month: 'Month', year: 'Year',
      previous: 'Previous month', next: 'Next month', clear: 'Clear', close: 'Close' }

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  function show() {
    const parts = isValidIsoDate(value) ? value.split('-').map(Number) : [maxYear, today.getMonth() + 1, today.getDate()]
    const nextYear = Math.max(1930, Math.min(maxYear, parts[0]))
    const nextMonth = parts[1] - 1
    setYear(nextYear)
    setMonth(nextMonth)
    setDay(Math.min(parts[2], daysInMonth(nextYear, nextMonth)))
    focusGrid.current = true
    setOpen(true)
  }

  useLayoutEffect(() => {
    if (open && focusGrid.current) {
      days.current[day]?.focus()
      focusGrid.current = false
    }
  }, [open, year, month, day])

  useLayoutEffect(() => {
    if (!open) return
    function reposition() {
      const rect = trigger.current?.getBoundingClientRect()
      const dialog = popup.current?.getBoundingClientRect()
      if (!rect || !dialog) return
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - dialog.width - 8))
      const below = rect.bottom + 4
      const top = below + dialog.height <= window.innerHeight - 8 ? below :
        Math.max(8, Math.min(rect.top - dialog.height - 4, window.innerHeight - dialog.height - 8))
      setPosition({ left, top })
    }
    reposition()
    window.addEventListener('resize', reposition)
    window.addEventListener('scroll', reposition, true)
    return () => {
      window.removeEventListener('resize', reposition)
      window.removeEventListener('scroll', reposition, true)
    }
  }, [open, year, month])

  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target) && !popup.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  function changeMonth(offset: number, focus = false, currentDay = day) {
    const total = year * 12 + month + offset
    const nextYear = Math.floor(total / 12)
    const nextMonth = ((total % 12) + 12) % 12
    if (nextYear < 1930 || nextYear > maxYear) return
    focusGrid.current = focus
    setYear(nextYear)
    setMonth(nextMonth)
    setDay(Math.min(currentDay, daysInMonth(nextYear, nextMonth)))
  }

  function onDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentDay: number) {
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      event.stopPropagation()
      changeMonth(event.key === 'PageUp' ? -1 : 1, true, currentDay)
      return
    }
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (!(event.key in offsets)) return
    event.preventDefault()
    event.stopPropagation()
    const date = new Date(Date.UTC(year, month, currentDay + offsets[event.key]))
    const nextYear = date.getUTCFullYear()
    if (nextYear < 1930 || nextYear > maxYear) return
    focusGrid.current = true
    setYear(nextYear)
    setMonth(date.getUTCMonth())
    setDay(date.getUTCDate())
  }

  const firstDay = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
  const weekdayFormatter = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })
  const fullFormatter = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return <div className="date-picker" ref={wrapper}>
    <span className="month-label" id={id}>{label}</span>
    <button type="button" ref={trigger} className={`month-trigger${isValidIsoDate(value) ? '' : ' empty'}`}
      aria-labelledby={`${id} ${id}-value`} aria-haspopup="dialog" aria-expanded={open} onClick={() => open ? close() : show()}>
      <span id={`${id}-value`}>{isValidIsoDate(value) ? formatBirthDate(value, language) : words.choose}</span>
    </button>
    {open && createPortal(<div ref={popup} className="date-dialog" role="dialog" aria-label={words.dialog} lang={language}
      style={{ left: position.left, top: position.top }} onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() }
    }}>
      <div className="date-picker-controls">
        <button type="button" aria-label={words.previous} disabled={year === 1930 && month === 0} onClick={() => changeMonth(-1)}>‹</button>
        <select aria-label={words.month} value={month} onChange={(event) => {
          const next = Number(event.target.value)
          setMonth(next)
          setDay(Math.min(day, daysInMonth(year, next)))
        }}>{Array.from({ length: 12 }, (_, index) => <option key={index} value={index}>{monthFormatter.format(new Date(Date.UTC(2020, index, 1)))}</option>)}</select>
        <select aria-label={words.year} value={year} onChange={(event) => {
          const next = Number(event.target.value)
          setYear(next)
          setDay(Math.min(day, daysInMonth(next, month)))
        }}>{Array.from({ length: maxYear - 1929 }, (_, index) => <option key={1930 + index} value={1930 + index}>{1930 + index}</option>)}</select>
        <button type="button" aria-label={words.next} disabled={year === maxYear && month === 11} onClick={() => changeMonth(1)}>›</button>
      </div>
      <div className="day-grid" role="group" aria-label={words.dialog}>
        {Array.from({ length: 7 }, (_, index) => <span key={index} aria-hidden="true">
          {weekdayFormatter.format(new Date(Date.UTC(2020, 5, 1 + index)))}
        </span>)}
        {Array.from({ length: firstDay }, (_, index) => <span key={`empty-${index}`} />)}
        {Array.from({ length: daysInMonth(year, month) }, (_, index) => {
          const number = index + 1
          const date = isoDate(year, month, number)
          return <button key={date} type="button" ref={(node) => { days.current[number] = node }}
            tabIndex={number === day ? 0 : -1} aria-pressed={value === date}
            aria-label={fullFormatter.format(new Date(Date.UTC(year, month, number)))}
            onFocus={() => setDay(number)} onKeyDown={(event) => onDayKeyDown(event, number)} onClick={() => { onChange(date); close() }}>{number}</button>
        })}
      </div>
      <div className="month-options">
        <button type="button" onClick={() => { onChange(''); close() }}>{words.clear}</button>
        <button type="button" onClick={close}>{words.close}</button>
      </div>
    </div>, document.body)}
  </div>
}
