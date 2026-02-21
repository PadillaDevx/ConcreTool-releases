import type { ThemeConfig } from 'antd'

// ── Design tokens ────────────────────────────────────────────────────

// Dark mode
const D_BG = '#0b1018'
const D_SURFACE = '#131b28'
const D_SURFACE2 = '#1a2636'
const D_BORDER = '#2a3a52'
const D_ACCENT = '#ef4444'
const D_GREEN = '#4ade80'
const D_YELLOW = '#fcd34d'
const D_RED = '#f87171'
const D_INDIGO = '#a5b4fc'
const D_TEXT = '#dde6f5'
const D_TEXT2 = '#7d95b8'
const D_TEXT3 = '#435570'

// Light mode
const L_BG = '#f0f4fa'
const L_SURFACE = '#ffffff'
const L_SURFACE2 = '#f5f8fe'
const L_BORDER = '#d8e2f0'
const L_ACCENT = '#ef4444'
const L_GREEN = '#16a34a'
const L_YELLOW = '#b45309'
const L_RED = '#dc2626'
const L_INDIGO = '#4f46e5'
const L_TEXT = '#1a2540'
const L_TEXT2 = '#4a6080'
const L_TEXT3 = '#8da0be'

const FONT = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"

// ── Light theme ──────────────────────────────────────────────────────

export const lightTheme: ThemeConfig = {
    token: {
        colorPrimary: L_ACCENT,
        colorLink: L_ACCENT,
        colorSuccess: L_GREEN,
        colorWarning: L_YELLOW,
        colorError: L_RED,
        borderRadius: 8,
        fontFamily: FONT,
        colorBgContainer: L_SURFACE,
        colorBgElevated: L_SURFACE,
        colorBgLayout: L_BG,
        colorBorder: L_BORDER,
        colorBorderSecondary: L_BORDER,
        colorText: L_TEXT,
        colorTextSecondary: L_TEXT2,
        colorTextTertiary: L_TEXT3,
        colorTextPlaceholder: L_TEXT3
    },
    components: {
        Layout: {
            siderBg: L_SURFACE,
            headerBg: L_SURFACE,
            bodyBg: L_BG
        },
        Menu: {
            itemSelectedBg: `rgba(239, 68, 68, 0.10)`,
            itemSelectedColor: L_ACCENT,
            itemHoverBg: `rgba(239, 68, 68, 0.06)`,
            itemHoverColor: L_ACCENT,
            groupTitleColor: L_TEXT3,
            groupTitleFontSize: 11
        },
        Card: { borderRadiusLG: 12 },
        Button: { borderRadius: 8 },
        Table: {
            borderRadius: 8,
            headerBg: L_SURFACE2,
            rowHoverBg: L_SURFACE2
        },
        Input: {
            colorBgContainer: L_SURFACE2,
            borderRadius: 8
        },
        Segmented: {
            trackBg: L_SURFACE2,
            itemSelectedBg: L_ACCENT,
            itemSelectedColor: '#ffffff'
        },
        Statistic: { titleFontSize: 13, contentFontSize: 28 },
        Tag: { borderRadiusSM: 12 }
    }
}

// ── Dark theme ───────────────────────────────────────────────────────

export const darkTheme: ThemeConfig = {
    token: {
        colorPrimary: D_ACCENT,
        colorLink: D_ACCENT,
        colorSuccess: D_GREEN,
        colorWarning: D_YELLOW,
        colorError: D_RED,
        borderRadius: 8,
        fontFamily: FONT,
        colorBgBase: D_BG,
        colorBgContainer: D_SURFACE,
        colorBgElevated: D_SURFACE2,
        colorBgLayout: D_BG,
        colorBorder: D_BORDER,
        colorBorderSecondary: D_BORDER,
        colorText: D_TEXT,
        colorTextSecondary: D_TEXT2,
        colorTextTertiary: D_TEXT3,
        colorTextPlaceholder: D_TEXT3
    },
    components: {
        Layout: {
            siderBg: D_SURFACE,
            headerBg: D_SURFACE,
            bodyBg: D_BG
        },
        Menu: {
            darkItemBg: D_SURFACE,
            darkSubMenuItemBg: D_SURFACE,
            darkItemSelectedBg: `rgba(239, 68, 68, 0.15)`,
            darkItemSelectedColor: D_ACCENT,
            darkItemHoverBg: `rgba(239, 68, 68, 0.08)`,
            darkItemHoverColor: D_ACCENT,
            itemBg: D_SURFACE,
            subMenuItemBg: D_SURFACE,
            itemSelectedBg: `rgba(239, 68, 68, 0.15)`,
            itemSelectedColor: D_ACCENT,
            itemHoverBg: `rgba(239, 68, 68, 0.08)`,
            itemHoverColor: D_ACCENT,
            groupTitleColor: D_TEXT3,
            groupTitleFontSize: 11
        },
        Card: {
            colorBgContainer: D_SURFACE,
            borderRadiusLG: 12
        },
        Button: { borderRadius: 8 },
        Table: {
            colorBgContainer: 'transparent',
            borderRadius: 8,
            headerBg: D_SURFACE2,
            rowHoverBg: D_SURFACE2
        },
        Input: {
            colorBgContainer: D_SURFACE2,
            borderRadius: 8
        },
        Segmented: {
            trackBg: D_SURFACE2,
            itemSelectedBg: D_ACCENT,
            itemSelectedColor: D_BG
        },
        Statistic: { titleFontSize: 13, contentFontSize: 28 },
        Tag: { borderRadiusSM: 12 }
    }
}

// Tokens exportados para usar en componentes
export const darkTokens = { D_BG, D_SURFACE, D_SURFACE2, D_BORDER, D_ACCENT, D_GREEN, D_YELLOW, D_RED, D_INDIGO, D_TEXT, D_TEXT2, D_TEXT3 }
export const lightTokens = { L_BG, L_SURFACE, L_SURFACE2, L_BORDER, L_ACCENT, L_GREEN, L_YELLOW, L_RED, L_INDIGO, L_TEXT, L_TEXT2, L_TEXT3 }
