/**
 * Integration tests for the full estimate calculation pipeline.
 *
 * These tests simulate the complete flow from entering measurements in a form
 * (service area sections) through calculations and unit/currency conversion
 * to the final payload that would be persisted to the database.
 *
 * They cover:
 *  - Full calculation chain for a single service area
 *  - Multiple service areas summing to a correct grand total
 *  - Currency switching (USD ↔ MXN)
 *  - Unit system switching (imperial ↔ metric)
 *  - Payload validation with real calculated data
 */

import { describe, it, expect } from 'vitest'
import {
    calcTotalSqFt,
    calcTotalYards,
    calcLaborConcrete,
    calcDemolition,
    calcLineTotal,
    calcMaterialsTotal,
    calcRebarTotal,
    calcGravelTotal,
    calcHelpersTotal,
    calcConcretePrice,
    calcGrandTotal
} from '../../src/renderer/src/utils/calculations'
import {
    areaToDisplay,
    volumeToDisplay,
    lengthToDisplay,
    thicknessToDisplay,
    areaFromInput,
    lengthFromInput,
    thicknessFromInput,
    getUnitLabel
} from '../../src/renderer/src/utils/units'
import { formatCurrency, convertCurrency } from '../../src/renderer/src/utils/currency'
import { validateEstimatePayload } from '../../src/main/ipc/validation'

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Compute all totals for a service area given raw inputs (imperial). */
function calcServiceArea(area: {
    concrete: { length: number; width: number; thickness: number; pricePerSqFt: number }
    demolition: { enabled: boolean; length: number; width: number; pricePerSqFt: number }
    materials: Array<{ qty: number; unitPrice: number }>
    rebar: { pieces: number; costPerPiece: number }
    gravel: { enabled: boolean; quantity: number; pricePerTrailer: number; trailers: number }
    helpers: { helpers: Array<{ pay: number; days: number }>; gas: number }
    concretePrice: { pricePerYard: number }
}) {
    const sqFt = calcTotalSqFt(area.concrete.length, area.concrete.width)
    const yards = calcTotalYards(sqFt, area.concrete.thickness)
    const labor = calcLaborConcrete(area.concrete.pricePerSqFt, sqFt)

    const demolitionTotal = area.demolition.enabled
        ? calcDemolition(area.demolition.length, area.demolition.width, area.demolition.pricePerSqFt)
        : 0

    const materialsTotal = calcMaterialsTotal(area.materials)
    const rebarTotal = calcRebarTotal(area.rebar.pieces, area.rebar.costPerPiece)
    const gravelTotal = area.gravel.enabled
        ? calcGravelTotal(area.gravel.quantity, area.gravel.pricePerTrailer, area.gravel.trailers)
        : 0
    const helpersTotal = calcHelpersTotal(area.helpers.helpers, area.helpers.gas)
    const concreteTotal = calcConcretePrice(yards, area.concretePrice.pricePerYard)

    const areaSubtotal = calcGrandTotal({
        laborConcrete: labor,
        demolition: demolitionTotal,
        materials: materialsTotal,
        rebar: rebarTotal,
        gravel: gravelTotal,
        helpers: helpersTotal,
        concretePrice: concreteTotal
    })

    return {
        sqFt,
        yards,
        labor,
        demolitionTotal,
        materialsTotal,
        rebarTotal,
        gravelTotal,
        helpersTotal,
        concreteTotal,
        areaSubtotal
    }
}

// ─── Single service area ──────────────────────────────────────────────────────

describe('Single service area — full calculation chain', () => {
    const area = {
        concrete: { length: 20, width: 10, thickness: 4, pricePerSqFt: 5 },
        demolition: { enabled: false, length: 0, width: 0, pricePerSqFt: 0 },
        materials: [
            { qty: 2, unitPrice: 25 },
            { qty: 1, unitPrice: 60 }
        ],
        rebar: { pieces: 10, costPerPiece: 8 },
        gravel: { enabled: false, quantity: 0, pricePerTrailer: 0, trailers: 1 },
        helpers: { helpers: [{ pay: 150, days: 2 }], gas: 40 },
        concretePrice: { pricePerYard: 140 }
    }

    it('computes square footage correctly', () => {
        const result = calcServiceArea(area)
        expect(result.sqFt).toBe(200) // 20 * 10
    })

    it('computes cubic yards correctly', () => {
        const result = calcServiceArea(area)
        // 200 * (4/12) / 27 ≈ 2.47
        expect(result.yards).toBe(2.47)
    })

    it('computes labor cost correctly', () => {
        const result = calcServiceArea(area)
        expect(result.labor).toBe(1000) // 5 * 200
    })

    it('computes materials total correctly', () => {
        const result = calcServiceArea(area)
        expect(result.materialsTotal).toBe(110) // 2*25 + 1*60
    })

    it('computes rebar total correctly', () => {
        const result = calcServiceArea(area)
        expect(result.rebarTotal).toBe(80) // 10 * 8
    })

    it('computes helpers total correctly', () => {
        const result = calcServiceArea(area)
        expect(result.helpersTotal).toBe(340) // 150*2 + 40
    })

    it('computes concrete price correctly', () => {
        const result = calcServiceArea(area)
        expect(result.concreteTotal).toBe(345.8) // 2.47 * 140
    })

    it('computes area subtotal correctly', () => {
        const result = calcServiceArea(area)
        // 1000 + 0 + 110 + 80 + 0 + 340 + 345.8
        expect(result.areaSubtotal).toBe(1875.8)
    })

    it('includes demolition when enabled', () => {
        const areaWithDemo = {
            ...area,
            demolition: { enabled: true, length: 20, width: 10, pricePerSqFt: 2 }
        }
        const result = calcServiceArea(areaWithDemo)
        expect(result.demolitionTotal).toBe(400) // 20 * 10 * 2
        expect(result.areaSubtotal).toBe(2275.8) // 1875.8 + 400
    })

    it('includes gravel when enabled', () => {
        const areaWithGravel = {
            ...area,
            gravel: { enabled: true, quantity: 3, pricePerTrailer: 200, trailers: 2 }
        }
        const result = calcServiceArea(areaWithGravel)
        expect(result.gravelTotal).toBe(1200) // 3 * 200 * 2
        expect(result.areaSubtotal).toBe(3075.8) // 1875.8 + 1200
    })
})

// ─── Multiple service areas ───────────────────────────────────────────────────

describe('Multiple service areas — grand total aggregation', () => {
    const area1 = {
        concrete: { length: 10, width: 10, thickness: 4, pricePerSqFt: 5 },
        demolition: { enabled: false, length: 0, width: 0, pricePerSqFt: 0 },
        materials: [],
        rebar: { pieces: 0, costPerPiece: 0 },
        gravel: { enabled: false, quantity: 0, pricePerTrailer: 0, trailers: 1 },
        helpers: { helpers: [], gas: 0 },
        concretePrice: { pricePerYard: 150 }
    }

    const area2 = {
        concrete: { length: 15, width: 8, thickness: 6, pricePerSqFt: 6 },
        demolition: { enabled: true, length: 15, width: 8, pricePerSqFt: 1.5 },
        materials: [{ qty: 3, unitPrice: 10 }],
        rebar: { pieces: 5, costPerPiece: 9 },
        gravel: { enabled: true, quantity: 2, pricePerTrailer: 250, trailers: 1 },
        helpers: { helpers: [{ pay: 100, days: 3 }], gas: 60 },
        concretePrice: { pricePerYard: 145 }
    }

    it('calculates area 1 subtotal correctly', () => {
        const r = calcServiceArea(area1)
        // sqFt=100, yards≈1.23, labor=500, concreteTotal≈184.5
        expect(r.sqFt).toBe(100)
        expect(r.yards).toBe(1.23)
        expect(r.labor).toBe(500)
        expect(r.concreteTotal).toBe(184.5)
        expect(r.areaSubtotal).toBe(684.5)
    })

    it('calculates area 2 subtotal correctly', () => {
        const r = calcServiceArea(area2)
        // sqFt=120, yards≈2.22, labor=720, demo=180, materials=30, rebar=45, gravel=500, helpers=360, concrete≈321.9
        expect(r.sqFt).toBe(120)
        expect(r.yards).toBe(2.22)
        expect(r.labor).toBe(720)
        expect(r.demolitionTotal).toBe(180)
        expect(r.materialsTotal).toBe(30)
        expect(r.rebarTotal).toBe(45)
        expect(r.gravelTotal).toBe(500)
        expect(r.helpersTotal).toBe(360)
        expect(r.concreteTotal).toBe(321.9)
        expect(r.areaSubtotal).toBe(2156.9)
    })

    it('sums two area subtotals into grand total', () => {
        const r1 = calcServiceArea(area1)
        const r2 = calcServiceArea(area2)
        const grandTotal = calcGrandTotal({
            laborConcrete: r1.labor + r2.labor,
            demolition: r1.demolitionTotal + r2.demolitionTotal,
            materials: r1.materialsTotal + r2.materialsTotal,
            rebar: r1.rebarTotal + r2.rebarTotal,
            gravel: r1.gravelTotal + r2.gravelTotal,
            helpers: r1.helpersTotal + r2.helpersTotal,
            concretePrice: r1.concreteTotal + r2.concreteTotal
        })
        expect(grandTotal).toBe(r1.areaSubtotal + r2.areaSubtotal)
    })

    it('area with zero inputs contributes zero to grand total', () => {
        const emptyArea = {
            concrete: { length: 0, width: 0, thickness: 4, pricePerSqFt: 5 },
            demolition: { enabled: false, length: 0, width: 0, pricePerSqFt: 0 },
            materials: [],
            rebar: { pieces: 0, costPerPiece: 0 },
            gravel: { enabled: false, quantity: 0, pricePerTrailer: 0, trailers: 1 },
            helpers: { helpers: [], gas: 0 },
            concretePrice: { pricePerYard: 150 }
        }
        const r = calcServiceArea(emptyArea)
        expect(r.areaSubtotal).toBe(0)
    })
})

// ─── Currency switching ───────────────────────────────────────────────────────

describe('Currency switching — USD ↔ MXN', () => {
    const grandTotalUSD = 2500

    it('displays grand total in USD unchanged', () => {
        const formatted = formatCurrency(grandTotalUSD, 'USD')
        expect(formatted).toContain('2,500.00')
    })

    it('displays grand total converted to MXN with exchange rate', () => {
        const rate = 18
        const formatted = formatCurrency(grandTotalUSD, 'MXN', rate)
        // 2500 * 18 = 45,000
        expect(formatted).toContain('45,000.00')
    })

    it('round-trips USD → MXN → USD correctly', () => {
        const rate = 17.5
        const mxn = convertCurrency(grandTotalUSD, 'USD', 'MXN', rate)
        const backToUSD = convertCurrency(mxn, 'MXN', 'USD', rate)
        expect(backToUSD).toBe(grandTotalUSD)
    })

    it('switching currency does not affect underlying USD grand total', () => {
        // Grand total is always stored in USD; currency is only a display setting
        const r = calcServiceArea({
            concrete: { length: 20, width: 10, thickness: 4, pricePerSqFt: 5 },
            demolition: { enabled: false, length: 0, width: 0, pricePerSqFt: 0 },
            materials: [],
            rebar: { pieces: 0, costPerPiece: 0 },
            gravel: { enabled: false, quantity: 0, pricePerTrailer: 0, trailers: 1 },
            helpers: { helpers: [], gas: 0 },
            concretePrice: { pricePerYard: 140 }
        })
        const usdDisplay = formatCurrency(r.areaSubtotal, 'USD')
        const mxnDisplay = formatCurrency(r.areaSubtotal, 'MXN', 17.5)
        // USD value unchanged
        expect(usdDisplay).toContain('1,345.8')
        // MXN is larger
        expect(mxnDisplay).toContain('23,551.50')
    })

    it('handles zero grand total in both currencies', () => {
        expect(formatCurrency(0, 'USD')).toContain('0.00')
        expect(formatCurrency(0, 'MXN', 17.5)).toContain('0.00')
    })

    it('handles large totals (multi-area project)', () => {
        const largeTotalUSD = 50000
        const rate = 17.5
        const mxn = convertCurrency(largeTotalUSD, 'USD', 'MXN', rate)
        expect(mxn).toBe(875000)
        const formatted = formatCurrency(largeTotalUSD, 'MXN', rate)
        expect(formatted).toContain('875,000.00')
    })
})

// ─── Unit system switching ────────────────────────────────────────────────────

describe('Unit system switching — imperial ↔ metric', () => {
    it('area display: ft² in imperial, m² in metric', () => {
        const sqFt = 200
        expect(areaToDisplay(sqFt, 'imperial')).toBe(200)
        expect(areaToDisplay(sqFt, 'metric')).toBe(18.58) // 200 * 0.0929
    })

    it('volume display: yd³ in imperial, m³ in metric', () => {
        const yards = 2.47
        expect(volumeToDisplay(yards, 'imperial')).toBe(2.47)
        expect(volumeToDisplay(yards, 'metric')).toBe(1.89) // 2.47 * 0.7646
    })

    it('length display: ft in imperial, m in metric', () => {
        const feet = 20
        expect(lengthToDisplay(feet, 'imperial')).toBe(20)
        expect(lengthToDisplay(feet, 'metric')).toBe(6.10) // 20 * 0.3048
    })

    it('thickness display: in in imperial, cm in metric', () => {
        const inches = 4
        expect(thicknessToDisplay(inches, 'imperial')).toBe(4)
        expect(thicknessToDisplay(inches, 'metric')).toBe(10.16) // 4 * 2.54
    })

    it('round-trip: imperial → display(metric) → input(metric) → imperial', () => {
        const originalFt = 10
        const displayedMeters = lengthToDisplay(originalFt, 'metric') // 3.05
        const backToFt = lengthFromInput(displayedMeters, 'metric')   // 3.05 / 0.3048
        expect(backToFt).toBe(10.01) // ≈10 (minor rounding)
    })

    it('round-trip: area imperial → metric → back to imperial', () => {
        const sqFt = 100
        const m2 = areaToDisplay(sqFt, 'metric')        // 9.29
        const backToSqFt = areaFromInput(m2, 'metric')  // 9.29 / 0.0929
        expect(backToSqFt).toBe(100)
    })

    it('round-trip: thickness imperial → metric → back to imperial', () => {
        const inches = 4
        const cm = thicknessToDisplay(inches, 'metric')          // 10.16
        const backToInches = thicknessFromInput(cm, 'metric')    // 10.16 / 2.54
        expect(backToInches).toBe(4)
    })

    it('unit labels change with unit system', () => {
        expect(getUnitLabel('area', 'imperial')).toBe('ft²')
        expect(getUnitLabel('area', 'metric')).toBe('m²')
        expect(getUnitLabel('length', 'imperial')).toBe('ft')
        expect(getUnitLabel('length', 'metric')).toBe('m')
        expect(getUnitLabel('thickness', 'imperial')).toBe('in')
        expect(getUnitLabel('thickness', 'metric')).toBe('cm')
    })

    it('calculations are always done in imperial internally', () => {
        // User enters metric dimensions; app converts to imperial before calculating
        const lengthMeters = 6.096   // = 20 ft
        const widthMeters = 3.048    // = 10 ft
        const lengthFt = lengthFromInput(lengthMeters, 'metric')
        const widthFt = lengthFromInput(widthMeters, 'metric')
        const sqFt = calcTotalSqFt(lengthFt, widthFt)
        expect(sqFt).toBe(200)
    })
})

// ─── Estimate payload validation with real data ───────────────────────────────

describe('Estimate payload validation — form-to-database flow', () => {
    it('validates a fully-calculated estimate and maps it to DB row', () => {
        const r = calcServiceArea({
            concrete: { length: 20, width: 10, thickness: 4, pricePerSqFt: 5 },
            demolition: { enabled: false, length: 0, width: 0, pricePerSqFt: 0 },
            materials: [{ qty: 2, unitPrice: 25 }],
            rebar: { pieces: 0, costPerPiece: 0 },
            gravel: { enabled: false, quantity: 0, pricePerTrailer: 0, trailers: 1 },
            helpers: { helpers: [], gas: 0 },
            concretePrice: { pricePerYard: 140 }
        })

        const payload = validateEstimatePayload({
            clientName: 'Jane Smith',
            clientAddress: '456 Oak Ave',
            projectType: 'driveway',
            status: 'draft',
            currency: 'USD',
            unitSystem: 'imperial',
            totalAmount: r.areaSubtotal,
            data: { serviceAreas: [{ sqFt: r.sqFt, yards: r.yards }] },
            notes: 'Rush job'
        })

        expect(payload.client_name).toBe('Jane Smith')
        expect(payload.project_type).toBe('driveway')
        expect(payload.status).toBe('draft')
        expect(payload.currency).toBe('USD')
        expect(payload.unit_system).toBe('imperial')
        expect(payload.total_amount).toBe(r.areaSubtotal)
        expect(JSON.parse(payload.data_json)).toEqual({
            serviceAreas: [{ sqFt: r.sqFt, yards: r.yards }]
        })
    })

    it('validates a metric estimate correctly', () => {
        const payload = validateEstimatePayload({
            clientName: 'Carlos Reyes',
            clientAddress: 'Av. Principal 123',
            projectType: 'patio',
            status: 'pending',
            currency: 'MXN',
            unitSystem: 'metric',
            totalAmount: 3500,
            data: { serviceAreas: [] },
            notes: ''
        })

        expect(payload.currency).toBe('MXN')
        expect(payload.unit_system).toBe('metric')
        expect(payload.total_amount).toBe(3500)
    })

    it('rejects invalid project type and falls back to default', () => {
        const payload = validateEstimatePayload({
            projectType: 'garage',
            totalAmount: 1000
        })
        expect(payload.project_type).toBe('regular')
    })

    it('rejects invalid currency and falls back to USD', () => {
        const payload = validateEstimatePayload({
            currency: 'EUR',
            totalAmount: 1000
        })
        expect(payload.currency).toBe('USD')
    })

    it('rejects invalid unit system and falls back to imperial', () => {
        const payload = validateEstimatePayload({
            unitSystem: 'pounds',
            totalAmount: 500
        })
        expect(payload.unit_system).toBe('imperial')
    })

    it('clamps negative totalAmount to 0', () => {
        const payload = validateEstimatePayload({ totalAmount: -999 })
        expect(payload.total_amount).toBe(0)
    })

    it('sanitizes XSS in client name before storing', () => {
        const payload = validateEstimatePayload({
            clientName: '<script>alert("xss")</script>John',
            totalAmount: 100
        })
        expect(payload.client_name).toBe('alert("xss")John')
    })

    it('serializes multi-area data correctly', () => {
        const serviceAreas = [
            { id: 'area-1', label: 'Driveway', areaSubtotal: 684.5 },
            { id: 'area-2', label: 'Sidewalk', areaSubtotal: 2156.9 }
        ]
        const payload = validateEstimatePayload({
            clientName: 'Test Client',
            totalAmount: 2841.4,
            data: { serviceAreas }
        })
        const parsed = JSON.parse(payload.data_json)
        expect(parsed.serviceAreas).toHaveLength(2)
        expect(parsed.serviceAreas[0].label).toBe('Driveway')
        expect(parsed.serviceAreas[1].areaSubtotal).toBe(2156.9)
    })
})
