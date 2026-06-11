import { create } from 'zustand'
import type { AppSettings, Language, Theme, PriceListItem, GlobalDefaults } from '../types/settings'
import { defaultSettings } from '../types/settings'
import type { Currency, UnitSystem } from '../types/estimate'
import i18n from '../i18n'

// Debounce timer for company field saves
let companySaveTimer: ReturnType<typeof setTimeout> | null = null

interface SettingsState {
    settings: AppSettings
    isLoading: boolean
}

interface SettingsActions {
    loadSettings: () => Promise<void>
    setLanguage: (lang: Language) => void
    setTheme: (theme: Theme) => void
    setUnitSystem: (system: UnitSystem) => void
    setCurrency: (currency: Currency) => void
    setExchangeRate: (rate: number) => void
    setCompany: (company: Partial<AppSettings['company']>) => void
    setPriceList: (priceList: PriceListItem[]) => void
    setGlobalDefaults: (defaults: Partial<GlobalDefaults>) => void
    addCustomMaterialItem: (name: string) => void
    saveSettings: () => Promise<void>
}

export const useSettingsStore = create<SettingsState & SettingsActions>()((set, get) => ({
    settings: defaultSettings,
    isLoading: true,

    loadSettings: async () => {
        try {
            const raw = await window.electronAPI.settings.getAll()

            let priceList = defaultSettings.priceList
            try {
                const priceListJson = raw['priceList']
                if (priceListJson) {
                    priceList = JSON.parse(priceListJson as string)
                }
            } catch {
                // Use default if parsing fails
            }

            let customMaterialItems: string[] = []
            try {
                const customItemsJson = raw['customMaterialItems']
                if (customItemsJson) {
                    customMaterialItems = JSON.parse(customItemsJson as string)
                }
            } catch {
                // Use empty array if parsing fails
            }

            const settings: AppSettings = {
                language: (raw['language'] as Language) ?? defaultSettings.language,
                unitSystem: (raw['unitSystem'] as UnitSystem) ?? defaultSettings.unitSystem,
                currency: (raw['currency'] as Currency) ?? defaultSettings.currency,
                exchangeRate: parseFloat(raw['exchangeRate'] ?? String(defaultSettings.exchangeRate)),
                theme: (raw['theme'] as Theme) ?? defaultSettings.theme,
                company: {
                    name: raw['companyName'] ?? defaultSettings.company.name,
                    phone: raw['companyPhone'] ?? defaultSettings.company.phone,
                    address: raw['companyAddress'] ?? defaultSettings.company.address,
                    logoPath: raw['companyLogo'] ?? defaultSettings.company.logoPath,
                    logoScale: parseFloat(raw['companyLogoScale'] ?? String(defaultSettings.company.logoScale))
                },
                priceList,
                globalDefaults: {
                    rebarCostPerPiece: parseFloat(raw['defaultRebarCost'] ?? '0'),
                    gravelPricePerTrailer: parseFloat(raw['defaultGravelPrice'] ?? '0'),
                    helperDailyRate: parseFloat(raw['defaultHelperRate'] ?? '0')
                },
                customMaterialItems
            }

            set({ settings, isLoading: false })

            // Sync i18n (H-45: only call changeLanguage for supported values)
            const lang: Language = settings.language === 'es' ? 'es' : 'en'
            if (i18n.language !== lang) {
                await i18n.changeLanguage(lang)
            }

            // Sync dark mode class on <html>
            applyTheme(settings.theme)
        } catch {
            set({ isLoading: false })
        }
    },

    setLanguage: (lang) => {
        // H-45: only accept known languages; anything else falls back to 'en'.
        const safe: Language = lang === 'es' ? 'es' : 'en'
        set((s) => ({
            settings: { ...s.settings, language: safe }
        }))
        void i18n.changeLanguage(safe)
        void get().saveSettings()
    },

    setTheme: (theme) => {
        set((s) => ({ settings: { ...s.settings, theme } }))
        applyTheme(theme)
        void get().saveSettings()
    },

    setUnitSystem: (system) => {
        set((s) => ({ settings: { ...s.settings, unitSystem: system } }))
        void get().saveSettings()
    },

    setCurrency: (currency) => {
        set((s) => ({ settings: { ...s.settings, currency } }))
        void get().saveSettings()
    },

    setExchangeRate: (rate) => {
        set((s) => ({ settings: { ...s.settings, exchangeRate: rate } }))
        void get().saveSettings()
    },

    setCompany: (company) => {
        set((s) => ({
            settings: {
                ...s.settings,
                company: { ...s.settings.company, ...company }
            }
        }))
        // Debounce company saves to avoid writing on every keystroke
        if (companySaveTimer) clearTimeout(companySaveTimer)
        companySaveTimer = setTimeout(() => {
            void get().saveSettings()
        }, 500)
    },

    setPriceList: (priceList) => {
        set((s) => ({ settings: { ...s.settings, priceList } }))
        void get().saveSettings()
    },

    setGlobalDefaults: (defaults) => {
        set((s) => ({
            settings: {
                ...s.settings,
                globalDefaults: { ...s.settings.globalDefaults, ...defaults }
            }
        }))
        void get().saveSettings()
    },

    addCustomMaterialItem: (name) => {
        set((s) => {
            const existing = s.settings.customMaterialItems
            if (existing.includes(name)) return s
            return { settings: { ...s.settings, customMaterialItems: [...existing, name] } }
        })
        void get().saveSettings()
    },

    saveSettings: async () => {
        const { settings } = get()
        await window.electronAPI.settings.setMany({
            language: settings.language,
            unitSystem: settings.unitSystem,
            currency: settings.currency,
            exchangeRate: String(settings.exchangeRate),
            theme: settings.theme,
            companyName: settings.company.name,
            companyPhone: settings.company.phone,
            companyAddress: settings.company.address,
            companyLogo: settings.company.logoPath,
            companyLogoScale: String(settings.company.logoScale),
            defaultRebarCost: String(settings.globalDefaults.rebarCostPerPiece),
            defaultGravelPrice: String(settings.globalDefaults.gravelPricePerTrailer),
            defaultHelperRate: String(settings.globalDefaults.helperDailyRate),
            priceList: JSON.stringify(settings.priceList),
            customMaterialItems: JSON.stringify(settings.customMaterialItems)
        })
    }
}))

function applyTheme(theme: Theme): void {
    const html = document.documentElement
    if (theme === 'dark') {
        html.classList.add('dark')
    } else {
        html.classList.remove('dark')
    }
    // Also update body background for seamless transitions
    document.body.style.backgroundColor = theme === 'dark' ? '#0e1420' : '#f0f4fa'
    document.body.style.color = theme === 'dark' ? '#dde6f5' : '#1a2540'
}
