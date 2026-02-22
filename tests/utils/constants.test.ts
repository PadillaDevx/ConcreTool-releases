import { describe, it, expect } from 'vitest'
import { toSlug } from '../../src/renderer/src/utils/constants'

describe('toSlug', () => {
    it('replaces spaces with underscores', () => {
        expect(toSlug('hello world')).toBe('hello_world')
    })

    it('removes special characters', () => {
        expect(toSlug('hello@world!')).toBe('helloworld')
        expect(toSlug('price: $5.00')).toBe('price_500')
    })

    it('preserves alphanumeric characters and underscores', () => {
        expect(toSlug('abc_123')).toBe('abc_123')
        expect(toSlug('Area1')).toBe('Area1')
    })

    it('truncates to maxLength (default 30)', () => {
        const long = 'a'.repeat(50)
        expect(toSlug(long)).toHaveLength(30)
    })

    it('truncates to custom maxLength', () => {
        expect(toSlug('hello world test', 5)).toBe('hello')
    })

    it('handles empty string', () => {
        expect(toSlug('')).toBe('')
    })

    it('handles string with only special characters', () => {
        expect(toSlug('@#$%')).toBe('')
    })

    it('collapses multiple consecutive spaces into a single underscore', () => {
        // \s+ matches one-or-more spaces, replacing them with a single '_'
        expect(toSlug('a  b')).toBe('a_b')
    })
})
