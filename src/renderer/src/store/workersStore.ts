import { create } from 'zustand'
import { Worker, WorkEntry, WorkerRow, WorkEntryRow } from '../types/worker'
import { rowToWorkerSafe, rowToWorkEntrySafe } from '../utils/rowMapping'

export interface EntryFilters {
    workerId?: number
    dateFrom?: string
    dateTo?: string
}

interface WorkersState {
    workers: Worker[]
    entries: WorkEntry[]
    isLoadingWorkers: boolean
    isLoadingEntries: boolean
    entryFilters: EntryFilters
}

interface WorkersActions {
    loadWorkers: (query?: string) => Promise<void>
    saveWorker: (payload: Omit<Worker, 'id' | 'createdAt'>) => Promise<Worker>
    updateWorker: (id: number, payload: Omit<Worker, 'id' | 'createdAt'>) => Promise<Worker>
    deleteWorker: (id: number) => Promise<void>
    loadEntries: (filters?: EntryFilters) => Promise<void>
    saveEntry: (payload: Omit<WorkEntry, 'id' | 'workerName' | 'entryTotal' | 'createdAt'>) => Promise<WorkEntry>
    updateEntry: (id: number, payload: Omit<WorkEntry, 'id' | 'workerName' | 'entryTotal' | 'createdAt'>) => Promise<WorkEntry>
    deleteEntry: (id: number) => Promise<void>
    setEntryFilters: (f: EntryFilters) => void
}

export const useWorkersStore = create<WorkersState & WorkersActions>()((set, get) => ({
    workers: [],
    entries: [],
    isLoadingWorkers: false,
    isLoadingEntries: false,
    entryFilters: {},

    loadWorkers: async (query) => {
        set({ isLoadingWorkers: true })
        try {
            const raw = await window.electronAPI.workers.list(query || undefined)
            const rows: Worker[] = Array.isArray(raw) ? raw.map(rowToWorkerSafe) : []
            set({ workers: rows, isLoadingWorkers: false })
        } catch {
            set({ isLoadingWorkers: false })
        }
    },

    saveWorker: async (payload) => {
        const raw = await window.electronAPI.workers.save(toWorkerPayload(payload))
        const worker = rowToWorkerSafe(raw)
        set((s) => ({ workers: [...s.workers, worker].sort((a, b) => a.name.localeCompare(b.name)) }))
        return worker
    },

    updateWorker: async (id, payload) => {
        const raw = await window.electronAPI.workers.update(id, toWorkerPayload(payload))
        const worker = rowToWorkerSafe(raw)
        set((s) => ({
            workers: s.workers.map((w) => (w.id === id ? worker : w)).sort((a, b) => a.name.localeCompare(b.name))
        }))
        return worker
    },

    deleteWorker: async (id) => {
        await window.electronAPI.workers.delete(id)
        set((s) => ({ workers: s.workers.filter((w) => w.id !== id) }))
    },

    loadEntries: async (filters) => {
        const f = filters ?? get().entryFilters
        set({ isLoadingEntries: true, entryFilters: f })
        try {
            const raw = await window.electronAPI.workEntries.list(f as never)
            const rows: WorkEntry[] = Array.isArray(raw) ? raw.map(rowToWorkEntrySafe) : []
            set({ entries: rows, isLoadingEntries: false })
        } catch {
            set({ isLoadingEntries: false })
        }
    },

    saveEntry: async (payload) => {
        const raw = await window.electronAPI.workEntries.save(toEntryPayload(payload))
        const entry = rowToWorkEntrySafe(raw)
        set((s) => ({ entries: [entry, ...s.entries] }))
        return entry
    },

    updateEntry: async (id, payload) => {
        const raw = await window.electronAPI.workEntries.update(id, toEntryPayload(payload))
        const entry = rowToWorkEntrySafe(raw)
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? entry : e)) }))
        return entry
    },

    deleteEntry: async (id) => {
        await window.electronAPI.workEntries.delete(id)
        set((s) => ({ entries: s.entries.filter((e) => e.id !== id) }))
    },

    setEntryFilters: (f) => set({ entryFilters: f })
}))

function toWorkerPayload(w: Omit<Worker, 'id' | 'createdAt'>) {
    return {
        name: w.name,
        phone: w.phone,
        role: w.role,
        defaultPayRate: w.defaultPayRate,
        defaultPayMode: w.defaultPayMode,
        notes: w.notes
    }
}

function toEntryPayload(e: Omit<WorkEntry, 'id' | 'workerName' | 'entryTotal' | 'createdAt'>) {
    return {
        workerId: e.workerId,
        entryDate: e.entryDate,
        description: e.description,
        payRate: e.payRate,
        payMode: e.payMode,
        quantity: e.quantity,
        estimateRef: e.estimateRef
    }
}
