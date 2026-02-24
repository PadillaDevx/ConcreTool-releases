import { autoUpdater } from 'electron-updater'
import { BrowserWindow, dialog, shell, app, net } from 'electron'

const GITHUB_OWNER = 'PadillaDevx'
const GITHUB_REPO = 'ConcreTool-releases'
const RELEASES_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`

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
                            title: 'Update Available',
                            message: `A new version (v${latestVersion}) is available.\nYou are currently on v${currentVersion}.\n\nWould you like to download it?`,
                            buttons: ['Download', 'Later'],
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

    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = true

    // Track whether electron-updater resolved (available / not-available)
    let autoUpdaterResolved = false

    // ── electron-updater events ─────────────────────────────────────────
    autoUpdater.on('update-available', (info) => {
        autoUpdaterResolved = true
        const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
        if (!win) return

        dialog
            .showMessageBox(win, {
                type: 'info',
                title: 'Update Available',
                message: `A new version (v${info.version}) is available. Would you like to download it now?`,
                buttons: ['Download', 'Later'],
                defaultId: 0,
                cancelId: 1
            })
            .then(({ response }) => {
                if (response === 0) {
                    autoUpdater.downloadUpdate()
                }
            })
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
                title: 'Update Ready',
                message:
                    'The update has been downloaded. The app will restart to install it.',
                buttons: ['Restart Now', 'Later'],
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
