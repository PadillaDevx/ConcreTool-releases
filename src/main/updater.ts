import { autoUpdater } from 'electron-updater'
import { BrowserWindow, dialog, shell, app, net } from 'electron'
import { getDatabase } from './database'

const GITHUB_OWNER = 'PadillaDevx'
const GITHUB_REPO = 'ConcreTool-releases'
const RELEASES_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`

// ─── i18n helper for main process ──────────────────────────────────────────
const translations: Record<string, Record<string, string>> = {
    en: {
        updateReady: 'Update Ready',
        updateReadyMsg: 'The update has been downloaded. The app will restart to install it.',
        restartNow: 'Restart Now',
        later: 'Later',
        updateAvailable: 'Update Available',
        updateAvailableMsg: 'A new version (v{{version}}) is available.\nYou are currently on v{{current}}.\n\nWould you like to download it?',
        download: 'Download'
    },
    es: {
        updateReady: 'Actualización Lista',
        updateReadyMsg: 'La actualización se ha descargado. La aplicación se reiniciará para instalarla.',
        restartNow: 'Reiniciar Ahora',
        later: 'Después',
        updateAvailable: 'Actualización Disponible',
        updateAvailableMsg: 'Una nueva versión (v{{version}}) está disponible.\nActualmente tienes la v{{current}}.\n\n¿Te gustaría descargarla?',
        download: 'Descargar'
    }
}

function getLang(): string {
    try {
        const db = getDatabase()
        const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('language') as { value: string } | undefined
        return row?.value ?? 'en'
    } catch {
        return 'en'
    }
}

function ut(key: string, params?: Record<string, string>): string {
    const lang = getLang()
    let text = translations[lang]?.[key] ?? translations.en[key] ?? key
    if (params) {
        for (const [k, v] of Object.entries(params)) {
            text = text.replace(`{{${k}}}`, v)
        }
    }
    return text
}

// ─── Simple semver comparison (MAJOR.MINOR.PATCH) ──────────────────────────
// Returns  1 if latest > current
//          0 if equal
//         -1 if latest < current
function compareVersions(current: string, latest: string): number {
    const c = current.replace(/^v/, '').split('.').map(Number)
    const l = latest.replace(/^v/, '').split('.').map(Number)
    for (let i = 0; i < 3; i++) {
        if ((l[i] || 0) > (c[i] || 0)) return 1
        if ((l[i] || 0) < (c[i] || 0)) return -1
    }
    return 0
}

// ─── Fallback: check GitHub Releases API directly ──────────────────────────
// Works even without latest.yml files — just compares tag versions.
// If a newer release is found, prompts the user and opens the releases page.
function checkViaGitHubAPI(): void {
    const currentVersion = app.getVersion()

    const request = net.request({
        method: 'GET',
        url: `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`
    })
    request.setHeader('Accept', 'application/vnd.github.v3+json')
    request.setHeader('User-Agent', `ConcreTool/${currentVersion}`)

    let data = ''

    request.on('response', (response) => {
        if (response.statusCode !== 200) return

        response.on('data', (chunk) => {
            data += chunk.toString()
        })

        response.on('end', () => {
            try {
                const release = JSON.parse(data)
                const latestVersion = (release.tag_name || '').replace(/^v/, '')
                if (!latestVersion) return

                if (compareVersions(currentVersion, latestVersion) > 0) {
                    const win =
                        BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
                    if (!win) return

                    dialog
                        .showMessageBox(win, {
                            type: 'info',
                            title: ut('updateAvailable'),
                            message: ut('updateAvailableMsg', { version: latestVersion, current: currentVersion }),
                            buttons: [ut('download'), ut('later')],
                            defaultId: 0,
                            cancelId: 1
                        })
                        .then(({ response }) => {
                            if (response === 0) {
                                shell.openExternal(RELEASES_URL)
                            }
                        })
                }
            } catch {
                // Ignore parse errors
            }
        })
    })

    request.on('error', () => {
        // Silently fail — user is offline or GitHub is unreachable
    })

    request.end()
}

// ─── Main updater setup ────────────────────────────────────────────────────
export function setupAutoUpdater(): void {
    // Skip in development / un-packaged builds
    if (!app.isPackaged) return

    autoUpdater.autoDownload = true
    autoUpdater.autoInstallOnAppQuit = true

    // Track whether electron-updater resolved (available / not-available)
    let autoUpdaterResolved = false

    // ── electron-updater events ─────────────────────────────────────────
    autoUpdater.on('update-available', () => {
        autoUpdaterResolved = true
        // Download starts automatically (autoDownload = true)
    })

    autoUpdater.on('update-not-available', () => {
        autoUpdaterResolved = true
    })

    autoUpdater.on('update-downloaded', () => {
        const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
        if (!win) return

        dialog
            .showMessageBox(win, {
                type: 'info',
                title: ut('updateReady'),
                message: ut('updateReadyMsg'),
                buttons: [ut('restartNow'), ut('later')],
                defaultId: 0,
                cancelId: 1
            })
            .then(({ response }) => {
                if (response === 0) {
                    autoUpdater.quitAndInstall()
                }
            })
    })

    autoUpdater.on('error', (err) => {
        console.error('Auto-update error:', err.message)
        // If electron-updater failed before resolving, fall back to GitHub API
        if (!autoUpdaterResolved) {
            checkViaGitHubAPI()
        }
    })

    // ── Initial check (5 s after startup so we don't block the UI) ──────
    setTimeout(() => {
        autoUpdater.checkForUpdates().catch(() => {
            // electron-updater could not even start — fall back immediately
            checkViaGitHubAPI()
        })
    }, 5000)

    // ── Re-check every 4 hours while the app is running ─────────────────
    setInterval(
        () => {
            autoUpdaterResolved = false
            autoUpdater.checkForUpdates().catch(() => {
                checkViaGitHubAPI()
            })
        },
        4 * 60 * 60 * 1000
    )
}
