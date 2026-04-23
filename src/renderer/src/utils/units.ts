import type { MeasureUnit, UnitSystem } from '../types/estimate'

// ─── Conversion constants ─────────────────────────────────────────────────────
export const FT2_TO_M2 = 0.0929
export const YD3_TO_M3 = 0.7646
export const FT_TO_M = 0.3048
export const IN_TO_CM = 2.54

const round2 = (n: number): number => Math.round(n * 100) / 100

// ─── Display conversions ──────────────────────────────────────────────────────

/** Convert stored ft² to display unit */
export const areaToDisplay = (sqft: number, system: UnitSystem): number =>
    system === 'metric' ? round2(sqft * FT2_TO_M2) : round2(sqft)

/** Convert stored yd³ to display unit */
export const volumeToDisplay = (cubicYards: number, system: UnitSystem): number =>
    system === 'metric' ? round2(cubicYards * YD3_TO_M3) : round2(cubicYards)

/** Convert stored feet to display unit */
export const lengthToDisplay = (feet: number, system: UnitSystem): number =>
    system === 'metric' ? round2(feet * FT_TO_M) : round2(feet)

/** Convert stored inches to display unit (cm if metric) */
export const thicknessToDisplay = (inches: number, system: UnitSystem): number =>
    system === 'metric' ? round2(inches * IN_TO_CM) : round2(inches)

// ─── Input conversions (user input → internal ft) ────────────────────────────

/** Convert user-entered value back to internal feet */
export const areaFromInput = (value: number, system: UnitSystem): number =>
    system === 'metric' ? round2(value / FT2_TO_M2) : round2(value)

export const lengthFromInput = (value: number, system: UnitSystem): number =>
    system === 'metric' ? round2(value / FT_TO_M) : round2(value)

export const thicknessFromInput = (value: number, system: UnitSystem): number =>
    system === 'metric' ? round2(value / IN_TO_CM) : round2(value)

// ─── Per-input unit converters ────────────────────────────────────────────────

/** Convert a value in any MeasureUnit to feet */
export const convertToFeet = (value: number, unit: MeasureUnit): number => {
    switch (unit) {
        case 'ft': return value
        case 'in': return value / 12
        case 'm':  return value / FT_TO_M
        case 'cm': return value / (FT_TO_M * 100)
    }
}

/** Convert a feet value back to any MeasureUnit */
export const convertFromFeet = (feet: number, unit: MeasureUnit): number => {
    switch (unit) {
        case 'ft': return feet
        case 'in': return feet * 12
        case 'm':  return feet * FT_TO_M
        case 'cm': return feet * (FT_TO_M * 100)
    }
}

// ─── Unit labels ──────────────────────────────────────────────────────────────

export const getUnitLabel = (
    type: 'area' | 'volume' | 'length' | 'thickness',
    system: UnitSystem
): string => {
    const labels: Record<typeof type, Record<UnitSystem, string>> = {
        area: { imperial: 'ft²', metric: 'm²' },
        volume: { imperial: 'yd³', metric: 'm³' },
        length: { imperial: 'ft', metric: 'm' },
        thickness: { imperial: 'in', metric: 'cm' }
    }
    return labels[type][system]
}
