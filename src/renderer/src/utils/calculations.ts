// ─── Pure calculation functions ───────────────────────────────────────────────
// All inputs in US/Imperial units (feet, inches, yards).
// Rounded to 2 decimal places throughout.

const round2 = (n: number): number => Math.round(n * 100) / 100

// ─── Concrete ─────────────────────────────────────────────────────────────────

/** Returns square feet */
export const calcTotalSqFt = (lengthFt: number, widthFt: number): number =>
    round2(lengthFt * widthFt)

/**
 * Standard concrete volume formula:
 *   yd³ = (ft² × thickness_inches / 12) / 27
 */
export const calcTotalYards = (totalSqFt: number, thicknessInches: number): number => {
    if (thicknessInches <= 0) return 0
    return round2((totalSqFt * (thicknessInches / 12)) / 27)
}

/** Labor cost = price per ft² × total ft² */
export const calcLaborConcrete = (pricePerSqFt: number, totalSqFt: number): number =>
    round2(pricePerSqFt * totalSqFt)

// ─── Demolition ───────────────────────────────────────────────────────────────

export const calcDemolition = (
    lengthFt: number,
    widthFt: number,
    pricePerSqFt: number
): number => round2(lengthFt * widthFt * pricePerSqFt)

// ─── Materials ────────────────────────────────────────────────────────────────

export const calcLineTotal = (qty: number, unitPrice: number): number =>
    round2(qty * unitPrice)

export const calcMaterialsTotal = (
    items: Array<{ qty: number; unitPrice: number }>
): number => round2(items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0))

// ─── Rebar ────────────────────────────────────────────────────────────────────

export const calcRebarTotal = (pieces: number, costPerPiece: number): number =>
    round2(pieces * costPerPiece)

// ─── Gravel ───────────────────────────────────────────────────────────────────

export const calcGravelTotal = (quantity: number, pricePerTrailer: number, trailers = 1): number =>
    round2(quantity * pricePerTrailer * trailers)

// ─── Helpers ──────────────────────────────────────────────────────────────────

export const calcHelpersTotal = (
    helpers: Array<{ pay: number; days: number; hours?: number; payMode?: 'day' | 'hour' }>,
    gas: number
): number => {
    const payTotal = helpers.reduce((sum, h) => {
        const qty = h.payMode === 'hour' ? (h.hours ?? 1) : h.days
        return sum + h.pay * qty
    }, 0)
    return round2(payTotal + gas)
}

// ─── Concrete price ───────────────────────────────────────────────────────────

export const calcConcretePrice = (totalYards: number, pricePerYard: number): number =>
    round2(totalYards * pricePerYard)

// ─── Grand total ──────────────────────────────────────────────────────────────

export interface GrandTotalParts {
    laborConcrete: number
    demolition: number
    materials: number
    rebar: number
    gravel: number
    helpers: number
    concretePrice: number
}

export const calcGrandTotal = (parts: GrandTotalParts): number =>
    round2(
        parts.laborConcrete +
        parts.demolition +
        parts.materials +
        parts.rebar +
        parts.gravel +
        parts.helpers +
        parts.concretePrice
    )
