import { useEffect } from 'react'
import Swal from 'sweetalert2'

export function useAutoUpdater(): void {
    useEffect(() => {
        const upd = window.electronAPI?.updater
        if (!upd) return

        // ── Update available: ask user ────────────────────────────────────
        upd.onAvailable(async (info) => {
            const result = await Swal.fire({
                title: 'Update Available',
                text: `Version ${info.version} is available. Would you like to update now?`,
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'Update',
                cancelButtonText: 'Later',
            })
            if (result.isConfirmed) {
                await upd.startDownload()
                // Show non-dismissible progress modal
                Swal.fire({
                    title: 'Downloading Update...',
                    html: '<p>Starting download...</p><div id="swal-progress">0%</div>',
                    allowOutsideClick: false,
                    allowEscapeKey: false,
                    showConfirmButton: false,
                    didOpen: () => Swal.showLoading(),
                })
            }
        })

        // ── Download progress: update modal ──────────────────────────────
        upd.onProgress((p) => {
            const el = document.getElementById('swal-progress')
            if (el) el.textContent = `${Math.round(p.percent)}%`
            const titleEl = Swal.getTitle()
            if (titleEl) titleEl.textContent = `Downloading... ${Math.round(p.percent)}%`
        })

        // ── Download finished: prompt restart ────────────────────────────
        upd.onDownloaded(async (info) => {
            const result = await Swal.fire({
                title: 'Update Ready',
                text: `Version ${info.version} has been downloaded. Restart to apply.`,
                icon: 'success',
                confirmButtonText: 'Restart Now',
                showCancelButton: true,
                cancelButtonText: 'Later',
                allowOutsideClick: false,
            })
            if (result.isConfirmed) {
                await upd.restart()
            }
        })

        // ── Error ─────────────────────────────────────────────────────────
        upd.onError((err) => {
            Swal.fire({
                title: 'Update Error',
                text: err.message || 'An error occurred while updating.',
                icon: 'error',
            })
        })

        // ── Cleanup listeners on unmount ──────────────────────────────────
        return () => {
            const channels = [
                'updater:checking',
                'updater:available',
                'updater:not-available',
                'updater:error',
                'updater:progress',
                'updater:downloaded',
            ]
            channels.forEach((ch) => upd.removeAllListeners(ch))
        }
    }, [])
}
