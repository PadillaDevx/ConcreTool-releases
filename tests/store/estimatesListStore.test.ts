import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useEstimatesListStore } from '../../src/renderer/src/store/estimatesListStore'

    // ─── Node test env setup ──────────────────────────────────────────────────────
    // The store accesses window.electronAPI. In Node there is no window, so alias
    // globalThis as window so both resolve to the same object.
    ; (globalThis as Record<string, unknown>).window = globalThis

// ─── Types ────────────────────────────────────────────────────────────────────

type EstimatesAPIMock = {
    list: ReturnType<typeof vi.fn>
    search: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
    updateStatus: ReturnType<typeof vi.fn>
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeRow(overrides: Record<string, unknown> = {}) {
    return {
        id: 1,
        estimate_number: 'EST-001',
        client_name: 'John Doe',
        client_address: '123 Main St',
        project_type: 'regular',
        status: 'draft',
        currency: 'USD',
        unit_system: 'imperial',
        total_amount: 1000,
        data_json: '{}',
        notes: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...overrides
    }
}

function mockAPI(overrides: Partial<EstimatesAPIMock> = {}) {
    const estimates: EstimatesAPIMock = {
        list: vi.fn().mockResolvedValue([]),
        search: vi.fn().mockResolvedValue([]),
        delete: vi.fn().mockResolvedValue({ success: true }),
        updateStatus: vi.fn().mockResolvedValue({ success: true }),
        ...overrides
    }
        // Since window === globalThis, setting electronAPI here makes
        // window.electronAPI accessible inside the store module.
        ; (globalThis as Record<string, unknown>).electronAPI = { estimates }
    return estimates
}

// Reset store state between tests
beforeEach(() => {
    useEstimatesListStore.setState({
        rows: [],
        total: 0,
        isLoading: false,
        page: 1,
        pageSize: 20,
        filters: { search: '', status: '', projectType: '' },
        selectedIds: []
    })
})

// ─── Initial state ────────────────────────────────────────────────────────────

describe('initial state', () => {
    it('has empty rows', () => {
        expect(useEstimatesListStore.getState().rows).toEqual([])
    })

    it('has isLoading false', () => {
        expect(useEstimatesListStore.getState().isLoading).toBe(false)
    })

    it('has default filters', () => {
        expect(useEstimatesListStore.getState().filters).toEqual({
            search: '',
            status: '',
            projectType: ''
        })
    })
})

// ─── load ─────────────────────────────────────────────────────────────────────

describe('load', () => {
    it('sets rows from electronAPI.estimates.list', async () => {
        const rows = [makeRow({ id: 1 }), makeRow({ id: 2 })]
        mockAPI({ list: vi.fn().mockResolvedValue(rows) })

        await useEstimatesListStore.getState().load()

        expect(useEstimatesListStore.getState().rows).toEqual(rows)
        expect(useEstimatesListStore.getState().total).toBe(2)
        expect(useEstimatesListStore.getState().isLoading).toBe(false)
    })

    it('calls search API when search filter is set', async () => {
        const rows = [makeRow({ id: 3, client_name: 'Jane' })]
        const searchFn = vi.fn().mockResolvedValue(rows)
        mockAPI({ search: searchFn })

        await useEstimatesListStore.getState().load({ search: 'Jane' })

        expect(searchFn).toHaveBeenCalledWith('Jane')
        expect(useEstimatesListStore.getState().rows).toEqual(rows)
    })

    it('filters by projectType client-side', async () => {
        const allRows = [
            makeRow({ id: 1, project_type: 'regular' }),
            makeRow({ id: 2, project_type: 'stamped' })
        ]
        mockAPI({ list: vi.fn().mockResolvedValue(allRows) })

        await useEstimatesListStore.getState().load({ projectType: 'stamped' })

        const { rows } = useEstimatesListStore.getState()
        expect(rows).toHaveLength(1)
        expect(rows[0].id).toBe(2)
    })

    it('filters by dateFrom client-side', async () => {
        const allRows = [
            makeRow({ id: 1, created_at: '2024-01-10T00:00:00' }),
            makeRow({ id: 2, created_at: '2024-03-05T00:00:00' })
        ]
        mockAPI({ list: vi.fn().mockResolvedValue(allRows) })

        await useEstimatesListStore.getState().load({ dateFrom: '2024-02-01' })

        const { rows } = useEstimatesListStore.getState()
        expect(rows).toHaveLength(1)
        expect(rows[0].id).toBe(2)
    })

    it('sets isLoading false even when API throws', async () => {
        mockAPI({ list: vi.fn().mockRejectedValue(new Error('db error')) })

        await useEstimatesListStore.getState().load()

        expect(useEstimatesListStore.getState().isLoading).toBe(false)
    })
})

// ─── search ───────────────────────────────────────────────────────────────────

describe('search', () => {
    it('calls search API with query and updates rows', async () => {
        const rows = [makeRow({ id: 5, client_name: 'Bob' })]
        const searchFn = vi.fn().mockResolvedValue(rows)
        mockAPI({ search: searchFn })

        await useEstimatesListStore.getState().search('Bob')

        expect(searchFn).toHaveBeenCalledWith('Bob')
        expect(useEstimatesListStore.getState().rows).toEqual(rows)
    })

    it('calls list API when query is empty', async () => {
        const rows = [makeRow()]
        const listFn = vi.fn().mockResolvedValue(rows)
        mockAPI({ list: listFn })

        await useEstimatesListStore.getState().search('')

        expect(listFn).toHaveBeenCalled()
        expect(useEstimatesListStore.getState().rows).toEqual(rows)
    })
})

// ─── setPage / setPageSize ────────────────────────────────────────────────────

describe('setPage / setPageSize', () => {
    it('setPage updates page', () => {
        useEstimatesListStore.getState().setPage(3)
        expect(useEstimatesListStore.getState().page).toBe(3)
    })

    it('setPageSize updates pageSize', () => {
        useEstimatesListStore.getState().setPageSize(50)
        expect(useEstimatesListStore.getState().pageSize).toBe(50)
    })
})

// ─── setFilters ───────────────────────────────────────────────────────────────

describe('setFilters', () => {
    it('merges new filters and resets page to 1', async () => {
        mockAPI({ list: vi.fn().mockResolvedValue([]) })
        useEstimatesListStore.setState({ page: 3 })

        useEstimatesListStore.getState().setFilters({ status: 'approved' })

        expect(useEstimatesListStore.getState().filters.status).toBe('approved')
        expect(useEstimatesListStore.getState().page).toBe(1)
    })
})

// ─── setSelectedIds ───────────────────────────────────────────────────────────

describe('setSelectedIds', () => {
    it('updates selectedIds', () => {
        useEstimatesListStore.getState().setSelectedIds([1, 2, 3])
        expect(useEstimatesListStore.getState().selectedIds).toEqual([1, 2, 3])
    })
})

// ─── updateEstimateStatus ─────────────────────────────────────────────────────

describe('updateEstimateStatus', () => {
    it('optimistically updates the row status', async () => {
        const row = makeRow({ id: 7, status: 'draft' })
        useEstimatesListStore.setState({ rows: [row] })
        const updateFn = vi.fn().mockResolvedValue({ success: true })
        mockAPI({ updateStatus: updateFn, list: vi.fn().mockResolvedValue([{ ...row, status: 'approved' }]) })

        // Don't await — check optimistic update fired synchronously
        const promise = useEstimatesListStore.getState().updateEstimateStatus(7, 'approved')
        expect(useEstimatesListStore.getState().rows[0].status).toBe('approved')
        await promise
        expect(updateFn).toHaveBeenCalledWith(7, 'approved')
    })
})

// ─── deleteEstimate ───────────────────────────────────────────────────────────

describe('deleteEstimate', () => {
    it('calls delete API then refreshes', async () => {
        const deleteFn = vi.fn().mockResolvedValue({ success: true })
        mockAPI({ delete: deleteFn, list: vi.fn().mockResolvedValue([]) })

        await useEstimatesListStore.getState().deleteEstimate(42)

        expect(deleteFn).toHaveBeenCalledWith(42)
    })
})
