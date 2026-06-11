import ExcelJS from 'exceljs'
import type { WorkEntry, Worker } from '../types/worker'
import type { AppSettings } from '../types/settings'
import { formatCurrency } from './currency'
import { EXCEL } from './colors'
import i18n from '../i18n'

function buildT(lang: string) {
    const previous = i18n.language
    if (previous !== lang) i18n.changeLanguage(lang)
    return (key: string) => i18n.t(key) as string
}

export async function generatePayrollExcel(
    entries: WorkEntry[],
    workers: Worker[],
    settings: AppSettings,
    dateFrom: string,
    dateTo: string
): Promise<Uint8Array> {
    const lang = settings.language
    const curr = settings.currency
    const locale = lang === 'es' ? 'es-MX' : 'en-US'
    const t = buildT(lang)

    const { BRAND, DARK_BG, WORKER_BG, LIGHT_BG, WHITE_FG } = EXCEL

    const fmtDate = (iso: string) => {
        try { return new Date(iso + 'T12:00:00').toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }) }
        catch { return iso }
    }

    const wb = new ExcelJS.Workbook()
    wb.creator = settings.company.name
    wb.created = new Date()

    const ws = wb.addWorksheet(t('workers.payrollTitle'), {
        pageSetup: { orientation: 'portrait', fitToPage: true }
    })

    // ── Title ─────────────────────────────────────────────────────────────────
    ws.mergeCells('A1:F1')
    const titleCell = ws.getCell('A1')
    titleCell.value = `${settings.company.name} — ${t('workers.payrollTitle')}`
    titleCell.font = { size: 14, bold: true, color: { argb: BRAND } }
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
    ws.getRow(1).height = 32

    ws.mergeCells('A2:F2')
    const subCell = ws.getCell('A2')
    subCell.value = `${fmtDate(dateFrom)} – ${fmtDate(dateTo)}`
    subCell.font = { size: 11, bold: false }
    subCell.alignment = { horizontal: 'center' }
    ws.getRow(2).height = 20

    // ── Group by worker ────────────────────────────────────────────────────────
    const workerMap = new Map<number, Worker>()
    workers.forEach((w) => workerMap.set(w.id, w))

    const grouped = new Map<number, WorkEntry[]>()
    entries.forEach((e) => {
        if (!grouped.has(e.workerId)) grouped.set(e.workerId, [])
        grouped.get(e.workerId)!.push(e)
    })

    let currentRow = 4
    const colHeaders = [
        t('workers.entryDate'),
        t('workers.entryDescription'),
        t('workers.entryEstimateRef'),
        t('workers.entryPayMode'),
        t('workers.entryQty'),
        t('workers.entryPayRate'),
        t('workers.entryTotal')
    ]

    const numFmt = curr === 'MXN' ? '"$"#,##0.00" MXN"' : '"$"#,##0.00'

    for (const [wid, wEntries] of grouped.entries()) {
        const worker = workerMap.get(wid)
        const workerTotal = wEntries.reduce((s, e) => s + e.entryTotal, 0)

        // Worker header
        ws.mergeCells(`A${currentRow}:G${currentRow}`)
        const wHeaderCell = ws.getCell(`A${currentRow}`)
        wHeaderCell.value = `${worker?.name ?? wEntries[0]?.workerName ?? '—'}${worker?.role ? ` · ${worker.role}` : ''}`
        wHeaderCell.font = { bold: true, color: { argb: WHITE_FG }, size: 11 }
        wHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: WORKER_BG } }
        wHeaderCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
        ws.getRow(currentRow).height = 22
        currentRow++

        // Column headers
        const headerRow = ws.getRow(currentRow)
        colHeaders.forEach((h, i) => {
            const cell = headerRow.getCell(i + 1)
            cell.value = h
            cell.font = { bold: true, color: { argb: WHITE_FG }, size: 8 }
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_BG } }
            cell.alignment = { horizontal: i >= 4 ? 'right' : 'left', vertical: 'middle' }
        })
        headerRow.height = 18
        currentRow++

        // Entries
        wEntries.forEach((e, idx) => {
            const row = ws.getRow(currentRow)
            const isAlt = idx % 2 === 1
            const bgFill: ExcelJS.Fill = isAlt
                ? { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BG } }
                : { type: 'pattern', pattern: 'solid', fgColor: { argb: WHITE_FG } }

            const rowData = [
                fmtDate(e.entryDate),
                e.description || '—',
                e.estimateRef || '—',
                e.payMode === 'day' ? t('workers.perDay') : t('workers.perHour'),
                e.quantity,
                e.payRate,
                e.entryTotal
            ]
            rowData.forEach((val, ci) => {
                const cell = row.getCell(ci + 1)
                cell.value = val as ExcelJS.CellValue
                cell.fill = bgFill
                if (ci >= 4) {
                    if (ci >= 5) { cell.numFmt = numFmt }
                    cell.alignment = { horizontal: 'right' }
                }
            })
            row.height = 17
            currentRow++
        })

        // Worker subtotal
        const subRow = ws.getRow(currentRow)
        ws.mergeCells(`A${currentRow}:F${currentRow}`)
        subRow.getCell('A').value = t('workers.workerSubtotal')
        subRow.getCell('A').font = { bold: true }
        subRow.getCell('A').border = { top: { style: 'thin', color: { argb: BRAND } } }
        const subTotalCell = subRow.getCell(7)
        subTotalCell.value = workerTotal
        subTotalCell.numFmt = numFmt
        subTotalCell.font = { bold: true, color: { argb: BRAND } }
        subTotalCell.alignment = { horizontal: 'right' }
        subTotalCell.border = { top: { style: 'thin', color: { argb: BRAND } } }
        subRow.height = 20
        currentRow += 2  // spacer
    }

    // ── Grand total ────────────────────────────────────────────────────────────
    const grandTotal = entries.reduce((s, e) => s + e.entryTotal, 0)
    ws.mergeCells(`A${currentRow}:F${currentRow}`)
    const gtLabelCell = ws.getCell(`A${currentRow}`)
    gtLabelCell.value = t('workers.payrollGrandTotal')
    gtLabelCell.font = { bold: true, size: 12, color: { argb: WHITE_FG } }
    gtLabelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND } }
    gtLabelCell.alignment = { horizontal: 'right', vertical: 'middle' }
    const gtValueCell = ws.getCell(`G${currentRow}`)
    gtValueCell.value = grandTotal
    gtValueCell.numFmt = numFmt
    gtValueCell.font = { bold: true, size: 12, color: { argb: WHITE_FG } }
    gtValueCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND } }
    gtValueCell.alignment = { horizontal: 'right', vertical: 'middle' }
    ws.getRow(currentRow).height = 26
    currentRow += 2

    // ── Footer ─────────────────────────────────────────────────────────────────
    ws.mergeCells(`A${currentRow}:G${currentRow}`)
    ws.getRow(currentRow).getCell(1).value = `${t('ledger.generatedOn')} ${new Date().toLocaleDateString(locale)}`
    ws.getRow(currentRow).getCell(1).font = { size: 8, color: { argb: '9CA3AF' }, italic: true }

    // ── Column widths ──────────────────────────────────────────────────────────
    ws.getColumn(1).width = 14   // date
    ws.getColumn(2).width = 28   // description
    ws.getColumn(3).width = 14   // ref
    ws.getColumn(4).width = 12   // mode
    ws.getColumn(5).width = 8    // qty
    ws.getColumn(6).width = 14   // rate
    ws.getColumn(7).width = 16   // total

    const buffer = await wb.xlsx.writeBuffer()
    return new Uint8Array(buffer as ArrayBufferLike)
}
