import { describe, expect, it } from 'vitest'
import { compareDates, formatBirthDate, formatDate, formatPeriod, isValidBirthAge, isValidDate, isValidIsoDate } from './dates'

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
    expect(formatPeriod('2021-01', '2025-12')).toBe('janvier 2021 à décembre 2025')
    expect(formatPeriod('2019', '2021')).toBe('2019 à 2021')
    expect(formatPeriod('2023-01', '', true)).toBe('depuis janvier 2023')
    expect(formatPeriod('', '', true)).toBe("aujourd'hui")
    expect(formatPeriod('2020-02', '2020-02')).toBe('février 2020')
    expect(formatPeriod('2020', '')).toBe('2020')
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

  it('formate les périodes en anglais', () => {
    expect(formatDate('2022-03', 'en')).toBe('Mar 2022')
    expect(formatPeriod('2021-01', '2025-12', false, 'en')).toBe('Jan 2021 to Dec 2025')
    expect(formatPeriod('2023-01', '', true, 'en')).toBe('Since Jan 2023')
    expect(formatPeriod('2019', '2021', false, 'en')).toBe('2019 to 2021')
    expect(formatPeriod('2021', '2021', false, 'en')).toBe('2021')
    expect(formatPeriod('', '', true, 'en')).toBe('Present')
  })

  it('valide les dates complètes et respecte les années bissextiles', () => {
    for (const date of ['1990-03-12', '2000-02-29', '0001-01-01']) expect(isValidIsoDate(date)).toBe(true)
    for (const date of ['', '1900-02-29', '2023-02-29', '2024-13-01', '2024-04-31', '0000-01-01', '2024-1-01']) {
      expect(isValidIsoDate(date)).toBe(false)
    }
  })

  it('formate la naissance et préserve le texte libre historique', () => {
    expect(formatBirthDate('1990-03-12', 'fr')).toBe('12 mars 1990')
    expect(formatBirthDate('1990-03-12', 'en')).toBe('12 March 1990')
    expect(formatBirthDate('age:35', 'fr')).toBe('35 ans')
    expect(formatBirthDate('age:35', 'en')).toBe('35 years old')
    expect(formatBirthDate('35 ans environ', 'en')).toBe('35 ans environ')
    expect(isValidBirthAge('age:15')).toBe(false)
    expect(isValidBirthAge('age:100')).toBe(false)
    expect(isValidBirthAge('age:16')).toBe(true)
    expect(isValidBirthAge('age:99')).toBe(true)
  })
})
