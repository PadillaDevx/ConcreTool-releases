import { useSettingsStore } from '../store/settingsStore'
import { formatCurrency, convertCurrency } from '../utils/currency'
import type { Currency } from '../types/estimate'

export function useCurrency() {
    const currency = useSettingsStore((s) => s.settings.currency)
    const exchangeRate = useSettingsStore((s) => s.settings.exchangeRate)

    return {
        currency,
        exchangeRate,
        /** Format a USD amount to the active currency display string */
        format: (amountUSD: number): string => formatCurrency(amountUSD, currency, exchangeRate),
        /** Convert amount from one currency to another */
        convert: (amount: number, from: Currency, to: Currency): number =>
            convertCurrency(amount, from, to, exchangeRate),
        symbol: currency === 'MXN' ? 'MX$' : '$',
        currencyCode: currency
    }
}
