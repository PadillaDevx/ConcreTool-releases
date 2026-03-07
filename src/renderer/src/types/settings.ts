import type { Currency, UnitSystem, ProjectType } from './estimate'

export type Theme = 'light' | 'dark'
export type Language = 'en' | 'es'

export interface CompanyInfo {
    name: string
    phone: string
    address: string
    logoPath: string
    logoScale: number  // 0.5 to 3, default 1
}

export interface PriceListItem {
    projectType: ProjectType
    laborRate: number            // USD per sq ft (concrete labor)
    demolitionRate: number       // USD per sq ft (demolition)
    concretePricePerYard: number // USD per cubic yard
}

/** Global default prices applied to every new estimate regardless of project type */
export interface GlobalDefaults {
    rebarCostPerPiece: number    // USD per piece
    gravelPricePerTrailer: number // USD per trailer
    helperDailyRate: number      // USD per helper per day
}

export interface AppSettings {
    language: Language
    unitSystem: UnitSystem
    currency: Currency
    exchangeRate: number
    theme: Theme
    company: CompanyInfo
    priceList: PriceListItem[]
    globalDefaults: GlobalDefaults
    customMaterialItems: string[]
}

export const defaultSettings: AppSettings = {
    language: 'en',
    unitSystem: 'imperial',
    currency: 'USD',
    exchangeRate: 17.5,
    theme: 'dark',
    company: {
        name: "Padilla's Concrete L.L.C.",
        phone: '',
        address: '',
        logoPath: '',
        logoScale: 1
    },
    priceList: [
        { projectType: 'regular', laborRate: 0, demolitionRate: 0, concretePricePerYard: 0 },
        { projectType: 'stamped', laborRate: 0, demolitionRate: 0, concretePricePerYard: 0 },
        { projectType: 'demolition', laborRate: 0, demolitionRate: 0, concretePricePerYard: 0 },
        { projectType: 'driveway', laborRate: 0, demolitionRate: 0, concretePricePerYard: 0 },
        { projectType: 'patio', laborRate: 0, demolitionRate: 0, concretePricePerYard: 0 },
        { projectType: 'sidewalk', laborRate: 0, demolitionRate: 0, concretePricePerYard: 0 },
        { projectType: 'steps', laborRate: 0, demolitionRate: 0, concretePricePerYard: 0 },
        { projectType: 'custom', laborRate: 0, demolitionRate: 0, concretePricePerYard: 0 }
    ],
    globalDefaults: {
        rebarCostPerPiece: 0,
        gravelPricePerTrailer: 0,
        helperDailyRate: 0
    },
    customMaterialItems: []
}
