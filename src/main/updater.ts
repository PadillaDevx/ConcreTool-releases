import { autoUpdater } from 'electron-updater'
import { BrowserWindow, ipcMain, app } from 'electron'

// ─── IPC-based Auto-Updater ────────────────────────────────────────────────
// All updater lifecycle events are forwarded to the renderer via IPC so the
// UI can show SweetAlert2 modals instead of native OS dialogs.
export function setupAutoUpdater(win: BrowserWindow): void {
    // Skip in development / un-packaged builds
    if (!app.isPackaged) return

    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = true

    // ── Forward updater events to renderer ──────────────────────────────
    autoUpdater.on('checking-for-update', () => {
        win.webContents.send('updater:checking')
    })

    autoUpdater.on('update-available', (info) => {
        win.webContents.send('updater:available', {
            version: info.version,
            releaseNotes: info.releaseNotes
        })
    })

    autoUpdater.on('update-not-available', () => {
        win.webContents.send('updater:not-available')
    })

    autoUpdater.on('error', (err) => {
        console.error('Auto-update error:', err.message)
        win.webContents.send('updater:error', { message: err.message })
    })

    autoUpdater.on('download-progress', (progress) => {
        win.webContents.send('updater:progress', {
            percent: progress.percent,
            bytesPerSecond: progress.bytesPerSecond,
            total: progress.total,
            transferred: progress.transferred
        })
    })

    autoUpdater.on('update-downloaded', (info) => {
        win.webContents.send('updater:downloaded', { version: info.version })
    })

    // ── IPC handlers for renderer-initiated actions ──────────────────────
    ipcMain.handle('updater:start-download', () => autoUpdater.downloadUpdate())
    ipcMain.handle('updater:restart', () => autoUpdater.quitAndInstall(false, true))

    // ── Initial check (5 s after startup so we don't block the UI) ──────
    setTimeout(() => {
        autoUpdater.checkForUpdates().catch((err) => {
            console.error('Failed to check for updates:', err.message)
        })
    }, 5000)
}
