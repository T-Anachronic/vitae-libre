import { describe, expect, it } from 'vitest'
import { createItem } from '../model/cv'
import { invalidPeriod } from './dateValidation'

describe('Validation de la période', () => {
  it('refuse une fin antérieure mais accepte une date manquante ou une expérience en cours', () => {
    const item = createItem('experience')
    if (!('current' in item)) throw new Error('Type de bloc incorrect')
    expect(invalidPeriod({ ...item, startDate: '2022-03', endDate: '2022-02' })).toBe(true)
    expect(invalidPeriod({ ...item, startDate: '2022-03', endDate: '' })).toBe(false)
    expect(invalidPeriod({ ...item, startDate: '2022-03', endDate: '2022-02', current: true })).toBe(false)
    expect(invalidPeriod({ ...item, startDate: '2022', endDate: '2022-02' })).toBe(false)
  })
})
