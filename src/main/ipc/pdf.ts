import { ipcMain, dialog, BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'

function getWindow(): BrowserWindow | null {
    return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
}

// H-39: file-type signatures (magic bytes). Used to reject payloads that
// don't match the chosen extension — protects against renderer-side bugs
// that could write a PDF under an .xlsx name (or vice versa).
const MAGIC: Record<string, number[]> = {
    pdf: [0x25, 0x50, 0x44, 0x46],                 // %PDF
    xlsx: [0x50, 0x4b, 0x03, 0x04]                  // PK\x03\x04 (ZIP)
}

function hasMagic(buf: Buffer, kind: 'pdf' | 'xlsx'): boolean {
    const sig = MAGIC[kind]
    if (buf.length < sig.length) return false
    for (let i = 0; i < sig.length; i++) {
        if (buf[i] !== sig[i]) return false
    }
    return true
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
                if (!hasMagic(buf, 'pdf')) {
                    return { success: false, error: 'Buffer does not look like a PDF (magic bytes mismatch)' }
                }
                fs.writeFileSync(filePath, buf)
                return { success: true, filePath, fileName: path.basename(filePath) }
            } catch (err) {
                console.error('PDF save error:', err)
                return { success: false, error: String(err) }
            }
        }
    )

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
                if (!hasMagic(buf, 'xlsx')) {
                    return { success: false, error: 'Buffer does not look like an xlsx file (magic bytes mismatch)' }
                }
                fs.writeFileSync(filePath, buf)
                return { success: true, filePath, fileName: path.basename(filePath) }
            } catch (err) {
                console.error('Excel save error:', err)
                return { success: false, error: String(err) }
            }
        }
    )
}
