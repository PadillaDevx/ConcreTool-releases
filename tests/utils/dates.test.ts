import { describe, it, expect } from 'vitest'
import { formatDate } from '../../src/renderer/src/utils/dates'

describe('formatDate', () => {
    it('returns — for null', () => {
        expect(formatDate(null)).toBe('—')
    })

    it('returns — for undefined', () => {
        expect(formatDate(undefined)).toBe('—')
    })

    it('returns — for empty string', () => {
        expect(formatDate('')).toBe('—')
    })

    it('formats an ISO date string in English (en-US)', () => {
        const result = formatDate('2024-06-15', 'en')
        // en-US locale formats as MM/DD/YYYY
        expect(result).toMatch(/06\/15\/2024/)
    })

    it('formats an ISO date string in Spanish (es-MX)', () => {
        const result = formatDate('2024-06-15', 'es')
        // es-MX locale formats as DD/MM/YYYY
        expect(result).toMatch(/15\/06\/2024/)
    })

    it('defaults to English locale when lang is not provided', () => {
        const result = formatDate('2024-01-01')
        expect(result).toMatch(/01\/01\/2024/)
    })

    it('falls back to raw ISO slice for invalid date strings', () => {
        // 'not-a-date' is exactly 10 chars, so slice(0, 10) returns the whole string
        const result = formatDate('not-a-date')
        expect(result).toBe('not-a-date')
    })

    it('handles ISO datetime strings (with time component)', () => {
        const result = formatDate('2024-03-20T12:00:00.000Z', 'en')
        expect(result).toMatch(/\d{2}\/\d{2}\/2024/)
    })
})
