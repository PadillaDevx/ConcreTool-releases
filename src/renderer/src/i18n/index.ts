import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import es from './es.json'

/**
 * Pick the initial language synchronously from the browser locale so the
 * very first paint already shows the right language. `loadSettings` will
 * override this once the user-saved language is loaded from SQLite.
 */
const SUPPORTED = ['en', 'es'] as const
type SupportedLng = typeof SUPPORTED[number]

function pickInitialLanguage(): SupportedLng {
    const nav = typeof navigator !== 'undefined' ? navigator.language?.slice(0, 2).toLowerCase() : ''
    return (SUPPORTED as readonly string[]).includes(nav) ? (nav as SupportedLng) : 'en'
}

i18n.use(initReactI18next).init({
    resources: {
        en: { translation: en },
        es: { translation: es }
    },
    lng: pickInitialLanguage(),
    fallbackLng: 'en',
    supportedLngs: SUPPORTED as unknown as string[],
    interpolation: {
        escapeValue: false
    }
})

export default i18n

/** Non-hook translation shorthand for use outside React components. */
export function t(key: string): string {
    return i18n.t(key) as string
}
