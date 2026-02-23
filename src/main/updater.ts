import { autoUpdater } from 'electron-updater'
import { BrowserWindow, dialog } from 'electron'

export function setupAutoUpdater(): void {
    // Don't check for updates in development
    if (process.env.NODE_ENV === 'development' || process.env['ELECTRON_RENDERER_URL']) {
        return
    }

    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = true

    autoUpdater.on('update-available', (info) => {
        const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
        if (!win) return

        dialog.showMessageBox(win, {
            type: 'info',
            title: 'Update Available',
            message: `A new version (${info.version}) is available. Would you like to download it?`,
            buttons: ['Download', 'Later'],
            defaultId: 0,
            cancelId: 1
        }).then(({ response }) => {
            if (response === 0) {
                autoUpdater.downloadUpdate()
            }
        })
    })

    autoUpdater.on('update-downloaded', () => {
        const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
        if (!win) return

        dialog.showMessageBox(win, {
            type: 'info',
            title: 'Update Ready',
            message: 'Update has been downloaded. The app will restart to install it.',
            buttons: ['Restart Now', 'Later'],
            defaultId: 0,
            cancelId: 1
        }).then(({ response }) => {
            if (response === 0) {
                autoUpdater.quitAndInstall()
            }
        })
    })

    autoUpdater.on('error', (err) => {
        // Silently fail — auto-update is non-critical
        if (process.env.NODE_ENV !== 'production') {
            console.error('Auto-update error:', err)
        }
    })

    // Check for updates after a short delay to not block startup
    setTimeout(() => {
        autoUpdater.checkForUpdates().catch(() => {
            // Silently fail if offline or no releases exist
        })
    }, 5000)

    // Re-check every 4 hours while the app is running
    setInterval(() => {
        autoUpdater.checkForUpdates().catch(() => { })
    }, 4 * 60 * 60 * 1000)
}
