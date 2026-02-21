import { describe, it, expect } from 'vitest'
import {
    areaToDisplay,
    volumeToDisplay,
    lengthToDisplay,
    thicknessToDisplay,
    areaFromInput,
    lengthFromInput,
    thicknessFromInput,
    getUnitLabel,
    FT2_TO_M2,
    YD3_TO_M3,
    FT_TO_M,
    IN_TO_CM
} from '../../src/renderer/src/utils/units'

describe('constants', () => {
    it('has correct conversion constants', () => {
        expect(FT2_TO_M2).toBe(0.0929)
        expect(YD3_TO_M3).toBe(0.7646)
        expect(FT_TO_M).toBe(0.3048)
        expect(IN_TO_CM).toBe(2.54)
    })
})

describe('areaToDisplay', () => {
    it('returns sqft unchanged for imperial', () => {
        expect(areaToDisplay(100, 'imperial')).toBe(100)
    })

    it('converts sqft to m² for metric', () => {
        expect(areaToDisplay(100, 'metric')).toBe(9.29)
    })
})

describe('volumeToDisplay', () => {
    it('returns cubic yards unchanged for imperial', () => {
        expect(volumeToDisplay(10, 'imperial')).toBe(10)
    })

    it('converts yd³ to m³ for metric', () => {
        expect(volumeToDisplay(10, 'metric')).toBe(7.65)
    })
})

describe('lengthToDisplay', () => {
    it('returns feet unchanged for imperial', () => {
        expect(lengthToDisplay(20, 'imperial')).toBe(20)
    })

    it('converts feet to meters for metric', () => {
        expect(lengthToDisplay(10, 'metric')).toBe(3.05)
    })
})

describe('thicknessToDisplay', () => {
    it('returns inches unchanged for imperial', () => {
        expect(thicknessToDisplay(4, 'imperial')).toBe(4)
    })

    it('converts inches to cm for metric', () => {
        expect(thicknessToDisplay(4, 'metric')).toBe(10.16)
    })
})

describe('areaFromInput', () => {
    it('returns value unchanged for imperial', () => {
        expect(areaFromInput(100, 'imperial')).toBe(100)
    })

    it('converts m² back to sqft for metric', () => {
        const m2 = 9.29
        const sqft = areaFromInput(m2, 'metric')
        expect(sqft).toBe(100) // 9.29 / 0.0929 ≈ 100
    })
})

describe('lengthFromInput', () => {
    it('returns value unchanged for imperial', () => {
        expect(lengthFromInput(20, 'imperial')).toBe(20)
    })

    it('converts meters back to feet for metric', () => {
        const meters = 3.05
        const feet = lengthFromInput(meters, 'metric')
        expect(feet).toBe(10.01) // 3.05 / 0.3048 ≈ 10.01
    })
})

describe('thicknessFromInput', () => {
    it('returns value unchanged for imperial', () => {
        expect(thicknessFromInput(4, 'imperial')).toBe(4)
    })

    it('converts cm back to inches for metric', () => {
        const cm = 10.16
        const inches = thicknessFromInput(cm, 'metric')
        expect(inches).toBe(4)
    })
})

describe('getUnitLabel', () => {
    it('returns correct imperial labels', () => {
        expect(getUnitLabel('area', 'imperial')).toBe('ft²')
        expect(getUnitLabel('volume', 'imperial')).toBe('yd³')
        expect(getUnitLabel('length', 'imperial')).toBe('ft')
        expect(getUnitLabel('thickness', 'imperial')).toBe('in')
    })

    it('returns correct metric labels', () => {
        expect(getUnitLabel('area', 'metric')).toBe('m²')
        expect(getUnitLabel('volume', 'metric')).toBe('m³')
        expect(getUnitLabel('length', 'metric')).toBe('m')
        expect(getUnitLabel('thickness', 'metric')).toBe('cm')
    })
})
