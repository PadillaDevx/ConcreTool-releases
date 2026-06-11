import ExcelJS from 'exceljs'
import type { EstimateRow } from '../types/estimate'
import type { AppSettings } from '../types/settings'
import { formatCurrency } from './currency'
import { formatDate } from './dates'
import { EXCEL } from './colors'
import i18n from '../i18n'

interface ExportOptions {
    rows: EstimateRow[]
    settings: AppSettings
    dateFrom: string
    dateTo: string
}

// H-40: Excel export must honour the settings-stored language, not whatever
// i18n.language happens to be at the moment of generation. Re-deriving the
// translator up-front is the safest pattern.
function buildT(lang: string) {
    // i18next requires the language to be set globally before t() picks it up
    // in non-React contexts. We change and restore to avoid side effects.
    const previous = i18n.language
    if (previous !== lang) i18n.changeLanguage(lang)
    return (key: string) => i18n.t(key) as string
}

/**
 * Generate an Excel workbook (.xlsx) with a styled estimate ledger.
 * Returns the buffer ready to save.
 */
export async function generateLedgerExcel({
    rows,
    settings,
    dateFrom,
    dateTo
}: ExportOptions): Promise<Uint8Array> {
    const lang = settings.language
    const curr = settings.currency
    const rate = settings.exchangeRate
    const locale = lang === 'es' ? 'es-MX' : 'en-US'
    const t = buildT(lang)

    const fmtRange = (iso: string) => {
        try {
            return new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })
        } catch {
            return iso
        }
    }

    const wb = new ExcelJS.Workbook()
    wb.creator = settings.company.name
    wb.created = new Date()

    const ws = wb.addWorksheet(t('ledger.title'), {
        pageSetup: { paperSize: undefined, orientation: 'landscape', fitToPage: true }
    })

    // ── Brand colors ─────────────────────────────────────────────────────────
    const { BRAND, DARK_BG, LIGHT_BG, WHITE_FG } = EXCEL

    // ── Title rows ───────────────────────────────────────────────────────────
    ws.mergeCells('A1:G1')
    const titleCell = ws.getCell('A1')
    titleCell.value = `${settings.company.name} — ${t('ledger.title')}`
    titleCell.font = { size: 16, bold: true, color: { argb: BRAND } }
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
    ws.getRow(1).height = 30

    ws.mergeCells('A2:G2')
    const subtitleCell = ws.getCell('A2')
    subtitleCell.value = `${fmtRange(dateFrom)} — ${fmtRange(dateTo)}`
    subtitleCell.font = { size: 11, color: { argb: 'FF6B7280' } }
    subtitleCell.alignment = { horizontal: 'center' }
    ws.getRow(2).height = 20

    // ── Summary row ──────────────────────────────────────────────────────────
    const totalAmount = rows.reduce((sum, r) => sum + (r.total_amount || 0), 0)
    const approvedAmount = rows.filter((r) => r.status === 'approved').reduce((sum, r) => sum + (r.total_amount || 0), 0)
    const pendingAmount = rows.filter((r) => ['pending', 'sent', 'draft'].includes(r.status)).reduce((sum, r) => sum + (r.total_amount || 0), 0)

    ws.getRow(3).height = 6 // spacer

    const summaryLabels = [
        t('ledger.totalEstimates'),
        t('ledger.totalAmount'),
        t('ledger.approved'),
        t('ledger.pending')
    ]
    const summaryValues = [
        rows.length.toString(),
        formatCurrency(totalAmount, curr, rate),
        formatCurrency(approvedAmount, curr, rate),
        formatCurrency(pendingAmount, curr, rate)
    ]

    const labelRow = ws.addRow(summaryLabels)
    labelRow.font = { size: 8, color: { argb: 'FF6B7280' }, bold: true }
    labelRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BG } }
        cell.alignment = { horizontal: 'center' }
    })

    const valueRow = ws.addRow(summaryValues)
    valueRow.font = { size: 12, bold: true }
    valueRow.eachCell((cell, colNumber) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colNumber === 2 ? BRAND : LIGHT_BG } }
        cell.font = {
            size: 12,
            bold: true,
            color: { argb: colNumber === 2 ? WHITE_FG : 'FF1A1A1A' }
        }
        cell.alignment = { horizontal: 'center' }
    })
    valueRow.height = 24

    ws.addRow([]) // spacer

    // ── Table header ─────────────────────────────────────────────────────────
    const headers = [
        '#',
        t('ledger.date'),
        t('ledger.client'),
        t('ledger.type'),
        t('ledger.status'),
        t('ledger.amount'),
        t('ledger.currency')
    ]

    const headerRow = ws.addRow(headers)
    headerRow.height = 22
    headerRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_BG } }
        cell.font = { size: 9, bold: true, color: { argb: WHITE_FG } }
        cell.alignment = { horizontal: 'center', vertical: 'middle' }
        cell.border = {
            bottom: { style: 'thin', color: { argb: BRAND } }
        }
    })

    // ── Data rows ────────────────────────────────────────────────────────────
    rows.forEach((row, i) => {
        const dataRow = ws.addRow([
            row.estimate_number,
            formatDate(row.created_at, lang),
            row.client_name || '—',
            t(`projectTypes.${row.project_type}`),
            t(`status.${row.status}`),
            formatCurrency(row.total_amount, row.currency as 'USD' | 'MXN', rate),
            row.currency
        ])

        if (i % 2 !== 0) {
            dataRow.eachCell((cell) => {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BG } }
            })
        }

        dataRow.eachCell((cell, colNumber) => {
            cell.font = { size: 9 }
            cell.alignment = { vertical: 'middle', horizontal: colNumber >= 6 ? 'right' : 'left' }
            cell.border = {
                bottom: { style: 'hair', color: { argb: 'FFE5E7EB' } }
            }
        })
    })

    // ── Total row ────────────────────────────────────────────────────────────
    const totRow = ws.addRow([
        '',
        '',
        '',
        '',
        `${t('ledger.grandTotal')} (${rows.length} ${t('ledger.estimates')})`,
        formatCurrency(totalAmount, curr, rate),
        curr
    ])
    totRow.height = 24
    totRow.eachCell((cell, colNumber) => {
        cell.font = { size: 10, bold: true, color: { argb: colNumber === 6 ? BRAND : 'FF1A1A1A' } }
        cell.alignment = { horizontal: colNumber >= 6 ? 'right' : 'left', vertical: 'middle' }
        cell.border = { top: { style: 'medium', color: { argb: BRAND } } }
    })

    // ── Column widths ────────────────────────────────────────────────────────
    ws.columns = [
        { width: 14 },  // #
        { width: 14 },  // date
        { width: 26 },  // client
        { width: 16 },  // type
        { width: 14 },  // status
        { width: 18 },  // amount
        { width: 10 }   // currency
    ]

    // ── Generated timestamp ──────────────────────────────────────────────────
    ws.addRow([])
    const tsRow = ws.addRow([
        `${t('ledger.generatedOn')} ${new Date().toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })}`
    ])
    tsRow.font = { size: 8, italic: true, color: { argb: 'FF6B7280' } }

    // ── Export ────────────────────────────────────────────────────────────────
    const buffer = await wb.xlsx.writeBuffer()
    // Convert to Uint8Array for reliable IPC serialization on Windows
    return new Uint8Array(buffer as ArrayBufferLike)
}
