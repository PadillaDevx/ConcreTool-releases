// ── Shared UI colors ─────────────────────────────────────────────────
// Single source of truth for every hex literal used outside Ant Design tokens.
// Import from here instead of hardcoding hex strings in components.

export const C = {
    // Brand / accents
    brand: '#ef4444',
    brandDark: '#3b3b5c',

    // Semantic
    success: '#22c55e',
    successLight: '#4ade80',
    successDark: '#16a34a',
    warning: '#f59e0b',
    info: '#3b82f6',
    purple: '#7c3aed',
    expired: '#ea580c',

    // Status badge palette
    statusPending: '#c2793a',
    statusSent: '#a5b4fc',
    statusApproved: '#3a8a5a',
    statusRejected: '#c45252',

    // Neutral backgrounds
    darkBg: '#0e1420',
    lightBg: '#f0f4fa',

    // Text / UI
    white: '#fff',
    grayFallback: '#6b7280',
    antBorder: '#d9d9d9',
} as const

// ── Excel ARGB constants ─────────────────────────────────────────────
// Used by ledgerExcel, clientExcel, payrollExcel.

export const EXCEL = {
    BRAND: 'FFEF4444',
    DARK_BG: 'FF1A1A1A',
    LIGHT_BG: 'FFF3F4F6',
    WHITE_FG: 'FFFFFFFF',
    WORKER_BG: 'FF374151',
} as const
