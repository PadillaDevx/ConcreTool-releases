import { ipcMain } from 'electron'
import { getDatabase, getNextEstimateNumber } from '../database'

export function registerEstimateHandlers(): void {
    const db = () => getDatabase()

    // ─── Create ───────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:create', (_event, payload: Record<string, unknown>) => {
        const database = db()
        const estimateNumber = getNextEstimateNumber(database)

        const stmt = database.prepare(`
      INSERT INTO estimates
        (estimate_number, client_name, client_address, project_type,
         status, currency, unit_system, total_amount, data_json, notes)
      VALUES
        (@estimate_number, @client_name, @client_address, @project_type,
         @status, @currency, @unit_system, @total_amount, @data_json, @notes)
    `)

        const result = stmt.run({
            estimate_number: estimateNumber,
            client_name: payload.clientName ?? '',
            client_address: payload.clientAddress ?? '',
            project_type: payload.projectType ?? 'regular',
            status: payload.status ?? 'draft',
            currency: payload.currency ?? 'USD',
            unit_system: payload.unitSystem ?? 'imperial',
            total_amount: payload.totalAmount ?? 0,
            data_json: JSON.stringify(payload.data ?? {}),
            notes: payload.notes ?? ''
        })

        return database
            .prepare('SELECT * FROM estimates WHERE id = ?')
            .get(result.lastInsertRowid)
    })

    // ─── Get by ID ────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:get', (_event, id: number) => {
        return db().prepare('SELECT * FROM estimates WHERE id = ?').get(id) ?? null
    })

    // ─── Update ───────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:update', (_event, id: number, payload: Record<string, unknown>) => {
        const database = db()
        const stmt = database.prepare(`
      UPDATE estimates SET
        client_name   = @client_name,
        client_address = @client_address,
        project_type  = @project_type,
        status        = @status,
        currency      = @currency,
        unit_system   = @unit_system,
        total_amount  = @total_amount,
        data_json     = @data_json,
        notes         = @notes
      WHERE id = @id
    `)

        stmt.run({
            id,
            client_name: payload.clientName ?? '',
            client_address: payload.clientAddress ?? '',
            project_type: payload.projectType ?? 'regular',
            status: payload.status ?? 'draft',
            currency: payload.currency ?? 'USD',
            unit_system: payload.unitSystem ?? 'imperial',
            total_amount: payload.totalAmount ?? 0,
            data_json: JSON.stringify(payload.data ?? {}),
            notes: payload.notes ?? ''
        })

        return database.prepare('SELECT * FROM estimates WHERE id = ?').get(id) ?? null
    })

    // ─── Delete ───────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:delete', (_event, id: number) => {
        db().prepare('DELETE FROM estimates WHERE id = ?').run(id)
        return { success: true }
    })

    // ─── List (with optional filters) ────────────────────────────────────────
    ipcMain.handle('estimates:list', (_event, opts?: {
        status?: string
        limit?: number
        offset?: number
        orderBy?: string
    }) => {
        const database = db()
        const limit = opts?.limit ?? 50
        const offset = opts?.offset ?? 0

        if (opts?.status) {
            return database
                .prepare(
                    'SELECT * FROM estimates WHERE status = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'
                )
                .all(opts.status, limit, offset)
        }

        return database
            .prepare('SELECT * FROM estimates ORDER BY created_at DESC LIMIT ? OFFSET ?')
            .all(limit, offset)
    })

    // ─── Search ───────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:search', (_event, query: string) => {
        const like = `%${query}%`
        return db()
            .prepare(
                `SELECT * FROM estimates
         WHERE client_name LIKE ? OR estimate_number LIKE ? OR client_address LIKE ?
         ORDER BY created_at DESC
         LIMIT 50`
            )
            .all(like, like, like)
    })

    // ─── Update status only ───────────────────────────────────────────────────
    ipcMain.handle('estimates:updateStatus', (_event, id: number, status: string) => {
        db().prepare('UPDATE estimates SET status = ? WHERE id = ?').run(status, id)
        return db().prepare('SELECT * FROM estimates WHERE id = ?').get(id) ?? null
    })

    // ─── Get templates ────────────────────────────────────────────────────────
    ipcMain.handle('templates:list', () => {
        return db().prepare('SELECT * FROM templates ORDER BY name').all()
    })

    ipcMain.handle('templates:save', (_event, payload: Record<string, unknown>) => {
        const database = db()
        const stmt = database.prepare(
            'INSERT INTO templates (name, type, data_json) VALUES (@name, @type, @data_json)'
        )
        const result = stmt.run({
            name: payload.name ?? 'Custom',
            type: payload.type ?? 'custom',
            data_json: JSON.stringify(payload.data ?? {})
        })
        return database.prepare('SELECT * FROM templates WHERE id = ?').get(result.lastInsertRowid)
    })
}
