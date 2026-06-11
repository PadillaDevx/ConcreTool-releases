import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'

// ─── Type helpers ────────────────────────────────────────────────────────────
// H-26: payloads that travel through the bridge keep `unknown` for raw DB
// rows and only narrow where the renderer really knows the shape.
type AnyRecord = Record<string, unknown>

/** Wrapper that normalises the IpcRendererEvent to `unknown` for the bridge. */
type Listener<T> = (payload: T) => void

function on<T>(channel: string, listener: Listener<T>): () => void {
    const handler = (_e: IpcRendererEvent, payload: T) => listener(payload)
    ipcRenderer.on(channel, handler)
    return () => ipcRenderer.removeListener(channel, handler)
}

// ─── Expose safe API to renderer ─────────────────────────────────────────────
contextBridge.exposeInMainWorld('electronAPI', {
    // ── Estimates ──────────────────────────────────────────────────────────────
    estimates: {
        create: (payload: AnyRecord) =>
            ipcRenderer.invoke('estimates:create', payload),
        get: (id: number) =>
            ipcRenderer.invoke('estimates:get', id),
        update: (id: number, payload: AnyRecord) =>
            ipcRenderer.invoke('estimates:update', id, payload),
        updateStatus: (id: number, status: string) =>
            ipcRenderer.invoke('estimates:updateStatus', id, status),
        delete: (id: number) =>
            ipcRenderer.invoke('estimates:delete', id),
        list: (opts?: AnyRecord) =>
            ipcRenderer.invoke('estimates:list', opts),
        search: (query: string) =>
            ipcRenderer.invoke('estimates:search', query)
    },

    // ── Templates ──────────────────────────────────────────────────────────────
    templates: {
        list: () =>
            ipcRenderer.invoke('templates:list'),
        save: (payload: AnyRecord) =>
            ipcRenderer.invoke('templates:save', payload),
        delete: (id: number) =>
            ipcRenderer.invoke('templates:delete', id)
    },

    // ── Clients ────────────────────────────────────────────────────────────────
    clients: {
        list: (query?: string) =>
            ipcRenderer.invoke('clients:list', query),
        save: (payload: AnyRecord) =>
            ipcRenderer.invoke('clients:save', payload),
        update: (id: number, payload: AnyRecord) =>
            ipcRenderer.invoke('clients:update', id, payload),
        delete: (id: number) =>
            ipcRenderer.invoke('clients:delete', id)
    },

    // ── Workers ────────────────────────────────────────────────────────────────
    workers: {
        list: (query?: string) =>
            ipcRenderer.invoke('workers:list', query),
        save: (payload: AnyRecord) =>
            ipcRenderer.invoke('workers:save', payload),
        update: (id: number, payload: AnyRecord) =>
            ipcRenderer.invoke('workers:update', id, payload),
        delete: (id: number) =>
            ipcRenderer.invoke('workers:delete', id)
    },

    // ── Work Entries ───────────────────────────────────────────────────────────
    workEntries: {
        list: (opts?: AnyRecord) =>
            ipcRenderer.invoke('workEntries:list', opts),
        save: (payload: AnyRecord) =>
            ipcRenderer.invoke('workEntries:save', payload),
        update: (id: number, payload: AnyRecord) =>
            ipcRenderer.invoke('workEntries:update', id, payload),
        delete: (id: number) =>
            ipcRenderer.invoke('workEntries:delete', id)
    },

    // ── Settings ───────────────────────────────────────────────────────────────
    settings: {
        get: (key: string) =>
            ipcRenderer.invoke('settings:get', key),
        getAll: () =>
            ipcRenderer.invoke('settings:getAll'),
        set: (key: string, value: string) =>
            ipcRenderer.invoke('settings:set', key, value),
        setMany: (entries: Record<string, string>) =>
            ipcRenderer.invoke('settings:setMany', entries),
        delete: (key: string) =>
            ipcRenderer.invoke('settings:delete', key)
    },

    // ── PDF ────────────────────────────────────────────────────────────────────
    pdf: {
        save: (buffer: ArrayBuffer | Uint8Array, suggestedName: string) =>
            ipcRenderer.invoke('pdf:save', buffer, suggestedName)
    },

    // ── Excel ──────────────────────────────────────────────────────────────────
    xlsx: {
        save: (buffer: ArrayBuffer, suggestedName: string) =>
            ipcRenderer.invoke('xlsx:save', buffer, suggestedName)
    },

    // ── System ─────────────────────────────────────────────────────────────────
    system: {
        getAppVersion: () =>
            ipcRenderer.invoke('system:getAppVersion'),
        showSaveDialog: (opts: unknown) =>
            ipcRenderer.invoke('system:showSaveDialog', opts),
        showOpenDialog: (opts: unknown) =>
            ipcRenderer.invoke('system:showOpenDialog', opts),
        getUserDataPath: () =>
            ipcRenderer.invoke('system:getUserDataPath'),
        readFileAsDataUrl: (filePath: string) =>
            ipcRenderer.invoke('system:readFileAsDataUrl', filePath),
        onCloseRequested: (cb: () => void) =>
            on<void>('app:close-requested', () => cb()),
        confirmClose: () => ipcRenderer.send('app:close-confirmed'),
        showContextMenu: (x: number, y: number, isEditable: boolean) =>
            ipcRenderer.send('system:showContextMenu', x, y, isEditable)
    },

    // ── Auto-Updater ───────────────────────────────────────────────────────────
    updater: {
        onChecking: (cb: () => void) => on<void>('updater:checking', () => cb()),
        onAvailable: (cb: (info: { version: string; releaseNotes?: unknown }) => void) =>
            on<{ version: string; releaseNotes?: unknown }>('updater:available', (info) => cb(info)),
        onNotAvailable: (cb: () => void) => on<void>('updater:not-available', () => cb()),
        onError: (cb: (err: { message: string }) => void) =>
            on<{ message: string }>('updater:error', (err) => cb(err)),
        onProgress: (cb: (p: { percent: number; bytesPerSecond: number; total: number; transferred: number }) => void) =>
            on<{ percent: number; bytesPerSecond: number; total: number; transferred: number }>('updater:progress', (p) => cb(p)),
        onDownloaded: (cb: (info: { version: string }) => void) =>
            on<{ version: string }>('updater:downloaded', (info) => cb(info)),
        startDownload: () =>
            ipcRenderer.invoke('updater:start-download'),
        restart: () =>
            ipcRenderer.invoke('updater:restart')
    }
})
