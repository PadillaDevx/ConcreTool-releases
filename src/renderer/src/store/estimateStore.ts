import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type {
    Estimate,
    ServiceArea,
    ConcreteSection,
    ConcreteSubSection,
    DemolitionSection,
    DemolitionSubSection,
    MaterialsSection,
    RebarSection,
    GravelSection,
    HelpersSection,
    ConcretePriceSection,
    MaterialItem,
    RectangularInputs,
    AnyShapeInputs
} from '../types/estimate'
import {
    defaultEstimate,
    defaultServiceArea,
    defaultConcreteSubSection,
    defaultInputsForShape
} from '../types/estimate'
import { useSettingsStore } from './settingsStore'
import {
    calcTotalSqFt,
    calcLaborConcrete,
    calcMaterialsTotal,
    calcLineTotal,
    calcRebarTotal,
    calcGravelTotal,
    calcHelpersTotal,
    calcConcretePrice,
    calcGrandTotal,
    calcVolumeByShape,
    ft3ToYd3,
    applyWaste,
    getEffectiveYards
} from '../utils/calculations'
import { convertToFeet } from '../utils/units'

// ─── State shape ──────────────────────────────────────────────────────────────
interface EstimateState {
    current: Estimate
    isDirty: boolean
    isSaving: boolean
}

// ─── Actions ──────────────────────────────────────────────────────────────────
interface EstimateActions {
    // Whole estimate
    setEstimate: (estimate: Estimate) => void
    resetEstimate: () => void
    setMeta: (meta: Partial<Estimate['meta']>) => void
    setStatus: (status: Estimate['status']) => void
    setTaxPercent: (percent: number) => void
    setEstimateUnitSystem: (system: Estimate['unitSystem']) => void

    // Service areas
    addServiceArea: (label?: string) => void
    removeServiceArea: (areaId: string) => void
    renameServiceArea: (areaId: string, label: string) => void

    // Sections (by area id)
    setConcrete: (areaId: string, data: Partial<ConcreteSection>) => void
    addConcreteSubSection: (areaId: string) => void
    updateConcreteSubSection: (areaId: string, subId: string, data: Partial<ConcreteSubSection>) => void
    removeConcreteSubSection: (areaId: string, subId: string) => void
    setDemolition: (areaId: string, data: Partial<DemolitionSection>) => void
    addDemolitionSubSection: (areaId: string) => void
    updateDemolitionSubSection: (areaId: string, subId: string, data: Partial<DemolitionSubSection>) => void
    removeDemolitionSubSection: (areaId: string, subId: string) => void
    setMaterials: (areaId: string, data: Partial<MaterialsSection>) => void
    addMaterialItem: (areaId: string, item: Omit<MaterialItem, 'lineTotal'>) => void
    updateMaterialItem: (areaId: string, itemId: string, data: Partial<MaterialItem>) => void
    removeMaterialItem: (areaId: string, itemId: string) => void
    setRebar: (areaId: string, data: Partial<RebarSection>) => void
    setGravel: (areaId: string, data: Partial<GravelSection>) => void
    setHelpers: (areaId: string, data: Partial<HelpersSection>) => void
    setConcretePrice: (areaId: string, data: Partial<ConcretePriceSection>) => void

    // Computed
    recalculate: () => void
    setSaving: (v: boolean) => void
}

// ─── Recalculation helper ─────────────────────────────────────────────────────
function recalcArea(area: ServiceArea): ServiceArea {
    // Concrete — migrate legacy records that have no subSections yet
    if (!area.concrete.subSections?.length) {
        area.concrete.subSections = [{
            id: 'legacy-0',
            label: 'Section 1',
            shapeType: 'rectangular',
            inputs: {
                length: { value: area.concrete.length ?? 0, unit: 'ft' },
                width: { value: area.concrete.width ?? 0, unit: 'ft' },
                thickness: { value: area.concrete.thickness ?? 4, unit: 'in' },
            },
            quantity: 1,
            volumeFt3: 0,
            yards: 0
        }]
    }

    // Calculate per sub-section then sum
    let totalVolumeFt3 = 0
    let totalSqFt = 0
    for (const sub of area.concrete.subSections) {
        // Migrate legacy records that predate the shape system
        if (!sub.shapeType) {
            sub.shapeType = 'rectangular'
            sub.inputs = {
                length: { value: sub.length ?? 0, unit: 'ft' },
                width: { value: sub.width ?? 0, unit: 'ft' },
                thickness: { value: sub.thickness ?? 4, unit: 'in' },
            }
            sub.quantity = 1
        }
        // Migrate legacy curb field names
        if (sub.shapeType === 'curb') {
            const inp = sub.inputs as unknown as Record<string, unknown>
            if ('curbWidth' in inp) { inp.curbDepth = inp.curbWidth; delete inp.curbWidth }
            if ('gutterDepth' in inp) { inp.flagThickness = inp.gutterDepth; delete inp.gutterDepth }
        }
        // Migrate legacy stairs field names
        if (sub.shapeType === 'stairs') {
            const inp = sub.inputs as unknown as Record<string, unknown>
            if ('steps' in inp && typeof inp.steps === 'number') {
                // H-25: avoid `delete` on a record to preserve TS inference;
                // rebuild the inputs object without the legacy keys.
                const { steps: _steps, ...rest } = inp
                sub.inputs = {
                    ...rest,
                    numberOfSteps: inp.steps
                } as AnyShapeInputs
            }
            if (!('platformDepth' in (sub.inputs as unknown as Record<string, unknown>))) {
                sub.inputs = {
                    ...(sub.inputs as unknown as Record<string, unknown>),
                    platformDepth: { value: 0, unit: 'in' }
                } as AnyShapeInputs
            }
        }
        sub.volumeFt3 = calcVolumeByShape(sub)
        sub.yards = ft3ToYd3(sub.volumeFt3)
        totalVolumeFt3 += sub.volumeFt3
        // Accumulate sqFt only for rectangular subs (for labor)
        if (sub.shapeType === 'rectangular') {
            const inp = sub.inputs as RectangularInputs
            totalSqFt += calcTotalSqFt(
                convertToFeet(inp.length.value, inp.length.unit),
                convertToFeet(inp.width.value, inp.width.unit)
            )
        }
    }
    const baseYards = ft3ToYd3(totalVolumeFt3)

    // H-10: yards resolution lives in one helper (getEffectiveYards) so the
    // UI and the store always agree on what number drives the totals.
    const effectiveYards = getEffectiveYards({
        useManualYards: area.concrete.useManualYards,
        manualYards: area.concrete.manualYards,
        totalYards: baseYards,
        wastePercent: area.concrete.wastePercent
    })

    const labor = calcLaborConcrete(area.concrete.pricePerSqFt, totalSqFt)
    area.concrete.totalVolumeFt3 = Math.round(totalVolumeFt3 * 100) / 100
    area.concrete.totalSqFt = Math.round(totalSqFt * 100) / 100
    area.concrete.totalYards = Math.round(effectiveYards * 100) / 100
    area.concrete.laborTotal = labor

    // Demolition — migrate legacy records that have no subSections yet
    if (!area.demolition.subSections?.length) {
        area.demolition.subSections = [{
            id: 'legacy-demo-0',
            label: 'Section 1',
            length: area.demolition.length ?? 0,
            width: area.demolition.width ?? 0,
            sqFt: 0
        }]
    }

    if (area.demolition.enabled) {
        let demoTotalSqFt = 0
        for (const sub of area.demolition.subSections) {
            sub.sqFt = calcTotalSqFt(sub.length, sub.width)
            demoTotalSqFt += sub.sqFt
        }
        demoTotalSqFt = Math.round(demoTotalSqFt * 100) / 100
        area.demolition.totalSqFt = demoTotalSqFt
        area.demolition.demolitionTotal = calcLineTotal(demoTotalSqFt, area.demolition.pricePerSqFt)
    } else {
        area.demolition.totalSqFt = 0
        area.demolition.demolitionTotal = 0
    }

    // Materials
    area.materials.items = area.materials.items.map((item) => ({
        ...item,
        lineTotal: calcLineTotal(item.qty, item.unitPrice)
    }))
    area.materials.materialsTotal = calcMaterialsTotal(area.materials.items)

    // Rebar
    area.rebar.rebarTotal = calcRebarTotal(area.rebar.pieces, area.rebar.costPerPiece)

    // Gravel
    area.gravel.gravelTotal = area.gravel.enabled
        ? calcGravelTotal(area.gravel.quantity, area.gravel.pricePerTrailer, area.gravel.trailers)
        : 0

    // Helpers
    area.helpers.helpersTotal = calcHelpersTotal(area.helpers.helpers, area.helpers.gas)

    // Concrete price
    area.concretePrice.totalYards = area.concrete.totalYards
    area.concretePrice.concreteTotal = calcConcretePrice(area.concrete.totalYards, area.concretePrice.pricePerYard)

    // Area subtotal
    area.areaSubtotal = calcGrandTotal({
        laborConcrete: labor,
        demolition: area.demolition.demolitionTotal,
        materials: area.materials.materialsTotal,
        rebar: area.rebar.rebarTotal,
        gravel: area.gravel.gravelTotal,
        helpers: area.helpers.helpersTotal,
        concretePrice: area.concretePrice.concreteTotal
    })

    return area
}

/**
 * Recalculate grandTotal from all service area subtotals + tax.
 * Call inside any `set()` callback after `recalcArea()`.
 */
function updateGrandTotal(s: EstimateState): void {
    const subtotal = s.current.serviceAreas.reduce(
        (sum: number, a: { areaSubtotal: number }) => sum + a.areaSubtotal, 0
    )
    const tax = Number(s.current.taxPercent) || 0
    const taxAmount = subtotal * (tax / 100)
    s.current.grandTotal = Math.round((subtotal + taxAmount) * 100) / 100
}

/**
 * Common pattern: find an area by id, run an updater, recalculate, mark dirty.
 * Eliminates the repeated find → update → recalc → grandTotal → isDirty boilerplate.
 */
function withAreaUpdate(
    s: EstimateState,
    areaId: string,
    updater: (area: ServiceArea) => void
): void {
    const area = s.current.serviceAreas.find((a: { id: string }) => a.id === areaId)
    if (!area) return
    updater(area)
    recalcArea(area)
    updateGrandTotal(s)
    s.isDirty = true
}

// ─── Store ────────────────────────────────────────────────────────────────────
export const useEstimateStore = create<EstimateState & EstimateActions>()(
    immer((set, get) => ({
        current: defaultEstimate(),
        isDirty: false,
        isSaving: false,

        setEstimate: (estimate) =>
            set((s) => {
                s.current = estimate
                // Run migration + recalc on every area so legacy estimates
                // (saved before subSections existed) get their subSections built
                // from the old length/width/thickness fields.
                s.current.serviceAreas = s.current.serviceAreas.map(recalcArea)
                updateGrandTotal(s)
                s.isDirty = false
            }),

        resetEstimate: () =>
            set((s) => {
                s.current = defaultEstimate()
                s.isDirty = false
            }),

        setMeta: (meta) =>
            set((s) => {
                Object.assign(s.current.meta, meta)
                s.isDirty = true
            }),

        setStatus: (status) =>
            set((s) => {
                s.current.status = status
                s.isDirty = true
            }),

        setTaxPercent: (percent) =>
            set((s) => {
                s.current.taxPercent = percent
                updateGrandTotal(s)
                s.isDirty = true
            }),

        setEstimateUnitSystem: (system) =>
            set((s) => {
                s.current.unitSystem = system
                s.isDirty = true
            }),

        addServiceArea: (label) =>
            set((s) => {
                const n = s.current.serviceAreas.length + 1
                const area = defaultServiceArea(label ?? `Area ${n}`)

                // Auto-apply prices from settings for current project type
                const { settings } = useSettingsStore.getState()
                const priceItem = settings.priceList.find(
                    (p) => p.projectType === s.current.meta.projectType
                )
                if (priceItem) {
                    if (priceItem.laborRate > 0) area.concrete.pricePerSqFt = priceItem.laborRate
                    if (priceItem.demolitionRate > 0) area.demolition.pricePerSqFt = priceItem.demolitionRate
                    if (priceItem.concretePricePerYard > 0) area.concretePrice.pricePerYard = priceItem.concretePricePerYard
                }
                if (settings.globalDefaults.rebarCostPerPiece > 0) {
                    area.rebar.costPerPiece = settings.globalDefaults.rebarCostPerPiece
                }
                if (settings.globalDefaults.gravelPricePerTrailer > 0) {
                    area.gravel.pricePerTrailer = settings.globalDefaults.gravelPricePerTrailer
                }

                s.current.serviceAreas.push(area)
                s.isDirty = true
            }),

        removeServiceArea: (areaId) =>
            set((s) => {
                if (s.current.serviceAreas.length <= 1) return
                s.current.serviceAreas = s.current.serviceAreas.filter((a: { id: string }) => a.id !== areaId)
                updateGrandTotal(s)
                s.isDirty = true
            }),

        renameServiceArea: (areaId, label) =>
            set((s) => {
                const area = s.current.serviceAreas.find((a: { id: string }) => a.id === areaId)
                if (area) {
                    area.label = label
                    s.isDirty = true
                }
            }),

        setConcrete: (areaId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => Object.assign(a.concrete, data))),

        addConcreteSubSection: (areaId) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                const n = a.concrete.subSections.length + 1
                a.concrete.subSections.push(defaultConcreteSubSection(n))
            })),

        updateConcreteSubSection: (areaId, subId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                const sub = a.concrete.subSections.find((ss: { id: string }) => ss.id === subId)
                if (!sub) return
                if (data.shapeType && data.shapeType !== sub.shapeType) {
                    sub.shapeType = data.shapeType
                    sub.inputs = defaultInputsForShape(data.shapeType)
                } else {
                    Object.assign(sub, data)
                }
            })),

        removeConcreteSubSection: (areaId, subId) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                if (a.concrete.subSections.length <= 1) return
                a.concrete.subSections = a.concrete.subSections.filter(
                    (ss: { id: string }) => ss.id !== subId
                )
            })),

        setDemolition: (areaId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => Object.assign(a.demolition, data))),

        addDemolitionSubSection: (areaId) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                const n = a.demolition.subSections.length + 1
                a.demolition.subSections.push({
                    id: crypto.randomUUID(),
                    label: `Section ${n}`,
                    length: 0,
                    width: 0,
                    sqFt: 0
                })
            })),

        updateDemolitionSubSection: (areaId, subId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                const sub = a.demolition.subSections.find((ss: { id: string }) => ss.id === subId)
                if (sub) Object.assign(sub, data)
            })),

        removeDemolitionSubSection: (areaId, subId) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                if (a.demolition.subSections.length <= 1) return
                a.demolition.subSections = a.demolition.subSections.filter(
                    (ss: { id: string }) => ss.id !== subId
                )
            })),

        setMaterials: (areaId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => Object.assign(a.materials, data))),

        addMaterialItem: (areaId, item) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                a.materials.items.push({ ...item, lineTotal: calcLineTotal(item.qty, item.unitPrice) })
            })),

        updateMaterialItem: (areaId, itemId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                const item = a.materials.items.find((i: { id: string }) => i.id === itemId)
                if (item) Object.assign(item, data)
            })),

        removeMaterialItem: (areaId, itemId) =>
            set((s) => withAreaUpdate(s, areaId, (a) => {
                a.materials.items = a.materials.items.filter((i: { id: string }) => i.id !== itemId)
            })),

        setRebar: (areaId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => Object.assign(a.rebar, data))),

        setGravel: (areaId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => Object.assign(a.gravel, data))),

        setHelpers: (areaId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => Object.assign(a.helpers, data))),

        setConcretePrice: (areaId, data) =>
            set((s) => withAreaUpdate(s, areaId, (a) => Object.assign(a.concretePrice, data))),

        recalculate: () =>
            set((s) => {
                s.current.serviceAreas = s.current.serviceAreas.map(recalcArea)
                updateGrandTotal(s)
            }),

        setSaving: (v) =>
            set((s) => {
                s.isSaving = v
            })
    }))
)
