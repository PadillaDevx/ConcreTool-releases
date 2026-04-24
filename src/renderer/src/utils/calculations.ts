import { convertToFeet } from './units'
import type {
    DimensionInput,
    RectangularInputs,
    CircularInputs,
    TubeInputs,
    StairsInputs,
    CurbInputs,
    ConcreteSubSection,
} from '../types/estimate'

// ─── Pure calculation functions ───────────────────────────────────────────────
// All inputs in US/Imperial units (feet, inches, yards).
// Rounded to 2 decimal places throughout.

const round2 = (n: number): number => Math.round(n * 100) / 100

// ─── Shape volume helpers ─────────────────────────────────────────────────────

const toFt = (d: DimensionInput): number => convertToFeet(d.value, d.unit)

/** Returns volume in cubic feet (ft³) */
export const calcVolumeRectangular = (inputs: RectangularInputs): number =>
    toFt(inputs.length) * toFt(inputs.width) * toFt(inputs.thickness)

/** Returns volume in cubic feet (ft³) */
export const calcVolumeCircular = (inputs: CircularInputs): number => {
    const r = toFt(inputs.diameter) / 2
    return Math.PI * r * r * toFt(inputs.height)
}

/** Returns volume in cubic feet (ft³) */
export const calcVolumeTube = (inputs: TubeInputs): number => {
    const ro = toFt(inputs.outerDiameter) / 2
    const ri = toFt(inputs.innerDiameter) / 2
    return Math.PI * (ro * ro - ri * ri) * toFt(inputs.height)
}

/** Returns volume in cubic feet (ft³) */
export const calcVolumeStairs = (inputs: StairsInputs): number => {
    const platformVol = toFt(inputs.run) * toFt(inputs.platformDepth) * toFt(inputs.width)
    return inputs.numberOfSteps * toFt(inputs.run) * toFt(inputs.rise) * toFt(inputs.width) + platformVol
}

/** Returns volume in cubic feet (ft³) */
export const calcVolumeCurb = (inputs: CurbInputs): number => {
    const length = toFt(inputs.length)
    const curbVol = length * toFt(inputs.curbDepth) * toFt(inputs.curbHeight)
    const gutterVol = length * toFt(inputs.gutterWidth) * toFt(inputs.flagThickness)
    return curbVol + gutterVol
}

/** Dispatches to the correct shape calculator and multiplies by quantity */
export const calcVolumeByShape = (sub: ConcreteSubSection): number => {
    const qty = sub.quantity ?? 1
    switch (sub.shapeType) {
        case 'rectangular': return calcVolumeRectangular(sub.inputs as RectangularInputs) * qty
        case 'circular':    return calcVolumeCircular(sub.inputs as CircularInputs) * qty
        case 'tube':        return calcVolumeTube(sub.inputs as TubeInputs) * qty
        case 'stairs':      return calcVolumeStairs(sub.inputs as StairsInputs) * qty
        case 'curb':        return calcVolumeCurb(sub.inputs as CurbInputs) * qty
        default:            return 0
    }
}

/** Convert cubic feet to cubic yards */
export const ft3ToYd3 = (ft3: number): number => round2(ft3 / 27)

/** Apply waste percentage to a yd³ value */
export const applyWaste = (yd3: number, wastePercent: number): number =>
    round2(yd3 * (1 + (wastePercent || 0) / 100))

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
