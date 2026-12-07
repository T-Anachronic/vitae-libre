import { describe, expect, it } from 'vitest'
import { compareDates, formatDate, formatPeriod, isValidDate } from './dates'

describe('Dates partielles', () => {
  it('accepte uniquement une année ou une année et un mois valides', () => {
    for (const value of ['', '0001', '2020', '2020-01', '2020-12']) expect(isValidDate(value)).toBe(true)
    for (const value of ['0000', '2020-00', '2020-13', '2020-1', '2020-01-01', ' 2020', 'abcd']) {
      expect(isValidDate(value)).toBe(false)
    }
  })

  it('formate les dates et périodes en français, y compris les bornes manquantes', () => {
    expect(formatDate('2020')).toBe('2020')
    expect(formatDate('2020-02')).toBe('février 2020')
    expect(formatDate('2020-13')).toBe('')
    expect(formatPeriod('2020-02', '2022')).toBe('février 2020 – 2022')
    expect(formatPeriod('2020', '', true)).toBe("2020 – aujourd'hui")
    expect(formatPeriod('2020-02', '2020-02')).toBe('février 2020')
    expect(formatPeriod('', '2022')).toBe('2022')
    expect(formatPeriod('', '')).toBe('')
  })

  it('compare les années seules comme chevauchant tous les mois de la même année', () => {
    expect(compareDates('2020', '2020-12')).toBe(0)
    expect(compareDates('2020-01', '2020')).toBe(0)
    expect(compareDates('2020-02', '2020-01')).toBeGreaterThan(0)
    expect(compareDates('2019-12', '2020')).toBeLessThan(0)
    expect(compareDates('', '2020')).toBeLessThan(0)
    expect(compareDates('', '')).toBe(0)
    expect(compareDates('invalide', '')).toBe(0)
  })
})
