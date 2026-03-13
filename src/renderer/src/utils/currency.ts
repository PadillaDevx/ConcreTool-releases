import type { Currency } from '../types/estimate'

/**
 * Format a USD amount to display string.
 * Conversion to MXN requires an exchangeRate.
 */
export const formatCurrency = (
    amountUSD: number,
    currency: Currency,
    exchangeRate = 17.5
): string => {
    const amount = currency === 'MXN' ? amountUSD * exchangeRate : amountUSD

    return new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'es-MX', {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount)
}

/**
 * Convert a USD amount to another currency using a manual exchange rate.
 */
export const convertCurrency = (
    amountUSD: number,
    from: Currency,
    to: Currency,
    rate: number
): number => {
    if (from === to) return amountUSD
    if (from === 'USD' && to === 'MXN') return Math.round(amountUSD * rate * 100) / 100
    if (from === 'MXN' && to === 'USD') return Math.round((amountUSD / rate) * 100) / 100
    return amountUSD
}

/**
 * Locale-aware money formatter — no currency conversion.
 * Use when the amount is already in the target currency.
 */
export const formatMoney = (amount: number, currency: Currency): string => {
    return currency === 'MXN'
        ? `$${amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`
        : `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
}
