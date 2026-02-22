import { useEstimateStore } from '../store/estimateStore'
import type { ServiceArea } from '../types/estimate'

/**
 * Returns the service area matching `areaId` from the current estimate,
 * or `undefined` when the id is not found.
 *
 * Centralizes the repeated pattern:
 *   `useEstimateStore((s) => s.current.serviceAreas.find((a) => a.id === areaId))`
 */
export function useArea(areaId: string): ServiceArea | undefined {
    return useEstimateStore((s) => s.current.serviceAreas.find((a) => a.id === areaId))
}
