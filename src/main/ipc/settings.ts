import { ipcMain } from 'electron'
import { getDatabase } from '../database'

export function registerSettingsHandlers(): void {
    const db = () => getDatabase()

    ipcMain.handle('settings:get', (_event, key: string) => {
        const row = db()
            .prepare('SELECT value FROM settings WHERE key = ?')
            .get(key) as { value: string } | undefined
        return row?.value ?? null
    })

    ipcMain.handle('settings:getAll', () => {
        const rows = db()
            .prepare('SELECT key, value FROM settings')
            .all() as { key: string; value: string }[]
        const result: Record<string, string> = {}
        for (const row of rows) {
            result[row.key] = row.value
        }
        return result
    })

    ipcMain.handle('settings:set', (_event, key: string, value: string) => {
        db()
            .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
            .run(key, value)
        return { success: true }
    })

    ipcMain.handle('settings:setMany', (_event, entries: Record<string, string>) => {
        const database = db()
        const stmt = database.prepare(
            'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)'
        )
        const transaction = database.transaction(() => {
            for (const [key, value] of Object.entries(entries)) {
                stmt.run(key, value)
            }
        })
        transaction()
        return { success: true }
    })

    ipcMain.handle('settings:delete', (_event, key: string) => {
        db().prepare('DELETE FROM settings WHERE key = ?').run(key)
        return { success: true }
    })
}
