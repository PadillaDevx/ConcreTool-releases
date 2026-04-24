import { contextBridge, ipcRenderer } from 'electron'

// ─── Type helpers ────────────────────────────────────────────────────────────
type AnyRecord = Record<string, unknown>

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
        save: (buffer: ArrayBuffer, suggestedName: string) =>
            ipcRenderer.invoke('pdf:save', buffer, suggestedName),
        print: (buffer: ArrayBuffer) =>
            ipcRenderer.invoke('pdf:print', buffer)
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
        onCloseRequested: (callback: () => void) => {
            ipcRenderer.on('app:close-requested', callback)
            return () => { ipcRenderer.removeListener('app:close-requested', callback) }
        },
        confirmClose: () => ipcRenderer.send('app:close-confirmed'),
        showContextMenu: (x: number, y: number, isEditable: boolean) =>
            ipcRenderer.send('system:showContextMenu', x, y, isEditable)
    },

    // ── Auto-Updater ───────────────────────────────────────────────────────────
    updater: {
        onChecking: (cb: () => void) =>
            ipcRenderer.on('updater:checking', () => cb()),
        onAvailable: (cb: (info: { version: string; releaseNotes?: unknown }) => void) =>
            ipcRenderer.on('updater:available', (_e, info) => cb(info)),
        onNotAvailable: (cb: () => void) =>
            ipcRenderer.on('updater:not-available', () => cb()),
        onError: (cb: (err: { message: string }) => void) =>
            ipcRenderer.on('updater:error', (_e, err) => cb(err)),
        onProgress: (cb: (p: { percent: number; bytesPerSecond: number; total: number; transferred: number }) => void) =>
            ipcRenderer.on('updater:progress', (_e, p) => cb(p)),
        onDownloaded: (cb: (info: { version: string }) => void) =>
            ipcRenderer.on('updater:downloaded', (_e, info) => cb(info)),
        startDownload: () =>
            ipcRenderer.invoke('updater:start-download'),
        restart: () =>
            ipcRenderer.invoke('updater:restart'),
        removeAllListeners: (channel: string) =>
            ipcRenderer.removeAllListeners(channel)
    }
})
