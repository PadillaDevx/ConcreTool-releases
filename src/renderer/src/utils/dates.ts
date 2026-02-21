/**
 * Format an ISO date string to a locale-friendly short date.
 * Falls back to the raw ISO slice if parsing fails.
 * @param lang - 'en' | 'es' — defaults to 'en'
 */
export function formatDate(isoString: string | undefined | null, lang: string = 'en'): string {
    if (!isoString) return '—'
    try {
        const date = new Date(isoString)
        if (isNaN(date.getTime())) return isoString.slice(0, 10)
        const locale = lang === 'es' ? 'es-MX' : 'en-US'
        return date.toLocaleDateString(locale, {
            month: '2-digit',
            day: '2-digit',
            year: 'numeric'
        })
    } catch {
        return isoString.slice(0, 10)
    }
}
