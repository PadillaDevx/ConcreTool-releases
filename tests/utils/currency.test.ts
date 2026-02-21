import { describe, it, expect } from 'vitest'
import { formatCurrency, convertCurrency } from '../../src/renderer/src/utils/currency'

describe('formatCurrency', () => {
    it('formats USD correctly', () => {
        const result = formatCurrency(1234.56, 'USD')
        expect(result).toContain('1,234.56')
    })

    it('formats MXN with exchange rate', () => {
        const result = formatCurrency(100, 'MXN', 17.5)
        // 100 * 17.5 = 1,750.00
        expect(result).toContain('1,750.00')
    })

    it('uses default exchange rate when not provided', () => {
        const result = formatCurrency(100, 'MXN')
        expect(result).toContain('1,750.00')
    })

    it('formats zero correctly', () => {
        const result = formatCurrency(0, 'USD')
        expect(result).toContain('0.00')
    })

    it('includes currency symbol for USD', () => {
        const result = formatCurrency(100, 'USD')
        expect(result).toContain('$')
    })
})

describe('convertCurrency', () => {
    it('converts USD to MXN', () => {
        expect(convertCurrency(100, 'USD', 'MXN', 17.5)).toBe(1750)
    })

    it('converts MXN to USD', () => {
        expect(convertCurrency(1750, 'MXN', 'USD', 17.5)).toBe(100)
    })

    it('returns same amount for same currency', () => {
        expect(convertCurrency(100, 'USD', 'USD', 17.5)).toBe(100)
        expect(convertCurrency(100, 'MXN', 'MXN', 17.5)).toBe(100)
    })

    it('rounds to 2 decimal places', () => {
        const result = convertCurrency(100, 'USD', 'MXN', 17.53)
        expect(result).toBe(1753)
    })

    it('handles small amounts in MXN to USD', () => {
        const result = convertCurrency(1, 'MXN', 'USD', 17.5)
        expect(result).toBe(0.06)
    })
})
