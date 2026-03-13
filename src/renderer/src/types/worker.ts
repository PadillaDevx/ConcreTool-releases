export type PayMode = 'day' | 'hour'

export interface Worker {
    id: number
    name: string
    phone: string
    role: string
    defaultPayRate: number
    defaultPayMode: PayMode
    notes: string
    createdAt: string
}

export interface WorkEntry {
    id: number
    workerId: number
    workerName: string
    entryDate: string
    description: string
    payRate: number
    payMode: PayMode
    quantity: number
    estimateRef: string
    entryTotal: number   // computed: payRate * quantity
    createdAt: string
}

/** Raw row shape returned by the main process (snake_case). */
export interface WorkerRow {
    id: number
    name: string
    phone: string
    role: string
    default_pay_rate: number
    default_pay_mode: PayMode
    notes: string
    created_at: string
}

export interface WorkEntryRow {
    id: number
    worker_id: number
    worker_name: string
    entry_date: string
    description: string
    pay_rate: number
    pay_mode: PayMode
    quantity: number
    estimate_ref: string
    created_at: string
}

export function rowToWorker(r: WorkerRow): Worker {
    return {
        id: r.id,
        name: r.name,
        phone: r.phone ?? '',
        role: r.role ?? '',
        defaultPayRate: r.default_pay_rate ?? 0,
        defaultPayMode: r.default_pay_mode ?? 'day',
        notes: r.notes ?? '',
        createdAt: r.created_at
    }
}

export function rowToWorkEntry(r: WorkEntryRow): WorkEntry {
    const payRate = r.pay_rate ?? 0
    const quantity = r.quantity ?? 1
    return {
        id: r.id,
        workerId: r.worker_id,
        workerName: r.worker_name ?? '',
        entryDate: r.entry_date,
        description: r.description ?? '',
        payRate,
        payMode: r.pay_mode ?? 'day',
        quantity,
        estimateRef: r.estimate_ref ?? '',
        entryTotal: payRate * quantity,
        createdAt: r.created_at
    }
}
