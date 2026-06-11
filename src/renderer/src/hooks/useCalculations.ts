import { useMemo } from 'react'
import { useEstimateStore } from '../store/estimateStore'

/**
 * Returns computed totals for a single service area (by id)
 * and the overall grand total.
 *
 * H-13: only re-derives the area object when its reference actually changes
 * (it does inside `recalcArea`, which rebuilds the whole `ServiceArea`).
 * Other `serviceAreas` operations that don't touch the target area won't
 * invalidate the memo.
 */
export function useCalculations(areaId?: string) {
    const serviceAreas = useEstimateStore((s) => s.current.serviceAreas)
    const grandTotal = useEstimateStore((s) => s.current.grandTotal)

    const area = useMemo(
        () => (areaId ? serviceAreas.find((a) => a.id === areaId) : undefined),
        [serviceAreas, areaId]
    )

    const allSubtotals = useMemo(
        () => ({
            labor: serviceAreas.reduce((sum, a) => sum + a.concrete.laborTotal, 0),
            demolition: serviceAreas.reduce((sum, a) => sum + a.demolition.demolitionTotal, 0),
            materials: serviceAreas.reduce((sum, a) => sum + a.materials.materialsTotal, 0),
            rebar: serviceAreas.reduce((sum, a) => sum + a.rebar.rebarTotal, 0),
            gravel: serviceAreas.reduce((sum, a) => sum + a.gravel.gravelTotal, 0),
            helpers: serviceAreas.reduce((sum, a) => sum + a.helpers.helpersTotal, 0),
            concrete: serviceAreas.reduce((sum, a) => sum + a.concretePrice.concreteTotal, 0),
            totalSqFt: serviceAreas.reduce((sum, a) => sum + a.concrete.totalSqFt, 0),
            totalYards: serviceAreas.reduce((sum, a) => sum + a.concrete.totalYards, 0),
            grandTotal
        }),
        [serviceAreas, grandTotal]
    )

    return {
        area,
        serviceAreas,
        grandTotal,
        allSubtotals,
        // Shortcuts for the current area
        totalSqFt: area?.concrete.totalSqFt ?? 0,
        totalYards: area?.concrete.totalYards ?? 0,
        laborTotal: area?.concrete.laborTotal ?? 0,
        demolitionTotal: area?.demolition.demolitionTotal ?? 0,
        materialsTotal: area?.materials.materialsTotal ?? 0,
        rebarTotal: area?.rebar.rebarTotal ?? 0,
        gravelTotal: area?.gravel.gravelTotal ?? 0,
        helpersTotal: area?.helpers.helpersTotal ?? 0,
        concreteTotal: area?.concretePrice.concreteTotal ?? 0,
        areaSubtotal: area?.areaSubtotal ?? 0
    }
}
