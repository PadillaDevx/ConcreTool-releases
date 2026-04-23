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

export type EstimateStatus = 'draft' | 'pending' | 'sent' | 'approved' | 'rejected' | 'expired'
export type Currency = 'USD' | 'MXN'
export type UnitSystem = 'imperial' | 'metric'

// ─── Section interfaces ───────────────────────────────────────────────────────
export interface ConcreteSubSection {
    id: string
    label: string
    length: number        // feet
    width: number         // feet
    thickness: number     // inches
    // Calculated:
    sqFt: number
    yards: number
}

export interface ConcreteSection {
    length: number        // feet (legacy — kept for backward compat)
    width: number         // feet (legacy)
    thickness: number     // inches (legacy)
    pricePerSqFt: number  // labor rate
    useManualYards: boolean
    manualYards: number
    subSections: ConcreteSubSection[]
    // Calculated (read-only):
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
export const defaultConcreteSection = (): ConcreteSection => ({
    length: 0,
    width: 0,
    thickness: 4,
    pricePerSqFt: 0,
    useManualYards: false,
    manualYards: 0,
    subSections: [
        {
            id: crypto.randomUUID(),
            label: 'Section 1',
            length: 0,
            width: 0,
            thickness: 4,
            sqFt: 0,
            yards: 0
        }
    ],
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
