// Global type declarations for the Electron bridge exposed via contextBridge

type AnyRecord = Record<string, unknown>

interface ElectronAPI {
    estimates: {
        create: (payload: AnyRecord) => Promise<AnyRecord>
        get: (id: number) => Promise<AnyRecord | null>
        update: (id: number, payload: AnyRecord) => Promise<AnyRecord | null>
        updateStatus: (id: number, status: string) => Promise<AnyRecord | null>
        delete: (id: number) => Promise<void>
        list: (opts?: AnyRecord) => Promise<AnyRecord[]>
        search: (query: string) => Promise<AnyRecord[]>
    }
    templates: {
        list: () => Promise<AnyRecord[]>
        save: (payload: AnyRecord) => Promise<AnyRecord>
        delete: (id: number) => Promise<void>
    }
    clients: {
        list: (query?: string) => Promise<AnyRecord[]>
        save: (payload: AnyRecord) => Promise<AnyRecord>
        update: (id: number, payload: AnyRecord) => Promise<AnyRecord>
        delete: (id: number) => Promise<void>
    }
    workers: {
        list: (query?: string) => Promise<AnyRecord[]>
        save: (payload: AnyRecord) => Promise<AnyRecord>
        update: (id: number, payload: AnyRecord) => Promise<AnyRecord>
        delete: (id: number) => Promise<void>
    }
    workEntries: {
        list: (opts?: AnyRecord) => Promise<AnyRecord[]>
        save: (payload: AnyRecord) => Promise<AnyRecord>
        update: (id: number, payload: AnyRecord) => Promise<AnyRecord>
        delete: (id: number) => Promise<void>
    }
    settings: {
        get: (key: string) => Promise<string | null>
        getAll: () => Promise<Record<string, string>>
        set: (key: string, value: string) => Promise<void>
        setMany: (entries: Record<string, string>) => Promise<void>
        delete: (key: string) => Promise<void>
    }
    pdf: {
        save: (buffer: ArrayBuffer | Uint8Array, suggestedName: string) => Promise<{
            success: boolean
            filePath?: string
            fileName?: string
            canceled?: boolean
            error?: string
        }>
    }
    xlsx: {
        save: (buffer: ArrayBuffer | Uint8Array, suggestedName: string) => Promise<{
            success: boolean
            filePath?: string
            fileName?: string
            canceled?: boolean
            error?: string
        }>
    }
    system: {
        getAppVersion: () => Promise<string>
        showSaveDialog: (opts: unknown) => Promise<{ filePath?: string; canceled: boolean }>
        showOpenDialog: (opts: unknown) => Promise<{ filePaths: string[]; canceled: boolean }>
        getUserDataPath: () => Promise<string>
        readFileAsDataUrl: (filePath: string) => Promise<string>
        onCloseRequested: (callback: () => void) => () => void
        confirmClose: () => void
        showContextMenu: (x: number, y: number, isEditable: boolean) => void
    }
    updater: {
        onChecking: (cb: () => void) => () => void
        onAvailable: (cb: (info: { version: string; releaseNotes?: unknown }) => void) => () => void
        onNotAvailable: (cb: () => void) => () => void
        onError: (cb: (err: { message: string }) => void) => () => void
        onProgress: (cb: (p: { percent: number; bytesPerSecond: number; total: number; transferred: number }) => void) => () => void
        onDownloaded: (cb: (info: { version: string }) => void) => () => void
        startDownload: () => Promise<void>
        restart: () => Promise<void>
    }
}

declare global {
    interface Window {
        electronAPI: ElectronAPI
    }
}

export { }
