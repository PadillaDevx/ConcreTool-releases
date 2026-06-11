import { describe, it, expect } from 'vitest'
import {
    sanitizeString,
    validateEnum,
    validateNumber,
    validateId,
    validateEstimatePayload,
    validateTemplatePayload,
    validateStatus,
    validateListOptions,
    sanitizeSearchQuery
} from '../../src/main/ipc/validation'

// ─── sanitizeString ───────────────────────────────────────────────────────────

describe('sanitizeString', () => {
    it('returns trimmed string for valid input', () => {
        expect(sanitizeString('  hello  ')).toBe('hello')
    })

    it('returns empty string for non-string input', () => {
        expect(sanitizeString(123)).toBe('')
        expect(sanitizeString(null)).toBe('')
        expect(sanitizeString(undefined)).toBe('')
        expect(sanitizeString({})).toBe('')
    })

    it('strips HTML tags', () => {
        expect(sanitizeString('<script>alert("xss")</script>')).toBe('alert("xss")')
        expect(sanitizeString('<b>bold</b>')).toBe('bold')
        expect(sanitizeString('Hello <img src=x onerror=alert(1)> World')).toBe('Hello  World')
    })

    it('strips nested/obfuscated HTML tags and stray angle brackets', () => {
        expect(sanitizeString('<<script>script>alert(1)</<script>script>')).toBe('scriptalert(1)script')
    })

    it('truncates to maxLength', () => {
        const long = 'a'.repeat(1000)
        expect(sanitizeString(long, 100)).toHaveLength(100)
    })

    it('uses default max length of 500', () => {
        const long = 'a'.repeat(600)
        expect(sanitizeString(long)).toHaveLength(500)
    })
})

// ─── validateEnum ─────────────────────────────────────────────────────────────

describe('validateEnum', () => {
    const allowed = ['a', 'b', 'c'] as const

    it('returns value when it belongs to allowed set', () => {
        expect(validateEnum('a', allowed, 'c')).toBe('a')
        expect(validateEnum('b', allowed, 'c')).toBe('b')
    })

    it('returns fallback for invalid value', () => {
        expect(validateEnum('d', allowed, 'c')).toBe('c')
        expect(validateEnum(123, allowed, 'c')).toBe('c')
        expect(validateEnum(null, allowed, 'c')).toBe('c')
    })
})

// ─── validateNumber ───────────────────────────────────────────────────────────

describe('validateNumber', () => {
    it('returns value for valid non-negative numbers', () => {
        expect(validateNumber(42)).toBe(42)
        expect(validateNumber(0)).toBe(0)
        expect(validateNumber(3.14)).toBe(3.14)
    })

    it('returns fallback for negative numbers', () => {
        expect(validateNumber(-1)).toBe(0)
        expect(validateNumber(-100, 5)).toBe(5)
    })

    it('returns fallback for non-number input', () => {
        expect(validateNumber('42')).toBe(0)
        expect(validateNumber(NaN)).toBe(0)
        expect(validateNumber(Infinity)).toBe(0)
        expect(validateNumber(null)).toBe(0)
    })
})

// ─── validateId ───────────────────────────────────────────────────────────────

describe('validateId', () => {
    it('returns value for valid positive integers', () => {
        expect(validateId(1)).toBe(1)
        expect(validateId(999)).toBe(999)
    })

    it('throws for non-positive integers', () => {
        expect(() => validateId(0)).toThrow('Invalid ID')
        expect(() => validateId(-1)).toThrow('Invalid ID')
        expect(() => validateId(1.5)).toThrow('Invalid ID')
    })

    it('throws for non-number input', () => {
        expect(() => validateId('1')).toThrow('Invalid ID')
        expect(() => validateId(null)).toThrow('Invalid ID')
        expect(() => validateId(undefined)).toThrow('Invalid ID')
    })
})

// ─── validateEstimatePayload ──────────────────────────────────────────────────

describe('validateEstimatePayload', () => {
    it('validates and maps a correct payload', () => {
        const result = validateEstimatePayload({
            clientName: 'John Doe',
            clientAddress: '123 Main St',
            projectType: 'driveway',
            status: 'pending',
            currency: 'MXN',
            unitSystem: 'metric',
            totalAmount: 1500.50,
            data: { serviceAreas: [] },
            notes: 'Test note'
        })

        expect(result).toEqual({
            client_name: 'John Doe',
            client_address: '123 Main St',
            project_type: 'driveway',
            status: 'pending',
            currency: 'MXN',
            unit_system: 'metric',
            total_amount: 1500.50,
            data_json: '{"serviceAreas":[]}',
            notes: 'Test note'
        })
    })

    it('applies defaults for missing fields', () => {
        const result = validateEstimatePayload({})

        expect(result.client_name).toBe('')
        expect(result.project_type).toBe('regular')
        expect(result.status).toBe('draft')
        expect(result.currency).toBe('USD')
        expect(result.unit_system).toBe('imperial')
        expect(result.total_amount).toBe(0)
        expect(result.data_json).toBe('{}')
        expect(result.notes).toBe('')
    })

    it('strips HTML from string fields', () => {
        const result = validateEstimatePayload({
            clientName: '<script>alert("xss")</script>John',
            notes: '<b>bold note</b>'
        })

        expect(result.client_name).toBe('alert("xss")John')
        expect(result.notes).toBe('bold note')
    })

    it('falls back to defaults for invalid enum values', () => {
        const result = validateEstimatePayload({
            projectType: 'invalid_type',
            status: 'hacked',
            currency: 'BTC',
            unitSystem: 'banana'
        })

        expect(result.project_type).toBe('regular')
        expect(result.status).toBe('draft')
        expect(result.currency).toBe('USD')
        expect(result.unit_system).toBe('imperial')
    })

    it('rejects negative totalAmount', () => {
        const result = validateEstimatePayload({ totalAmount: -500 })
        expect(result.total_amount).toBe(0)
    })

    it('handles non-object data gracefully', () => {
        const result = validateEstimatePayload({ data: 'not an object' })
        expect(result.data_json).toBe('{}')
    })

    it('throws for null/undefined payload', () => {
        expect(() => validateEstimatePayload(null)).toThrow('Invalid payload')
        expect(() => validateEstimatePayload(undefined)).toThrow('Invalid payload')
        expect(() => validateEstimatePayload('string')).toThrow('Invalid payload')
    })
})

// ─── validateTemplatePayload ──────────────────────────────────────────────────

describe('validateTemplatePayload', () => {
    it('validates a correct template payload', () => {
        const result = validateTemplatePayload({
            name: 'My Template',
            type: 'custom',
            data: { sections: {} }
        })

        expect(result).toEqual({
            name: 'My Template',
            type: 'custom',
            data_json: '{"sections":{}}'
        })
    })

    it('uses "Custom" as default name when empty', () => {
        const result = validateTemplatePayload({})
        expect(result.name).toBe('Custom')
        expect(result.type).toBe('custom')
    })

    it('strips HTML from template name and type', () => {
        const result = validateTemplatePayload({
            name: '<b>Malicious</b>',
            type: '<script>x</script>'
        })

        expect(result.name).toBe('Malicious')
        expect(result.type).toBe('x')
    })

    it('throws for non-object payload', () => {
        expect(() => validateTemplatePayload(null)).toThrow('Invalid payload')
        expect(() => validateTemplatePayload(42)).toThrow('Invalid payload')
    })
})

// ─── validateStatus ───────────────────────────────────────────────────────────

describe('validateStatus', () => {
    it('returns valid status values', () => {
        expect(validateStatus('draft')).toBe('draft')
        expect(validateStatus('approved')).toBe('approved')
        expect(validateStatus('expired')).toBe('expired')
        expect(validateStatus('pending_response')).toBe('pending_response')
    })

    it('throws for invalid status', () => {
        expect(() => validateStatus('invalid')).toThrow('Invalid status')
        expect(() => validateStatus(123)).toThrow('Invalid status')
        expect(() => validateStatus(null)).toThrow('Invalid status')
    })
})

// ─── validateListOptions ──────────────────────────────────────────────────────

describe('validateListOptions', () => {
    it('returns defaults for undefined input', () => {
        const result = validateListOptions(undefined)
        expect(result).toEqual({ limit: 50, offset: 0 })
    })

    it('validates and clamps limit and offset', () => {
        const result = validateListOptions({ limit: 200, offset: -5 })
        expect(result.limit).toBe(200) // within 1..500 cap
        expect(result.offset).toBe(0)
    })

    it('clamps limit above 500 to 500', () => {
        const result = validateListOptions({ limit: 9999 })
        expect(result.limit).toBe(500)
    })

    it('accepts valid status filter', () => {
        const result = validateListOptions({ status: 'approved' })
        expect(result.status).toBe('approved')
    })

    it('ignores invalid status filter', () => {
        const result = validateListOptions({ status: 'invalid' })
        expect(result.status).toBeUndefined()
    })

    it('handles non-numeric limit/offset gracefully', () => {
        const result = validateListOptions({ limit: 'abc', offset: null })
        expect(result.limit).toBe(50)
        expect(result.offset).toBe(0)
    })
})

// ─── sanitizeSearchQuery ──────────────────────────────────────────────────────

describe('sanitizeSearchQuery', () => {
    it('returns trimmed query string', () => {
        expect(sanitizeSearchQuery('  hello  ')).toBe('hello')
    })

    it('strips HTML from query', () => {
        expect(sanitizeSearchQuery('<script>alert(1)</script>search')).toBe('alert(1)search')
    })

    it('returns empty for non-string input', () => {
        expect(sanitizeSearchQuery(123)).toBe('')
        expect(sanitizeSearchQuery(null)).toBe('')
    })

    it('truncates long queries', () => {
        const long = 'x'.repeat(600)
        expect(sanitizeSearchQuery(long)).toHaveLength(500)
    })
})
