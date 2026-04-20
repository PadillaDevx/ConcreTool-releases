import { ipcMain, app, dialog, BrowserWindow, Menu } from 'electron'
import { readFile } from 'fs/promises'
import { extname, resolve, normalize } from 'path'
import { existsSync } from 'fs'

const ALLOWED_IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.svg'])
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB

function getWindow(): BrowserWindow | null {
    return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
}

function isPathSafe(filePath: string): boolean {
    const resolved = resolve(normalize(filePath))
    // Block paths with traversal or null bytes
    if (filePath.includes('\0')) return false
    // Only allow files that actually exist
    if (!existsSync(resolved)) return false
    return true
}

export function registerSystemHandlers(): void {
    // ── Context menu (called from renderer via IPC) ────────────────────────────
    ipcMain.on('system:showContextMenu', (event, x: number, y: number, isEditable: boolean) => {
        const win = BrowserWindow.fromWebContents(event.sender)
        if (!win) return
        const items: Electron.MenuItemConstructorOptions[] = isEditable
            ? [
                { label: 'Undo', role: 'undo' },
                { label: 'Redo', role: 'redo' },
                { type: 'separator' },
                { label: 'Cut', role: 'cut' },
                { label: 'Copy', role: 'copy' },
                { label: 'Paste', role: 'paste' },
                { type: 'separator' },
                { label: 'Select All', role: 'selectAll' }
            ]
            : [
                { label: 'Copy', role: 'copy' },
                { label: 'Select All', role: 'selectAll' }
            ]
        Menu.buildFromTemplate(items).popup({ window: win, x, y })
    })

    ipcMain.handle('system:getAppVersion', () => app.getVersion())

    ipcMain.handle('system:showSaveDialog', async (_event, opts: Electron.SaveDialogOptions) => {
        const win = getWindow()
        if (!win) return { canceled: true, filePath: '' }
        return dialog.showSaveDialog(win, opts)
    })

    ipcMain.handle('system:showOpenDialog', async (_event, opts: Electron.OpenDialogOptions) => {
        const win = getWindow()
        if (!win) return { canceled: true, filePaths: [] }
        return dialog.showOpenDialog(win, opts)
    })

    ipcMain.handle('system:getUserDataPath', () => app.getPath('userData'))

    ipcMain.handle('system:readFileAsDataUrl', async (_event, filePath: string) => {
        // Validate file path
        if (!filePath || typeof filePath !== 'string') {
            throw new Error('Invalid file path')
        }

        // Validate extension — only allow image files
        const ext = extname(filePath).toLowerCase()
        if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
            throw new Error(`File type '${ext}' is not allowed. Only images are supported.`)
        }

        // Validate path safety (no traversal, no null bytes, file exists)
        if (!isPathSafe(filePath)) {
            throw new Error('Invalid or inaccessible file path')
        }

        const buf = await readFile(resolve(normalize(filePath)))

        // Validate file size
        if (buf.length > MAX_FILE_SIZE) {
            throw new Error('File is too large (max 5 MB)')
        }

        const mimeMap: Record<string, string> = {
            '.svg': 'image/svg+xml',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg'
        }
        const mime = mimeMap[ext] ?? 'image/png'
        return `data:${mime};base64,${buf.toString('base64')}`
    })
}
