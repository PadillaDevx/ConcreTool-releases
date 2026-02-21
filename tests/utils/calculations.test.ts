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

describe('calcTotalSqFt', () => {
    it('returns area in square feet', () => {
        expect(calcTotalSqFt(10, 20)).toBe(200)
    })

    it('returns 0 when either dimension is 0', () => {
        expect(calcTotalSqFt(0, 20)).toBe(0)
        expect(calcTotalSqFt(10, 0)).toBe(0)
    })

    it('handles decimal values', () => {
        expect(calcTotalSqFt(10.5, 20.3)).toBe(213.15)
    })
})

describe('calcTotalYards', () => {
    it('calculates cubic yards correctly', () => {
        // 200 sqft * 4 inches / 12 / 27 = 2.47 yd³
        expect(calcTotalYards(200, 4)).toBe(2.47)
    })

    it('returns 0 when thickness is 0', () => {
        expect(calcTotalYards(200, 0)).toBe(0)
    })

    it('returns 0 when thickness is negative', () => {
        expect(calcTotalYards(200, -1)).toBe(0)
    })

    it('handles standard slab thickness', () => {
        // 1000 sqft * 6 inches / 12 / 27 = 18.52 yd³
        expect(calcTotalYards(1000, 6)).toBe(18.52)
    })
})

describe('calcLaborConcrete', () => {
    it('calculates labor cost', () => {
        expect(calcLaborConcrete(5, 200)).toBe(1000)
    })

    it('returns 0 when price is 0', () => {
        expect(calcLaborConcrete(0, 200)).toBe(0)
    })

    it('handles decimal prices', () => {
        expect(calcLaborConcrete(3.75, 100)).toBe(375)
    })
})

describe('calcDemolition', () => {
    it('calculates demolition cost', () => {
        expect(calcDemolition(10, 20, 2)).toBe(400)
    })

    it('returns 0 with zero price', () => {
        expect(calcDemolition(10, 20, 0)).toBe(0)
    })
})

describe('calcLineTotal', () => {
    it('calculates item line total', () => {
        expect(calcLineTotal(5, 10)).toBe(50)
    })

    it('handles fractional quantities', () => {
        expect(calcLineTotal(2.5, 10)).toBe(25)
    })
})

describe('calcMaterialsTotal', () => {
    it('sums all material items', () => {
        const items = [
            { qty: 2, unitPrice: 10 },
            { qty: 3, unitPrice: 15 },
            { qty: 1, unitPrice: 50 }
        ]
        expect(calcMaterialsTotal(items)).toBe(115)
    })

    it('returns 0 for empty array', () => {
        expect(calcMaterialsTotal([])).toBe(0)
    })
})

describe('calcRebarTotal', () => {
    it('calculates rebar cost', () => {
        expect(calcRebarTotal(20, 8.5)).toBe(170)
    })

    it('returns 0 with no pieces', () => {
        expect(calcRebarTotal(0, 8.5)).toBe(0)
    })
})

describe('calcGravelTotal', () => {
    it('calculates gravel cost with default trailers', () => {
        expect(calcGravelTotal(5, 200)).toBe(1000)
    })

    it('multiplies by trailers count', () => {
        expect(calcGravelTotal(5, 200, 2)).toBe(2000)
    })

    it('uses 1 trailer by default', () => {
        expect(calcGravelTotal(3, 100)).toBe(300)
        expect(calcGravelTotal(3, 100, 1)).toBe(300)
    })

    it('returns 0 with zero quantity', () => {
        expect(calcGravelTotal(0, 200, 3)).toBe(0)
    })
})

describe('calcHelpersTotal', () => {
    it('calculates helpers pay plus gas', () => {
        const helpers = [
            { pay: 150, days: 2 },
            { pay: 120, days: 3 }
        ]
        expect(calcHelpersTotal(helpers, 50)).toBe(710)
    })

    it('returns just gas when no helpers', () => {
        expect(calcHelpersTotal([], 100)).toBe(100)
    })

    it('returns 0 with no helpers and no gas', () => {
        expect(calcHelpersTotal([], 0)).toBe(0)
    })
})

describe('calcConcretePrice', () => {
    it('calculates concrete material cost', () => {
        expect(calcConcretePrice(5, 150)).toBe(750)
    })

    it('returns 0 with no yards', () => {
        expect(calcConcretePrice(0, 150)).toBe(0)
    })
})

describe('calcGrandTotal', () => {
    it('sums all sections', () => {
        const total = calcGrandTotal({
            laborConcrete: 1000,
            demolition: 400,
            materials: 115,
            rebar: 170,
            gravel: 600,
            helpers: 710,
            concretePrice: 750
        })
        expect(total).toBe(3745)
    })

    it('returns 0 when all parts are 0', () => {
        const total = calcGrandTotal({
            laborConcrete: 0,
            demolition: 0,
            materials: 0,
            rebar: 0,
            gravel: 0,
            helpers: 0,
            concretePrice: 0
        })
        expect(total).toBe(0)
    })

    it('handles single section with value', () => {
        const total = calcGrandTotal({
            laborConcrete: 500,
            demolition: 0,
            materials: 0,
            rebar: 0,
            gravel: 0,
            helpers: 0,
            concretePrice: 0
        })
        expect(total).toBe(500)
    })
})
