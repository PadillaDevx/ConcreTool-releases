// ─── Allowed values (source of truth: DB constraints + TypeScript types) ──────

const VALID_STATUSES = ['draft', 'pending', 'sent', 'approved', 'rejected', 'expired', 'pending_response'] as const
const VALID_PROJECT_TYPES = ['regular', 'stamped', 'demolition', 'driveway', 'patio', 'sidewalk', 'steps', 'custom'] as const
const VALID_CURRENCIES = ['USD', 'MXN'] as const
const VALID_UNIT_SYSTEMS = ['imperial', 'metric'] as const

const MAX_STRING_LENGTH = 500
const MAX_NOTES_LENGTH = 5000
const MAX_TEMPLATE_NAME_LENGTH = 200

// ─── Primitive validators ─────────────────────────────────────────────────────

/** Strip HTML/script tags and trim. Returns a plain string. */
export function sanitizeString(value: unknown, maxLength = MAX_STRING_LENGTH): string {
    if (typeof value !== 'string') return ''
    return stripHtmlTags(value)
        .trim()
        .slice(0, maxLength)
}

/** Validate that a value belongs to a fixed set of allowed values. */
export function validateEnum<T extends string>(
    value: unknown,
    allowed: readonly T[],
    fallback: T
): T {
    if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
        return value as T
    }
    return fallback
}

/** Ensure the value is a finite, non-negative number. */
export function validateNumber(value: unknown, fallback = 0): number {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        return value
    }
    return fallback
}

/** Ensure the value is a positive integer (for DB row IDs). */
export function validateId(value: unknown): number {
    if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
        return value
    }
    throw new Error('Invalid ID: expected a positive integer')
}

// ─── Payload validators ───────────────────────────────────────────────────────

export interface ValidatedClientRow {
    name: string
    phone: string
    address: string
    city: string
    state: string
    zip: string
    country: string
}

export function validateClientPayload(payload: unknown): ValidatedClientRow {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid client payload')
    const p = payload as Record<string, unknown>
    return {
        name: sanitizeString(p.name),
        phone: sanitizeString(p.phone ?? ''),
        address: sanitizeString(p.address ?? ''),
        city: sanitizeString(p.city ?? ''),
        state: sanitizeString(p.state ?? ''),
        zip: sanitizeString(p.zip ?? '', 20),
        country: sanitizeString(p.country ?? 'US', 10)
    }
}

export interface ValidatedEstimateRow {
    client_name: string
    client_address: string
    project_type: string
    status: string
    currency: string
    unit_system: string
    total_amount: number
    data_json: string
    notes: string
}

/** Validate and sanitize the full estimate payload before persistence. */
export function validateEstimatePayload(payload: unknown): ValidatedEstimateRow {
    if (!payload || typeof payload !== 'object') {
        throw new Error('Invalid payload: expected an object')
    }

    const p = payload as Record<string, unknown>

    return {
        client_name: sanitizeString(p.clientName),
        client_address: sanitizeString(p.clientAddress),
        project_type: validateEnum(p.projectType, VALID_PROJECT_TYPES, 'regular'),
        status: validateEnum(p.status, VALID_STATUSES, 'draft'),
        currency: validateEnum(p.currency, VALID_CURRENCIES, 'USD'),
        unit_system: validateEnum(p.unitSystem, VALID_UNIT_SYSTEMS, 'imperial'),
        total_amount: validateNumber(p.totalAmount),
        data_json: safeJsonStringify(p.data),
        notes: sanitizeString(p.notes, MAX_NOTES_LENGTH)
    }
}

export interface ValidatedTemplateRow {
    name: string
    type: string
    data_json: string
}

/** Validate and sanitize the template payload before persistence. */
export function validateTemplatePayload(payload: unknown): ValidatedTemplateRow {
    if (!payload || typeof payload !== 'object') {
        throw new Error('Invalid payload: expected an object')
    }

    const p = payload as Record<string, unknown>

    const name = sanitizeString(p.name, MAX_TEMPLATE_NAME_LENGTH)

    return {
        name: name || 'Custom',
        type: sanitizeString(p.type, MAX_STRING_LENGTH) || 'custom',
        data_json: safeJsonStringify(p.data)
    }
}

/** Validate status for the dedicated updateStatus handler. */
export function validateStatus(value: unknown): string {
    if (typeof value === 'string' && (VALID_STATUSES as readonly string[]).includes(value)) {
        return value
    }
    throw new Error(`Invalid status: must be one of ${VALID_STATUSES.join(', ')}`)
}

/** Validate and clamp list options. */
export function validateListOptions(opts: unknown): {
    status?: string
    limit: number
    offset: number
} {
    if (!opts || typeof opts !== 'object') {
        return { limit: 50, offset: 0 }
    }

    const o = opts as Record<string, unknown>

    // H-31: cap raised to 500 so the paginated UI can request real page
    // windows instead of being forced to a 100-row ceiling.
    const result: { status?: string; limit: number; offset: number } = {
        limit: clampInt(o.limit, 1, 500, 50),
        offset: clampInt(o.offset, 0, 100000, 0)
    }

    if (typeof o.status === 'string' && (VALID_STATUSES as readonly string[]).includes(o.status)) {
        result.status = o.status
    }

    return result
}

/** Sanitize a search query string. */
export function sanitizeSearchQuery(query: unknown): string {
    if (typeof query !== 'string') return ''
    return stripHtmlTags(query)
        .trim()
        .slice(0, MAX_STRING_LENGTH)
}

const VALID_PAY_MODES = ['day', 'hour'] as const

export interface ValidatedWorkerRow {
    name: string
    phone: string
    role: string
    default_pay_rate: number
    default_pay_mode: string
    notes: string
}

export function validateWorkerPayload(payload: unknown): ValidatedWorkerRow {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid worker payload')
    const p = payload as Record<string, unknown>
    return {
        name: sanitizeString(p.name),
        phone: sanitizeString(p.phone ?? ''),
        role: sanitizeString(p.role ?? ''),
        default_pay_rate: validateNumber(p.defaultPayRate ?? p.default_pay_rate),
        default_pay_mode: validateEnum(p.defaultPayMode ?? p.default_pay_mode, VALID_PAY_MODES, 'day'),
        notes: sanitizeString(p.notes ?? '', MAX_NOTES_LENGTH)
    }
}

export interface ValidatedWorkEntryRow {
    worker_id: number
    entry_date: string
    description: string
    pay_rate: number
    pay_mode: string
    quantity: number
    estimate_ref: string
}

export function validateWorkEntryPayload(payload: unknown): ValidatedWorkEntryRow {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid work entry payload')
    const p = payload as Record<string, unknown>
    const workerId = typeof p.workerId === 'number' ? p.workerId : Number(p.worker_id)
    if (!Number.isInteger(workerId) || workerId <= 0) throw new Error('Invalid worker_id in work entry')
    const entryDate = sanitizeString(p.entryDate ?? p.entry_date, 30)
    if (!entryDate) throw new Error('entry_date is required')
    return {
        worker_id: workerId,
        entry_date: entryDate,
        description: sanitizeString(p.description ?? ''),
        pay_rate: validateNumber(p.payRate ?? p.pay_rate),
        pay_mode: validateEnum(p.payMode ?? p.pay_mode, VALID_PAY_MODES, 'day'),
        quantity: Math.max(0, validateNumber(p.quantity ?? 1)),
        estimate_ref: sanitizeString(p.estimateRef ?? p.estimate_ref ?? '')
    }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Iteratively strip HTML tags until the string is stable, then remove stray angle brackets. */
function stripHtmlTags(str: string): string {
    const tagPattern = /<[^>]*>/g
    let result = str
    let prev: string
    do {
        prev = result
        result = result.replace(tagPattern, '')
    } while (result !== prev)
    // Remove any remaining angle brackets to prevent partial tag formation
    return result.replace(/[<>]/g, '')
}

/** Safely stringify data to JSON; returns '{}' on non-object input. */
function safeJsonStringify(data: unknown): string {
    if (data === null || data === undefined) return '{}'
    if (typeof data !== 'object') return '{}'
    try {
        return JSON.stringify(data)
    } catch {
        return '{}'
    }
}

/** Clamp a value to an integer within [min, max], returning fallback if invalid. */
function clampInt(value: unknown, min: number, max: number, fallback: number): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
    const int = Math.floor(value)
    return Math.max(min, Math.min(max, int))
}
