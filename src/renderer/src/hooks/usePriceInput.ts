import { useSettingsStore } from '../store/settingsStore'

/**
 * Hook para campos de precio editables.
 *
 * Si la moneda activa es MXN, el usuario ve y escribe en MXN.
 * Internamente el store guarda TODO en USD.
 *
 * toDisplay(usd)  → valor que se muestra en el input
 * toStore(input)  → valor que se guarda en el store (siempre USD)
 * symbol          → símbolo de la moneda activa
 * currencyCode    → "USD" | "MXN"
 */
export function usePriceInput() {
    const currency = useSettingsStore((s) => s.settings.currency)
    const exchangeRate = useSettingsStore((s) => s.settings.exchangeRate)

    const rate = exchangeRate > 0 ? exchangeRate : 17.5

    const toDisplay = (usd: number): number =>
        currency === 'MXN' ? Math.round(usd * rate * 100) / 100 : usd

    const toStore = (input: number): number =>
        currency === 'MXN' ? Math.round((input / rate) * 10000) / 10000 : input

    const symbol = currency === 'MXN' ? 'MX$' : '$'

    return { toDisplay, toStore, symbol, currency, exchangeRate: rate }
}
