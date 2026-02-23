import { ipcMain, dialog, BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'

function getWindow(): BrowserWindow | null {
    return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
}

export function registerPdfHandlers(): void {
    ipcMain.handle(
        'pdf:save',
        async (_event, buffer: ArrayBuffer | Uint8Array, suggestedName: string) => {
            const win = getWindow()
            if (!win) return { success: false, error: 'No active window' }

            const { filePath, canceled } = await dialog.showSaveDialog(win, {
                title: 'Save Estimate PDF',
                defaultPath: suggestedName,
                filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
            })

            if (canceled || !filePath) return { success: false, canceled: true }

            try {
                const buf = Buffer.from(buffer instanceof ArrayBuffer ? buffer : buffer.buffer ?? buffer)
                fs.writeFileSync(filePath, buf)
                return { success: true, filePath, fileName: path.basename(filePath) }
            } catch (err) {
                console.error('PDF save error:', err)
                return { success: false, error: String(err) }
            }
        }
    )

    ipcMain.handle('pdf:print', async () => {
        const win = getWindow()
        if (!win) return { success: false, error: 'No active window' }

        try {
            win.webContents.print({ silent: false, printBackground: true }, (success, errorType) => {
                if (!success) console.error('Print failed:', errorType)
            })
            return { success: true }
        } catch (err) {
            return { success: false, error: String(err) }
        }
    })

    ipcMain.handle(
        'xlsx:save',
        async (_event, buffer: ArrayBuffer | Uint8Array, suggestedName: string) => {
            const win = getWindow()
            if (!win) return { success: false, error: 'No active window' }

            const { filePath, canceled } = await dialog.showSaveDialog(win, {
                title: 'Save Excel File',
                defaultPath: suggestedName,
                filters: [{ name: 'Excel Files', extensions: ['xlsx'] }]
            })

            if (canceled || !filePath) return { success: false, canceled: true }

            try {
                const buf = Buffer.from(buffer instanceof ArrayBuffer ? buffer : buffer.buffer ?? buffer)
                fs.writeFileSync(filePath, buf)
                return { success: true, filePath, fileName: path.basename(filePath) }
            } catch (err) {
                console.error('Excel save error:', err)
                return { success: false, error: String(err) }
            }
        }
    )
}
