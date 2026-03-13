import { create } from 'zustand'

export interface ClientRow {
    id: number
    name: string
    phone: string
    address: string
    city: string
    state: string
    zip: string
    country: string
    created_at: string
}

interface ClientsState {
    clients: ClientRow[]
    isLoading: boolean
    searchQuery: string
}

interface ClientsActions {
    load: (query?: string) => Promise<void>
    saveClient: (payload: Omit<ClientRow, 'id' | 'created_at'>) => Promise<ClientRow>
    updateClient: (id: number, payload: Omit<ClientRow, 'id' | 'created_at'>) => Promise<ClientRow>
    deleteClient: (id: number) => Promise<void>
    setSearch: (q: string) => void
}

export const useClientsStore = create<ClientsState & ClientsActions>()((set, get) => ({
    clients: [],
    isLoading: false,
    searchQuery: '',

    load: async (query) => {
        set({ isLoading: true })
        try {
            const q = query ?? get().searchQuery
            const rows = (await window.electronAPI.clients.list(q || undefined)) as unknown as ClientRow[]
            set({ clients: rows, isLoading: false })
        } catch {
            set({ isLoading: false })
        }
    },

    saveClient: async (payload) => {
        const row = (await window.electronAPI.clients.save(payload as never)) as unknown as ClientRow
        set((s) => ({ clients: [...s.clients, row].sort((a, b) => a.name.localeCompare(b.name)) }))
        return row
    },

    updateClient: async (id, payload) => {
        const row = (await window.electronAPI.clients.update(id, payload as never)) as unknown as ClientRow
        set((s) => ({
            clients: s.clients.map((c) => (c.id === id ? row : c)).sort((a, b) => a.name.localeCompare(b.name))
        }))
        return row
    },

    deleteClient: async (id) => {
        await window.electronAPI.clients.delete(id)
        set((s) => ({ clients: s.clients.filter((c) => c.id !== id) }))
    },

    setSearch: (q) => set({ searchQuery: q })
}))
