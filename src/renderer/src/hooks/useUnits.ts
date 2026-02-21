import { useSettingsStore } from '../store/settingsStore'
import { areaToDisplay, volumeToDisplay, lengthToDisplay, thicknessToDisplay, getUnitLabel } from '../utils/units'
import type { UnitSystem } from '../types/estimate'

export function useUnits() {
    const unitSystem = useSettingsStore((s) => s.settings.unitSystem)

    return {
        unitSystem,
        displayArea: (sqft: number) => areaToDisplay(sqft, unitSystem),
        displayVolume: (yd3: number) => volumeToDisplay(yd3, unitSystem),
        displayLength: (ft: number) => lengthToDisplay(ft, unitSystem),
        displayThickness: (inches: number) => thicknessToDisplay(inches, unitSystem),
        areaLabel: () => getUnitLabel('area', unitSystem),
        volumeLabel: () => getUnitLabel('volume', unitSystem),
        lengthLabel: () => getUnitLabel('length', unitSystem),
        thicknessLabel: () => getUnitLabel('thickness', unitSystem),
        getLabel: (type: Parameters<typeof getUnitLabel>[0]) => getUnitLabel(type, unitSystem),
        isMetric: unitSystem === 'metric' as UnitSystem
    }
}
