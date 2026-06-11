// ─── Enums / literals ─────────────────────────────────────────────────────────
export type ProjectType =
    | 'regular'
    | 'stamped'
    | 'demolition'
    | 'driveway'
    | 'patio'
    | 'sidewalk'
    | 'steps'
    | 'custom'

export type EstimateStatus = 'draft' | 'pending' | 'sent' | 'approved' | 'rejected' | 'expired' | 'pending_response'
export type Currency = 'USD' | 'MXN'
export type UnitSystem = 'imperial' | 'metric'
export type ShapeType = 'rectangular' | 'circular' | 'tube' | 'stairs' | 'curb'
export type MeasureUnit = 'ft' | 'in' | 'm' | 'cm'

export interface DimensionInput {
    value: number
    unit: MeasureUnit
}

// ─── Shape-specific input bags ────────────────────────────────────────────────
export interface RectangularInputs {
    length: DimensionInput
    width: DimensionInput
    thickness: DimensionInput
}

export interface CircularInputs {
    diameter: DimensionInput
    height: DimensionInput
}

export interface TubeInputs {
    outerDiameter: DimensionInput
    innerDiameter: DimensionInput
    height: DimensionInput
}

export interface StairsInputs {
    numberOfSteps: number     // integer count (no unit)
    run: DimensionInput       // horizontal depth per step
    rise: DimensionInput      // vertical height per step
    width: DimensionInput     // staircase width
    platformDepth: DimensionInput
}

export interface CurbInputs {
    length: DimensionInput
    curbHeight: DimensionInput
    curbDepth: DimensionInput
    gutterWidth: DimensionInput
    flagThickness: DimensionInput
}

export type AnyShapeInputs =
    | RectangularInputs
    | CircularInputs
    | TubeInputs
    | StairsInputs
    | CurbInputs

// ─── Section interfaces ───────────────────────────────────────────────────────
export interface ConcreteSubSection {
    id: string
    label: string
    shapeType: ShapeType
    inputs: AnyShapeInputs
    quantity: number
    volumeFt3: number          // calculated: raw shape volume × quantity
    yards: number              // calculated: volumeFt3 / 27
    // ── Legacy backward-compat fields (optional) ──
    length?: number
    width?: number
    thickness?: number
    sqFt?: number
}

export interface ConcreteSection {
    // Legacy top-level fields (kept for migration; undefined on new records)
    length: number
    width: number
    thickness: number
    pricePerSqFt: number
    useManualYards: boolean
    manualYards: number
    wastePercent: number
    subSections: ConcreteSubSection[]
    // Calculated:
    totalVolumeFt3: number
    totalSqFt: number
    totalYards: number
    laborTotal: number
}

export interface DemolitionSubSection {
    id: string
    label: string
    length: number        // feet
    width: number         // feet
    // Calculated:
    sqFt: number
}

export interface DemolitionSection {
    enabled: boolean
    subSections: DemolitionSubSection[]
    pricePerSqFt: number
    // Legacy (kept for backward compat):
    length: number
    width: number
    // Calculated:
    totalSqFt: number
    demolitionTotal: number
}

export interface MaterialItem {
    id: string
    name: string           // predefined or custom
    qty: number
    unitPrice: number
    // Calculated:
    lineTotal: number
}

export interface MaterialsSection {
    items: MaterialItem[]
    // Calculated:
    materialsTotal: number
}

export interface RebarSection {
    size: '#3' | '#4' | '#5' | '#6'
    pieces: number
    costPerPiece: number
    // Calculated:
    rebarTotal: number
}

export interface GravelSection {
    enabled: boolean
    quantity: number       // tons / loads
    pricePerTrailer: number
    trailers: number
    // Calculated:
    gravelTotal: number
}

export interface Helper {
    id: string
    name: string
    pay: number
    days: number
    hours: number
    payMode: 'day' | 'hour'
}

export interface HelpersSection {
    helpers: Helper[]
    gas: number
    // Calculated:
    helpersTotal: number
}

export interface ConcretePriceSection {
    pricePerYard: number
    // Calculated (from ConcreteSection):
    totalYards: number
    concreteTotal: number
}

// ─── Service area (one concrete pour / sub-area) ──────────────────────────────
export interface ServiceArea {
    id: string
    label: string          // e.g. "Patio", "Sidewalk", "Steps"
    concrete: ConcreteSection
    demolition: DemolitionSection
    materials: MaterialsSection
    rebar: RebarSection
    gravel: GravelSection
    helpers: HelpersSection
    concretePrice: ConcretePriceSection
    // Calculated area subtotal:
    areaSubtotal: number
}

// ─── Estimate meta ────────────────────────────────────────────────────────────
export interface EstimateMeta {
    clientName: string
    clientAddress: string
    clientCity: string
    clientState: string
    clientZip: string
    clientCountry: string
    projectType: ProjectType
    date: string           // ISO date string
    notes: string
    contractExtension?: string
}

// ─── Full estimate ────────────────────────────────────────────────────────────
export interface Estimate {
    id?: number
    estimateNumber: string
    meta: EstimateMeta
    serviceAreas: ServiceArea[]
    status: EstimateStatus
    currency: Currency
    unitSystem: UnitSystem
    taxPercent: number
    grandTotal: number
    createdAt?: string
    updatedAt?: string
}

// ─── DB row (raw from SQLite) ─────────────────────────────────────────────────
export interface EstimateRow {
    id: number
    estimate_number: string
    client_name: string
    client_address: string
    project_type: string
    status: string
    currency: string
    unit_system: string
    total_amount: number
    data_json: string
    notes: string
    created_at: string
    updated_at: string
}

// ─── Default section factories ────────────────────────────────────────────────
export const defaultDimensionInput = (value = 0, unit: MeasureUnit = 'ft'): DimensionInput => ({
    value,
    unit
})

export const defaultRectangularInputs = (): RectangularInputs => ({
    length: defaultDimensionInput(0, 'ft'),
    width: defaultDimensionInput(0, 'ft'),
    thickness: defaultDimensionInput(4, 'in')
})

export const defaultInputsForShape = (shape: ShapeType): AnyShapeInputs => {
    switch (shape) {
        case 'rectangular': return defaultRectangularInputs()
        case 'circular': return { diameter: defaultDimensionInput(0, 'ft'), height: defaultDimensionInput(4, 'in') }
        case 'tube': return { outerDiameter: defaultDimensionInput(0, 'ft'), innerDiameter: defaultDimensionInput(0, 'ft'), height: defaultDimensionInput(0, 'ft') }
        case 'stairs': return { numberOfSteps: 1, run: defaultDimensionInput(1, 'ft'), rise: defaultDimensionInput(7, 'in'), width: defaultDimensionInput(3, 'ft'), platformDepth: defaultDimensionInput(0, 'in') }
        case 'curb': return { length: defaultDimensionInput(0, 'ft'), curbHeight: defaultDimensionInput(6, 'in'), curbDepth: defaultDimensionInput(6, 'in'), gutterWidth: defaultDimensionInput(12, 'in'), flagThickness: defaultDimensionInput(4, 'in') }
    }
}

export const defaultConcreteSubSection = (n = 1): ConcreteSubSection => ({
    id: crypto.randomUUID(),
    label: `Section ${n}`,
    shapeType: 'rectangular',
    inputs: defaultRectangularInputs(),
    quantity: 1,
    volumeFt3: 0,
    yards: 0
})

export const defaultConcreteSection = (): ConcreteSection => ({
    length: 0,
    width: 0,
    thickness: 4,
    pricePerSqFt: 0,
    useManualYards: false,
    manualYards: 0,
    wastePercent: 20,
    subSections: [defaultConcreteSubSection(1)],
    totalVolumeFt3: 0,
    totalSqFt: 0,
    totalYards: 0,
    laborTotal: 0
})

export const defaultDemolitionSection = (): DemolitionSection => ({
    enabled: false,
    subSections: [
        {
            id: crypto.randomUUID(),
            label: 'Section 1',
            length: 0,
            width: 0,
            sqFt: 0
        }
    ],
    pricePerSqFt: 0,
    length: 0,
    width: 0,
    totalSqFt: 0,
    demolitionTotal: 0
})

export const defaultMaterialsSection = (): MaterialsSection => ({
    items: [],
    materialsTotal: 0
})

export const defaultRebarSection = (): RebarSection => ({
    size: '#4',
    pieces: 0,
    costPerPiece: 0,
    rebarTotal: 0
})

export const defaultGravelSection = (): GravelSection => ({
    enabled: false,
    quantity: 0,
    pricePerTrailer: 0,
    trailers: 1,
    gravelTotal: 0
})

export const defaultHelpersSection = (): HelpersSection => ({
    helpers: [],
    gas: 0,
    helpersTotal: 0
})

export const defaultConcretePriceSection = (): ConcretePriceSection => ({
    pricePerYard: 0,
    totalYards: 0,
    concreteTotal: 0
})

export const defaultServiceArea = (label = 'Area 1'): ServiceArea => ({
    id: crypto.randomUUID(),
    label,
    concrete: defaultConcreteSection(),
    demolition: defaultDemolitionSection(),
    materials: defaultMaterialsSection(),
    rebar: defaultRebarSection(),
    gravel: defaultGravelSection(),
    helpers: defaultHelpersSection(),
    concretePrice: defaultConcretePriceSection(),
    areaSubtotal: 0
})

export const defaultEstimate = (): Estimate => ({
    estimateNumber: '',
    meta: {
        clientName: '',
        clientAddress: '',
        clientCity: '',
        clientState: '',
        clientZip: '',
        clientCountry: 'US',
        projectType: 'regular',
        date: new Date().toISOString().split('T')[0],
        notes: ''
    },
    serviceAreas: [defaultServiceArea('Area 1')],
    status: 'draft',
    currency: 'USD',
    unitSystem: 'imperial',
    taxPercent: 0,
    grandTotal: 0
})
