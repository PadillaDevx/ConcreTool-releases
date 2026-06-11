import { app, BrowserWindow, shell, nativeImage, ipcMain } from 'electron'
import { join } from 'path'
import { applySecurityPolicy } from './security'
import { registerEstimateHandlers } from './ipc/database'
import { registerSettingsHandlers } from './ipc/settings'
import { registerPdfHandlers } from './ipc/pdf'
import { registerSystemHandlers } from './ipc/system'
import { getDatabase, closeDatabase } from './database'
import { setupAutoUpdater } from './updater'

// ─── Prevent multiple instances ─────────────────────────────────────────────
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
    app.quit()
} else {

    let mainWindow: BrowserWindow | null = null

    // ─── Resolve app icon per platform ──────────────────────────────────────────
    const iconPath =
        process.platform === 'win32'
            ? join(__dirname, '../../resources/icon.ico')
            : process.platform === 'darwin'
                ? join(__dirname, '../../resources/icon.icns')
                : join(__dirname, '../../resources/icon.png')

    // Set dock icon on macOS (needed in dev mode to replace the generic Electron icon)
    if (process.platform === 'darwin') {
        const dockIcon = nativeImage.createFromPath(
            join(__dirname, '../../resources/icon.png')
        )
        if (!dockIcon.isEmpty()) app.dock.setIcon(dockIcon)
    }

    const createWindow = (): void => {
        mainWindow = new BrowserWindow({
            width: 1280,
            height: 800,
            minWidth: 1024,
            minHeight: 680,
            show: false,
            title: 'ConcreTool',
            titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
            trafficLightPosition: process.platform === 'darwin' ? { x: 16, y: 16 } : undefined,
            icon: iconPath,
            backgroundColor: '#0e1420',
            webPreferences: {
                preload: join(__dirname, '../preload/index.js'),
                contextIsolation: true,
                nodeIntegration: false,
                // H-17: enable sandbox so a compromised renderer (e.g. via a
                // 3rd-party npm package) cannot use Node APIs to escape the
                // isolated world. The preload only uses the contextBridge +
                // ipcRenderer APIs which are available under sandbox.
                sandbox: true,
                webSecurity: true,
                allowRunningInsecureContent: false,
                experimentalFeatures: false
            }
        })

        // Show window when ready (avoid white flash)
        mainWindow.once('ready-to-show', () => {
            mainWindow?.show()
        })

        // Intercept close to check for unsaved changes
        let forceClose = false
        mainWindow.on('close', (e) => {
            if (!forceClose) {
                e.preventDefault()
                mainWindow?.webContents.send('app:close-requested')
            } else {
                mainWindow?.webContents.closeDevTools()
            }
        })

        ipcMain.on('app:close-confirmed', () => {
            forceClose = true
            mainWindow?.close()
        })

        // Cleanup reference on close
        mainWindow.on('closed', () => {
            mainWindow = null
        })

        // Open external links in the OS browser
        mainWindow.webContents.setWindowOpenHandler(({ url }) => {
            shell.openExternal(url)
            return { action: 'deny' }
        })

        // Load renderer
        if (process.env['ELECTRON_RENDERER_URL']) {
            mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
        } else {
            mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
        }

        // Open DevTools only in development builds (never in packaged/production app)
        if (!app.isPackaged) {
            mainWindow.webContents.openDevTools({ mode: 'detach' })
        }
    }

    // ─── App lifecycle ───────────────────────────────────────────────────────────
    app.whenReady().then(() => {
        try {
            applySecurityPolicy()

            // Init DB
            getDatabase()

            // Register IPC handlers
            registerEstimateHandlers()
            registerSettingsHandlers()
            registerPdfHandlers()
            registerSystemHandlers()

            createWindow()

            // Setup auto-updater (production only)
            if (mainWindow) setupAutoUpdater(mainWindow)

            app.on('activate', () => {
                if (BrowserWindow.getAllWindows().length === 0) createWindow()
            })
        } catch (err) {
            console.error('FATAL: Failed to initialize app:', err)
        }
    })

    app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore()
            mainWindow.focus()
        }
    })

    app.on('window-all-closed', () => {
        app.quit()
    })

    // Close database on quit
    app.on('before-quit', () => {
        try {
            closeDatabase()
        } catch {
            // Ignore — DB may not have been initialized
        }
    })

} // end single-instance else block
