import { describe, expect, it } from 'vitest'
import { formatCvDate } from './cvListDate'

describe('Date de modification', () => {
  it("affiche aujourd'hui, hier ou la date complète en heure locale", () => {
    const now = new Date(2026, 11, 7, 18)
    expect(formatCvDate(new Date(2026, 11, 7, 14, 30).toISOString(), now)).toBe("aujourd'hui, 14:30")
    expect(formatCvDate(new Date(2026, 11, 6, 20).toISOString(), now)).toBe('hier')
    expect(formatCvDate(new Date(2026, 11, 2, 8).toISOString(), now)).toBe('02/12/2026')
  })
})
