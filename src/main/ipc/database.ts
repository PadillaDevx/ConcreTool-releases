import { ipcMain } from 'electron'
import { getDatabase, getNextEstimateNumber } from '../database'
import {
    validateEstimatePayload,
    validateTemplatePayload,
    validateClientPayload,
    validateWorkerPayload,
    validateWorkEntryPayload,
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
    })

    ipcMain.handle('clients:update', (_event, id: unknown, payload: unknown) => {
        const validId = validateId(id)
        const validated = validateClientPayload(payload)
        const database = db()
        database.prepare(
            `UPDATE clients SET name=@name, phone=@phone, address=@address, city=@city,
             state=@state, zip=@zip, country=@country WHERE id=@id`
        ).run({ ...validated, id: validId })
        return database.prepare('SELECT * FROM clients WHERE id = ?').get(validId)
    })

    // ─── Workers ──────────────────────────────────────────────────────────────────
    ipcMain.handle('workers:list', (_event, query?: unknown) => {
        const database = db()
        if (typeof query === 'string' && query.trim()) {
            const like = `%${sanitizeSearchQuery(query.trim())}%`
            return database.prepare('SELECT * FROM workers WHERE name LIKE ? ORDER BY name LIMIT 100').all(like)
        }
        return database.prepare('SELECT * FROM workers ORDER BY name').all()
    })

    ipcMain.handle('workers:save', (_event, payload: unknown) => {
        const validated = validateWorkerPayload(payload)
        const database = db()
        const result = database.prepare(
            `INSERT INTO workers (name, phone, role, default_pay_rate, default_pay_mode, notes)
             VALUES (@name, @phone, @role, @default_pay_rate, @default_pay_mode, @notes)`
        ).run(validated)
        return database.prepare('SELECT * FROM workers WHERE id = ?').get(result.lastInsertRowid)
    })

    ipcMain.handle('workers:update', (_event, id: unknown, payload: unknown) => {
        const validId = validateId(id)
        const validated = validateWorkerPayload(payload)
        const database = db()
        database.prepare(
            `UPDATE workers SET name=@name, phone=@phone, role=@role,
             default_pay_rate=@default_pay_rate, default_pay_mode=@default_pay_mode, notes=@notes
             WHERE id=@id`
        ).run({ ...validated, id: validId })
        return database.prepare('SELECT * FROM workers WHERE id = ?').get(validId)
    })

    ipcMain.handle('workers:delete', (_event, id: unknown) => {
        const validId = validateId(id)
        db().prepare('DELETE FROM workers WHERE id = ?').run(validId)
    })

    // ─── Work Entries ─────────────────────────────────────────────────────────────
    ipcMain.handle('workEntries:list', (_event, opts?: unknown) => {
        const database = db()
        const o = (opts && typeof opts === 'object' ? opts : {}) as Record<string, unknown>
        const conditions: string[] = []
        const params: unknown[] = []
        if (typeof o.workerId === 'number' && o.workerId > 0) {
            conditions.push('we.worker_id = ?')
            params.push(o.workerId)
        }
        if (typeof o.dateFrom === 'string' && o.dateFrom) {
            conditions.push('we.entry_date >= ?')
            params.push(o.dateFrom)
        }
        if (typeof o.dateTo === 'string' && o.dateTo) {
            conditions.push('we.entry_date <= ?')
            params.push(o.dateTo)
        }
        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
        return database.prepare(
            `SELECT we.*, w.name as worker_name FROM work_entries we
             JOIN workers w ON we.worker_id = w.id
             ${where}
             ORDER BY we.entry_date DESC, we.id DESC`
        ).all(...params)
    })

    ipcMain.handle('workEntries:save', (_event, payload: unknown) => {
        const validated = validateWorkEntryPayload(payload)
        const database = db()
        const result = database.prepare(
            `INSERT INTO work_entries (worker_id, entry_date, description, pay_rate, pay_mode, quantity, estimate_ref)
             VALUES (@worker_id, @entry_date, @description, @pay_rate, @pay_mode, @quantity, @estimate_ref)`
        ).run(validated)
        return database.prepare(
            `SELECT we.*, w.name as worker_name FROM work_entries we
             JOIN workers w ON we.worker_id = w.id WHERE we.id = ?`
        ).get(result.lastInsertRowid)
    })

    ipcMain.handle('workEntries:update', (_event, id: unknown, payload: unknown) => {
        const validId = validateId(id)
        const validated = validateWorkEntryPayload(payload)
        const database = db()
        database.prepare(
            `UPDATE work_entries SET worker_id=@worker_id, entry_date=@entry_date,
             description=@description, pay_rate=@pay_rate, pay_mode=@pay_mode,
             quantity=@quantity, estimate_ref=@estimate_ref WHERE id=@id`
        ).run({ ...validated, id: validId })
        return database.prepare(
            `SELECT we.*, w.name as worker_name FROM work_entries we
             JOIN workers w ON we.worker_id = w.id WHERE we.id = ?`
        ).get(validId)
    })

    ipcMain.handle('workEntries:delete', (_event, id: unknown) => {
        const validId = validateId(id)
        db().prepare('DELETE FROM work_entries WHERE id = ?').run(validId)
    })
}
