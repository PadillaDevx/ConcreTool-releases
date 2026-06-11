import { Document, Page, View, Text, StyleSheet, Image } from '@react-pdf/renderer'
import type { WorkEntry, Worker } from '../types/worker'
import type { AppSettings } from '../types/settings'
import { formatCurrency } from './currency'
import { BRAND_COLOR, DARK, DARK_GRAY, GRAY, LIGHT_BORDER, LIGHT_TEXT, SUBTLE_BG, LIGHT, WHITE } from './pdfColors'
import { t } from '../i18n'

const s = StyleSheet.create({
    page: { fontFamily: 'Helvetica', fontSize: 9, color: DARK, padding: 40, backgroundColor: WHITE },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
        borderBottomWidth: 2,
        borderBottomColor: BRAND_COLOR,
        paddingBottom: 14
    },
    logo: { width: 60, height: 45, objectFit: 'contain' },
    companyBlock: { alignItems: 'flex-end' },
    companyName: { fontSize: 13, fontFamily: 'Helvetica-Bold', color: BRAND_COLOR },
    companyDetail: { fontSize: 8, color: GRAY, marginTop: 2 },

    title: { fontSize: 16, fontFamily: 'Helvetica-Bold', textAlign: 'center', marginBottom: 4, color: DARK },
    subtitle: { fontSize: 10, textAlign: 'center', color: GRAY, marginBottom: 16 },

    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, gap: 8 },
    summaryBox: { flex: 1, backgroundColor: LIGHT, borderRadius: 4, padding: 10, alignItems: 'center' },
    summaryBoxAccent: { flex: 1, backgroundColor: BRAND_COLOR, borderRadius: 4, padding: 10, alignItems: 'center' },
    summaryLabel: { fontSize: 7, color: GRAY, textTransform: 'uppercase', letterSpacing: 0.5 },
    summaryLabelWhite: { fontSize: 7, color: WHITE, textTransform: 'uppercase', letterSpacing: 0.5, opacity: 0.8 },
    summaryValue: { fontSize: 14, fontFamily: 'Helvetica-Bold', marginTop: 2 },
    summaryValueWhite: { fontSize: 14, fontFamily: 'Helvetica-Bold', marginTop: 2, color: WHITE },

    workerSection: { marginBottom: 12 },
    workerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: DARK_GRAY,
        padding: '5 8',
        borderRadius: 3,
        marginBottom: 2
    },
    workerName: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: WHITE },
    workerRole: { fontSize: 8, color: LIGHT_TEXT, alignSelf: 'center' },

    tableHeader: { flexDirection: 'row', backgroundColor: GRAY, padding: '4 8' },
    tableRow: {
        flexDirection: 'row', padding: '3 8',
        borderBottomWidth: 0.5, borderBottomColor: LIGHT_BORDER
    },
    tableRowAlt: {
        flexDirection: 'row', padding: '3 8',
        backgroundColor: LIGHT, borderBottomWidth: 0.5, borderBottomColor: LIGHT_BORDER
    },
    colHeaderText: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: WHITE },
    colText: { fontSize: 8 },
    colRight: { textAlign: 'right' },

    colDate: { width: '14%' },
    colDesc: { width: '36%' },
    colMode: { width: '14%' },
    colQty: { width: '10%', textAlign: 'right' },
    colRate: { width: '12%', textAlign: 'right' },
    colTotal: { width: '14%', textAlign: 'right' },

    subtotalRow: {
        flexDirection: 'row', padding: '4 8',
        borderTopWidth: 1, borderTopColor: BRAND_COLOR,
        backgroundColor: SUBTLE_BG
    },
    subtotalLabel: { flex: 1, fontSize: 8, fontFamily: 'Helvetica-Bold' },
    subtotalValue: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: BRAND_COLOR, textAlign: 'right', width: '14%' },

    grandTotalRow: {
        flexDirection: 'row',
        backgroundColor: BRAND_COLOR,
        padding: '6 8',
        borderRadius: 3,
        marginTop: 6
    },
    grandTotalLabel: { flex: 1, fontSize: 10, fontFamily: 'Helvetica-Bold', color: WHITE },
    grandTotalValue: { fontSize: 12, fontFamily: 'Helvetica-Bold', color: WHITE },

    footer: {
        position: 'absolute', bottom: 24, left: 40, right: 40,
        borderTopWidth: 0.5, borderTopColor: LIGHT_BORDER, paddingTop: 8,
        flexDirection: 'row', justifyContent: 'space-between'
    },
    footerText: { fontSize: 7, color: GRAY },
    pageNum: { fontSize: 7, color: GRAY }
})

interface PayrollPDFProps {
    entries: WorkEntry[]
    workers: Worker[]
    settings: AppSettings
    dateFrom: string
    dateTo: string
    logoDataUrl?: string
}

export function PayrollPDF({ entries, workers, settings, dateFrom, dateTo, logoDataUrl }: PayrollPDFProps) {
    const lang = settings.language
    const curr = settings.currency
    const rate = settings.exchangeRate
    const company = settings.company
    const fmt = (n: number) => formatCurrency(n, curr, rate)
    const locale = lang === 'es' ? 'es-MX' : 'en-US'

    const fmtDate = (iso: string) => {
        try { return new Date(iso + 'T12:00:00').toLocaleDateString(locale, { month: 'short', day: 'numeric' }) }
        catch { return iso }
    }

    // Group by worker
    const workerMap = new Map<number, Worker>()
    workers.forEach((w) => workerMap.set(w.id, w))

    const grouped = new Map<number, WorkEntry[]>()
    entries.forEach((e) => {
        if (!grouped.has(e.workerId)) grouped.set(e.workerId, [])
        grouped.get(e.workerId)!.push(e)
    })

    const totalPayroll = entries.reduce((s, e) => s + e.entryTotal, 0)
    const workerCount = grouped.size

    const periodLabel = `${fmtDate(dateFrom)} – ${fmtDate(dateTo)}`

    return (
        <Document title={`${t('workers.payrollTitle')} ${periodLabel}`} author={company.name}>
            <Page size="LETTER" style={s.page}>
                {/* Header */}
                <View style={s.header}>
                    <View>
                        {(logoDataUrl ?? (company.logoPath?.startsWith('data:') ? company.logoPath : undefined)) ? (
                            <Image src={(logoDataUrl ?? company.logoPath) as string} style={s.logo} />
                        ) : (
                            <Text style={{ ...s.companyName, fontSize: 20 }}>C</Text>
                        )}
                    </View>
                    <View style={s.companyBlock}>
                        <Text style={s.companyName}>{company.name || 'ConcreTool'}</Text>
                        {company.phone ? <Text style={s.companyDetail}>{company.phone}</Text> : null}
                        {company.address ? <Text style={s.companyDetail}>{company.address}</Text> : null}
                    </View>
                </View>

                {/* Title */}
                <Text style={s.title}>{t('workers.payrollTitle')}</Text>
                <Text style={s.subtitle}>{periodLabel}</Text>

                {/* Summary */}
                <View style={s.summaryRow}>
                    <View style={s.summaryBox}>
                        <Text style={s.summaryLabel}>{t('workers.tabWorkers')}</Text>
                        <Text style={s.summaryValue}>{workerCount}</Text>
                    </View>
                    <View style={s.summaryBox}>
                        <Text style={s.summaryLabel}>{t('workers.tabLog')}</Text>
                        <Text style={s.summaryValue}>{entries.length}</Text>
                    </View>
                    <View style={s.summaryBoxAccent}>
                        <Text style={s.summaryLabelWhite}>{t('workers.payrollGrandTotal')}</Text>
                        <Text style={s.summaryValueWhite}>{fmt(totalPayroll)}</Text>
                    </View>
                </View>

                {/* Per-worker sections */}
                {Array.from(grouped.entries()).map(([wid, wEntries]) => {
                    const worker = workerMap.get(wid)
                    const workerTotal = wEntries.reduce((s, e) => s + e.entryTotal, 0)
                    return (
                        <View key={wid} style={s.workerSection} wrap={false}>
                            <View style={s.workerHeader}>
                                <Text style={s.workerName}>{worker?.name ?? wEntries[0]?.workerName ?? '—'}</Text>
                                {worker?.role ? <Text style={s.workerRole}>{worker.role}</Text> : null}
                            </View>
                            <View style={s.tableHeader}>
                                <Text style={[s.colHeaderText, s.colDate]}>{t('workers.entryDate')}</Text>
                                <Text style={[s.colHeaderText, s.colDesc]}>{t('workers.entryDescription')}</Text>
                                <Text style={[s.colHeaderText, s.colMode]}>{t('workers.entryPayMode')}</Text>
                                <Text style={[s.colHeaderText, s.colQty]}>{t('workers.entryQty')}</Text>
                                <Text style={[s.colHeaderText, s.colRate]}>{t('workers.entryPayRate')}</Text>
                                <Text style={[s.colHeaderText, s.colTotal]}>{t('workers.entryTotal')}</Text>
                            </View>
                            {wEntries.map((e, i) => (
                                <View key={e.id} style={i % 2 === 0 ? s.tableRow : s.tableRowAlt}>
                                    <Text style={[s.colText, s.colDate]}>{fmtDate(e.entryDate)}</Text>
                                    <Text style={[s.colText, s.colDesc]}>{e.description || (e.estimateRef ? `Ref: ${e.estimateRef}` : '—')}</Text>
                                    <Text style={[s.colText, s.colMode]}>{e.payMode === 'day' ? t('workers.perDay') : t('workers.perHour')}</Text>
                                    <Text style={[s.colText, s.colQty]}>{e.quantity}</Text>
                                    <Text style={[s.colText, s.colRate]}>{fmt(e.payRate)}</Text>
                                    <Text style={[s.colText, s.colTotal]}>{fmt(e.entryTotal)}</Text>
                                </View>
                            ))}
                            <View style={s.subtotalRow}>
                                <Text style={s.subtotalLabel}>{t('workers.workerSubtotal')}</Text>
                                <Text style={s.subtotalValue}>{fmt(workerTotal)}</Text>
                            </View>
                        </View>
                    )
                })}

                {/* Grand total */}
                <View style={s.grandTotalRow}>
                    <Text style={s.grandTotalLabel}>{t('workers.payrollGrandTotal')}</Text>
                    <Text style={s.grandTotalValue}>{fmt(totalPayroll)}</Text>
                </View>

                {/* Footer */}
                <View style={s.footer} fixed>
                    <Text style={s.footerText}>
                        {t('ledger.generatedOn')} {new Date().toLocaleDateString(locale)}
                    </Text>
                    <Text style={s.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
                </View>
            </Page>
        </Document>
    )
}
