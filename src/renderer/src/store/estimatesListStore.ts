import { create } from 'zustand'
import type { EstimateRow } from '../types/estimate'

export interface EstimateFilters {
    search: string
    status: string
    projectType: string
    dateFrom?: string
    dateTo?: string
}

interface EstimatesListState {
    rows: EstimateRow[]
    total: number
    isLoading: boolean
    page: number
    pageSize: number
    filters: EstimateFilters
    selectedIds: number[]
    /** Lightweight counter for the sidebar badge — refreshed by the global loader. */
    count: number
    countLoaded: boolean
}

interface EstimatesListActions {
    load: (opts?: Partial<EstimateFilters>) => Promise<void>
    refreshCount: () => Promise<void>
    search: (query: string) => Promise<void>
    setPage: (page: number) => void
    setPageSize: (size: number) => void
    setFilters: (filters: Partial<EstimateFilters>) => void
    setSelectedIds: (ids: number[]) => void
    deleteEstimate: (id: number) => Promise<void>
    deleteSelected: () => Promise<void>
    updateEstimateStatus: (id: number, status: string) => Promise<void>
    refresh: () => Promise<void>
}

export const useEstimatesListStore = create<EstimatesListState & EstimatesListActions>()(
    (set, get) => ({
        rows: [],
        total: 0,
        isLoading: false,
        page: 1,
        pageSize: 20,
        filters: { search: '', status: '', projectType: '' },
        selectedIds: [],
        count: 0,
        countLoaded: false,

        load: async (opts) => {
            set({ isLoading: true })
            try {
                const filters = { ...get().filters, ...opts }
                let rows: EstimateRow[]

                if (filters.search) {
                    rows = (await window.electronAPI.estimates.search(filters.search)) as unknown as EstimateRow[]
                } else {
                    // H-31: ask the main process for the page slice with the
                    // current pagination settings. No more silent cap at 100.
                    const { page, pageSize } = get()
                    const allRows = (await window.electronAPI.estimates.list({
                        status: filters.status || undefined,
                        limit: pageSize,
                        offset: (page - 1) * pageSize
                    })) as unknown as EstimateRow[]

                    rows = allRows.filter((r) => {
                        if (filters.projectType && r.project_type !== filters.projectType) return false
                        if (filters.dateFrom && r.created_at < filters.dateFrom) return false
                        if (filters.dateTo && r.created_at > filters.dateTo + 'T23:59:59') return false
                        return true
                    })
                }

                set({ rows, total: rows.length, isLoading: false, filters: { ...get().filters, ...opts } })
            } catch {
                set({ isLoading: false })
            }
        },

        search: async (query) => {
            set({ isLoading: true, filters: { ...get().filters, search: query } })
            try {
                const rows = query
                    ? (await window.electronAPI.estimates.search(query) as unknown as EstimateRow[])
                    : (await window.electronAPI.estimates.list({ limit: 200 }) as unknown as EstimateRow[])
                set({ rows, total: rows.length, isLoading: false })
            } catch {
                set({ isLoading: false })
            }
        },

        setPage: (page) => set({ page }),
        setPageSize: (pageSize) => set({ pageSize }),

        setFilters: (filters) => {
            const newFilters = { ...get().filters, ...filters }
            set({ filters: newFilters, page: 1 })
            void get().load(newFilters)
        },

        setSelectedIds: (selectedIds) => set({ selectedIds }),

        deleteEstimate: async (id) => {
            await window.electronAPI.estimates.delete(id)
            await get().refresh()
        },

        updateEstimateStatus: async (id, status) => {
            // Optimistic update — reflect the change immediately in the UI
            set({
                rows: get().rows.map((r) =>
                    r.id === id ? { ...r, status } : r
                )
            })
            try {
                await window.electronAPI.estimates.updateStatus(id, status)
            } finally {
                await get().refresh()
            }
        },

        deleteSelected: async () => {
            const { selectedIds } = get()
            await Promise.all(selectedIds.map((id) => window.electronAPI.estimates.delete(id)))
            set({ selectedIds: [] })
            await get().refresh()
        },

        refresh: async () => {
            await get().load()
        },

        /**
         * H-35: refresh just the lightweight count for the sidebar badge.
         * Cheap (no row payload) and runs once on app start so the badge is
         * correct on every route, not only on /history.
         */
        refreshCount: async () => {
            try {
                const all = (await window.electronAPI.estimates.list({ limit: 500 })) as unknown as EstimateRow[]
                set({ count: all.length, countLoaded: true })
            } catch {
                // leave previous value
            }
        }
    })
)
