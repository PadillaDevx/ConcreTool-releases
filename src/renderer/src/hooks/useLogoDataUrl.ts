import { useEffect, useState } from 'react'

/**
 * Resolves a stored logo path (absolute file path) into a data URL for display.
 * Returns the raw `path` when it already looks like a data URL (legacy / dev).
 */
export function useLogoDataUrl(path: string | undefined): string | undefined {
    const [dataUrl, setDataUrl] = useState<string | undefined>(() =>
        path && path.startsWith('data:') ? path : undefined
    )

    useEffect(() => {
        if (!path) {
            setDataUrl(undefined)
            return
        }
        if (path.startsWith('data:')) {
            setDataUrl(path)
            return
        }
        let cancelled = false
        window.electronAPI.system.readFileAsDataUrl(path)
            .then((url) => { if (!cancelled) setDataUrl(url) })
            .catch(() => { if (!cancelled) setDataUrl(undefined) })
        return () => { cancelled = true }
    }, [path])

    return dataUrl
}

/**
 * Imperative version: resolves a path to a data URL without React.
 * Use in non-React contexts (e.g. PDF template generation).
 */
export async function resolveLogoDataUrl(path: string | undefined): Promise<string | undefined> {
    if (!path) return undefined
    if (path.startsWith('data:')) return path
    try {
        return await window.electronAPI.system.readFileAsDataUrl(path)
    } catch {
        return undefined
    }
}
