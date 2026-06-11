import { describe, it, expect } from 'vitest'
import { toSlug, getEffectiveStatus } from '../../src/renderer/src/utils/constants'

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

// ─── getEffectiveStatus ───────────────────────────────────────────────────────

describe('getEffectiveStatus', () => {
    const freshDate = new Date(Date.now() - 5 * 86_400_000).toISOString() // 5 days ago
    const oldDate = new Date(Date.now() - 35 * 86_400_000).toISOString() // 35 days ago

    it('returns approved unchanged regardless of age', () => {
        expect(getEffectiveStatus({ status: 'approved', created_at: oldDate })).toBe('approved')
    })

    it('returns rejected unchanged regardless of age', () => {
        expect(getEffectiveStatus({ status: 'rejected', created_at: oldDate })).toBe('rejected')
    })

    it('keeps sent when less than 30 days old', () => {
        expect(getEffectiveStatus({ status: 'sent', created_at: freshDate })).toBe('sent')
    })

    it('keeps pending when less than 30 days old', () => {
        expect(getEffectiveStatus({ status: 'pending', created_at: freshDate })).toBe('pending')
    })

    it('returns draft when less than 30 days old', () => {
        expect(getEffectiveStatus({ status: 'draft', created_at: freshDate })).toBe('draft')
    })

    it('returns draft unchanged regardless of age (drafts never auto-expire)', () => {
        expect(getEffectiveStatus({ status: 'draft', created_at: oldDate })).toBe('draft')
    })

    it('treats stale sent estimates as expired', () => {
        expect(getEffectiveStatus({ status: 'sent', created_at: oldDate })).toBe('expired')
    })

    it('treats stale pending estimates as expired', () => {
        expect(getEffectiveStatus({ status: 'pending', created_at: oldDate })).toBe('expired')
    })

    it('returns expired only when stored as expired', () => {
        expect(getEffectiveStatus({ status: 'expired', created_at: freshDate })).toBe('expired')
    })
})
