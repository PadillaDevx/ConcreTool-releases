import type { Estimate, EstimateMeta, EstimateRow } from '../types/estimate'
import type { ClientRow } from '../store/clientsStore'
import type { Worker, WorkerRow, WorkEntry, WorkEntryRow } from '../types/worker'

/**
 * Single source of truth for mapping a raw SQLite row (snake_case) to the
 * camelCase `Estimate` used across the renderer.
 */
export function rowToEstimate(row: EstimateRow): Estimate {
    const data = JSON.parse(row.data_json || '{}') as Partial<Estimate>
    const fallbackMeta: EstimateMeta = {
        clientName: row.client_name,
        clientAddress: row.client_address,
        clientCity: '',
        clientState: '',
        clientZip: '',
        clientCountry: 'US',
        projectType: row.project_type as EstimateMeta['projectType'],
        date: row.created_at.split('T')[0],
        notes: row.notes
    }
    return {
        id: row.id,
        estimateNumber: row.estimate_number,
        meta: data.meta ?? fallbackMeta,
        serviceAreas: data.serviceAreas ?? [],
        status: row.status as Estimate['status'],
        currency: row.currency as Estimate['currency'],
        unitSystem: row.unit_system as Estimate['unitSystem'],
        taxPercent: data.taxPercent ?? 0,
        grandTotal: row.total_amount,
        createdAt: row.created_at,
        updatedAt: row.updated_at
    }
}

/**
 * Map a raw `clients` table row (already aligned with the camelCase
 * columns used in the DB) to a typed `ClientRow`. Centralised so callers
 * don't have to `as unknown as ClientRow`.
 */
export function rowToClient(row: any): ClientRow {
    return {
        id: Number(row.id),
        name: String(row.name ?? ''),
        phone: String(row.phone ?? ''),
        address: String(row.address ?? ''),
        city: String(row.city ?? ''),
        state: String(row.state ?? ''),
        zip: String(row.zip ?? ''),
        country: String(row.country ?? 'US'),
        created_at: String(row.created_at ?? new Date().toISOString())
    }
}

export function rowToWorkerSafe(row: any): Worker {
    return {
        id: Number(row.id),
        name: String(row.name ?? ''),
        phone: String(row.phone ?? ''),
        role: String(row.role ?? ''),
        defaultPayRate: Number(row.default_pay_rate ?? 0),
        defaultPayMode: (row.default_pay_mode === 'hour' ? 'hour' : 'day'),
        notes: String(row.notes ?? ''),
        createdAt: String(row.created_at ?? new Date().toISOString())
    }
}

export function rowToWorkEntrySafe(row: any): WorkEntry {
    const payRate = Number(row.pay_rate ?? 0)
    const quantity = Number(row.quantity ?? 1)
    return {
        id: Number(row.id),
        workerId: Number(row.worker_id),
        workerName: String(row.worker_name ?? ''),
        entryDate: String(row.entry_date ?? ''),
        description: String(row.description ?? ''),
        payRate,
        payMode: (row.pay_mode === 'hour' ? 'hour' : 'day'),
        quantity,
        estimateRef: String(row.estimate_ref ?? ''),
        entryTotal: payRate * quantity,
        createdAt: String(row.created_at ?? new Date().toISOString())
    }
}

