import ExcelJS from 'exceljs'
import type { EstimateRow } from '../types/estimate'
import type { ClientRow } from '../store/clientsStore'
import type { AppSettings } from '../types/settings'
import { formatCurrency } from './currency'
import { formatDate } from './dates'
import { EXCEL } from './colors'
import i18n from '../i18n'

function buildT(lang: string) {
    const previous = i18n.language
    if (previous !== lang) i18n.changeLanguage(lang)
    return (key: string) => i18n.t(key) as string
}

export async function generateClientExcel(
    client: ClientRow,
    estimates: EstimateRow[],
    settings: AppSettings
): Promise<Uint8Array> {
    const lang = settings.language
    const t = buildT(lang)
    const curr = settings.currency
    const rate = settings.exchangeRate

    const { BRAND, DARK_BG, LIGHT_BG, WHITE_FG } = EXCEL

    const wb = new ExcelJS.Workbook()
    wb.creator = settings.company.name
    wb.created = new Date()

    const ws = wb.addWorksheet(t('clients.history'), {
        pageSetup: { orientation: 'portrait', fitToPage: true }
    })

    // ── Title ────────────────────────────────────────────────────────────────
    ws.mergeCells('A1:E1')
    const titleCell = ws.getCell('A1')
    titleCell.value = `${settings.company.name} — ${t('clients.history')}`
    titleCell.font = { size: 14, bold: true, color: { argb: BRAND } }
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
    ws.getRow(1).height = 32

    ws.mergeCells('A2:E2')
    const subtitleCell = ws.getCell('A2')
    subtitleCell.value = client.name
    subtitleCell.font = { size: 12, bold: true }
    subtitleCell.alignment = { horizontal: 'center' }
    ws.getRow(2).height = 22

    // ── Client info ──────────────────────────────────────────────────────────
    const infoRowStart = 4
    const infoData: [string, string][] = [
        [t('clients.phone'), client.phone || '—'],
        [t('clients.address'), [client.address, client.city, client.state].filter(Boolean).join(', ') || '—'],
    ]
    if (client.country) infoData.push([t('clients.country'), client.country])

    infoData.forEach(([label, value], idx) => {
        const row = ws.getRow(infoRowStart + idx)
        row.getCell('A').value = label
        row.getCell('A').font = { bold: true, color: { argb: '666666' } }
        row.getCell('B').value = value
        ws.mergeCells(`B${infoRowStart + idx}:E${infoRowStart + idx}`)
        row.height = 18
    })

    const tableStart = infoRowStart + infoData.length + 2

    // ── Table header ─────────────────────────────────────────────────────────
    const headers = [
        t('common.date'),
        t('estimate.number'),
        t('client.projectType'),
        t('common.status'),
        t('common.total')
    ]
    const headerRow = ws.getRow(tableStart)
    headers.forEach((h, i) => {
        const cell = headerRow.getCell(i + 1)
        cell.value = h
        cell.font = { bold: true, color: { argb: WHITE_FG } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_BG } }
        cell.alignment = { horizontal: i === 4 ? 'right' : 'left', vertical: 'middle' }
        cell.border = { bottom: { style: 'thin', color: { argb: BRAND } } }
    })
    headerRow.height = 22

    // ── Data rows ─────────────────────────────────────────────────────────────
    estimates.forEach((est, idx) => {
        const row = ws.getRow(tableStart + 1 + idx)
        const isAlt = idx % 2 === 1
        const bgFill: ExcelJS.Fill = isAlt
            ? { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BG } }
            : { type: 'pattern', pattern: 'solid', fgColor: { argb: WHITE_FG } }

        const cellData = [
            formatDate(est.created_at, lang),
            est.estimate_number,
            est.project_type ? t(`projectTypes.${est.project_type}`) : '—',
            est.status ? t(`status.${est.status}`) : '—',
            est.total_amount || 0
        ]
        cellData.forEach((val, ci) => {
            const cell = row.getCell(ci + 1)
            cell.value = val
            cell.fill = bgFill
            if (ci === 4) {
                cell.numFmt = curr === 'MXN' ? '"$"#,##0.00" MXN"' : '"$"#,##0.00'
                cell.alignment = { horizontal: 'right' }
            }
        })
        row.height = 18
    })

    // ── Total row ─────────────────────────────────────────────────────────────
    const grandTotal = estimates.reduce((s, r) => s + (r.total_amount || 0), 0)
    const totalRowNum = tableStart + 1 + estimates.length
    const totalRow = ws.getRow(totalRowNum)
    const totalCell = totalRow.getCell(1)
    ws.mergeCells(`A${totalRowNum}:D${totalRowNum}`)
    totalCell.value = t('ledger.grandTotal')
    totalCell.font = { bold: true }
    totalCell.border = { top: { style: 'medium', color: { argb: BRAND } } }
    const totalAmountCell = totalRow.getCell(5)
    totalAmountCell.value = grandTotal
    totalAmountCell.numFmt = curr === 'MXN' ? '"$"#,##0.00" MXN"' : '"$"#,##0.00'
    totalAmountCell.font = { bold: true, color: { argb: BRAND } }
    totalAmountCell.alignment = { horizontal: 'right' }
    totalAmountCell.border = { top: { style: 'medium', color: { argb: BRAND } } }
    totalRow.height = 22

    // ── Footer ────────────────────────────────────────────────────────────────
    const footerRowNum = totalRowNum + 2
    const footerRow = ws.getRow(footerRowNum)
    ws.mergeCells(`A${footerRowNum}:E${footerRowNum}`)
    footerRow.getCell(1).value = `${t('ledger.generatedOn')} ${new Date().toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US')}`
    footerRow.getCell(1).font = { size: 8, color: { argb: '9CA3AF' }, italic: true }

    // ── Column widths ─────────────────────────────────────────────────────────
    ws.getColumn(1).width = 14
    ws.getColumn(2).width = 16
    ws.getColumn(3).width = 22
    ws.getColumn(4).width = 14
    ws.getColumn(5).width = 18

    const buffer = await wb.xlsx.writeBuffer()
    return new Uint8Array(buffer as ArrayBufferLike)
}
