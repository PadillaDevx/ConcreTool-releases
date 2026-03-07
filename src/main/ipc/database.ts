import { ipcMain } from 'electron'
import { getDatabase, getNextEstimateNumber } from '../database'
import {
    validateEstimatePayload,
    validateTemplatePayload,
    validateClientPayload,
    validateId,
    validateStatus,
    validateListOptions,
    sanitizeSearchQuery
} from './validation'

export function registerEstimateHandlers(): void {
    const db = () => getDatabase()

    // ─── Create ───────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:create', (_event, payload: unknown) => {
        const validated = validateEstimatePayload(payload)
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
            ...validated
        })

        return database
            .prepare('SELECT * FROM estimates WHERE id = ?')
            .get(result.lastInsertRowid)
    })

    // ─── Get by ID ────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:get', (_event, id: unknown) => {
        const validId = validateId(id)
        return db().prepare('SELECT * FROM estimates WHERE id = ?').get(validId) ?? null
    })

    // ─── Update ───────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:update', (_event, id: unknown, payload: unknown) => {
        const validId = validateId(id)
        const validated = validateEstimatePayload(payload)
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
            id: validId,
            ...validated
        })

        return database.prepare('SELECT * FROM estimates WHERE id = ?').get(validId) ?? null
    })

    // ─── Delete ───────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:delete', (_event, id: unknown) => {
        const validId = validateId(id)
        db().prepare('DELETE FROM estimates WHERE id = ?').run(validId)
        return { success: true }
    })

    // ─── List (with optional filters) ────────────────────────────────────────
    ipcMain.handle('estimates:list', (_event, opts?: unknown) => {
        const database = db()
        const { status, limit, offset } = validateListOptions(opts)

        if (status) {
            return database
                .prepare(
                    'SELECT * FROM estimates WHERE status = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'
                )
                .all(status, limit, offset)
        }

        return database
            .prepare('SELECT * FROM estimates ORDER BY created_at DESC LIMIT ? OFFSET ?')
            .all(limit, offset)
    })

    // ─── Search ───────────────────────────────────────────────────────────────
    ipcMain.handle('estimates:search', (_event, query: unknown) => {
        const sanitized = sanitizeSearchQuery(query)
        if (!sanitized) return []
        const like = `%${sanitized}%`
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
    ipcMain.handle('estimates:updateStatus', (_event, id: unknown, status: unknown) => {
        const validId = validateId(id)
        const validStatus = validateStatus(status)
        db().prepare('UPDATE estimates SET status = ? WHERE id = ?').run(validStatus, validId)
        return db().prepare('SELECT * FROM estimates WHERE id = ?').get(validId) ?? null
    })

    // ─── Get templates ────────────────────────────────────────────────────────
    ipcMain.handle('templates:list', () => {
        return db().prepare('SELECT * FROM templates ORDER BY name').all()
    })

    ipcMain.handle('templates:save', (_event, payload: unknown) => {
        const validated = validateTemplatePayload(payload)
        const database = db()
        const stmt = database.prepare(
            'INSERT INTO templates (name, type, data_json) VALUES (@name, @type, @data_json)'
        )
        const result = stmt.run(validated)
        return database.prepare('SELECT * FROM templates WHERE id = ?').get(result.lastInsertRowid)
    })

    ipcMain.handle('templates:delete', (_event, id: unknown) => {
        const validId = validateId(id)
        db().prepare('DELETE FROM templates WHERE id = ?').run(validId)
        return { success: true }
    })

    // ─── Clients ─────────────────────────────────────────────────────────────────
    ipcMain.handle('clients:list', (_event, query?: unknown) => {
        const database = db()
        if (typeof query === 'string' && query.trim()) {
            const like = `%${sanitizeSearchQuery(query.trim())}%`
            return database.prepare('SELECT * FROM clients WHERE name LIKE ? ORDER BY name LIMIT 20').all(like)
        }
        return database.prepare('SELECT * FROM clients ORDER BY name LIMIT 100').all()
    })

    ipcMain.handle('clients:save', (_event, payload: unknown) => {
        const validated = validateClientPayload(payload)
        const database = db()
        const stmt = database.prepare(
            'INSERT INTO clients (name, phone, address, city, state, zip, country) VALUES (@name, @phone, @address, @city, @state, @zip, @country)'
        )
        const result = stmt.run(validated)
        return database.prepare('SELECT * FROM clients WHERE id = ?').get(result.lastInsertRowid)
    })

    ipcMain.handle('clients:delete', (_event, id: unknown) => {
        const validId = validateId(id)
        db().prepare('DELETE FROM clients WHERE id = ?').run(validId)
        return { success: true }
    })
}
