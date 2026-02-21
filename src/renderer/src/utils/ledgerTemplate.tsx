import React from 'react'
import {
    Document,
    Page,
    View,
    Text,
    StyleSheet,
    Image
} from '@react-pdf/renderer'
import type { EstimateRow } from '../types/estimate'
import type { AppSettings } from '../types/settings'
import { formatCurrency } from './currency'
import { formatDate } from './dates'
import { BRAND_COLOR, DARK, GRAY, LIGHT, WHITE } from './pdfColors'
import i18n from '../i18n'

// ── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
    page: { fontFamily: 'Helvetica', fontSize: 9, color: DARK, padding: 40, backgroundColor: WHITE },

    // Header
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

    // Title
    title: {
        fontSize: 16,
        fontFamily: 'Helvetica-Bold',
        textAlign: 'center',
        marginBottom: 6,
        color: DARK
    },
    subtitle: {
        fontSize: 10,
        textAlign: 'center',
        color: GRAY,
        marginBottom: 16
    },

    // Summary boxes
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
        gap: 8
    },
    summaryBox: {
        flex: 1,
        backgroundColor: LIGHT,
        borderRadius: 4,
        padding: 10,
        alignItems: 'center'
    },
    summaryBoxAccent: {
        flex: 1,
        backgroundColor: BRAND_COLOR,
        borderRadius: 4,
        padding: 10,
        alignItems: 'center'
    },
    summaryLabel: { fontSize: 7, color: GRAY, textTransform: 'uppercase', letterSpacing: 0.5 },
    summaryLabelWhite: { fontSize: 7, color: WHITE, textTransform: 'uppercase', letterSpacing: 0.5, opacity: 0.8 },
    summaryValue: { fontSize: 14, fontFamily: 'Helvetica-Bold', marginTop: 2 },
    summaryValueWhite: { fontSize: 14, fontFamily: 'Helvetica-Bold', marginTop: 2, color: WHITE },

    // Table
    table: { marginBottom: 10 },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: DARK,
        padding: '5 8',
        borderRadius: 3
    },
    tableRow: {
        flexDirection: 'row',
        padding: '4 8',
        borderBottomWidth: 0.5,
        borderBottomColor: '#e5e7eb'
    },
    tableRowAlt: {
        flexDirection: 'row',
        padding: '4 8',
        backgroundColor: LIGHT,
        borderBottomWidth: 0.5,
        borderBottomColor: '#e5e7eb'
    },
    colHeaderText: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: WHITE },
    colText: { fontSize: 8 },
    colRight: { textAlign: 'right' },

    // Column widths
    colNum: { width: '12%' },
    colDate: { width: '12%' },
    colClient: { width: '22%' },
    colType: { width: '14%' },
    colStatus: { width: '14%' },
    colAmount: { width: '16%' },
    colCurrency: { width: '10%' },

    // Totals row
    totalRow: {
        flexDirection: 'row',
        padding: '6 8',
        borderTopWidth: 2,
        borderTopColor: BRAND_COLOR,
        marginTop: 2
    },
    totalLabel: { fontSize: 9, fontFamily: 'Helvetica-Bold' },
    totalValue: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: BRAND_COLOR },

    // Footer
    footer: {
        position: 'absolute',
        bottom: 24,
        left: 40,
        right: 40,
        borderTopWidth: 0.5,
        borderTopColor: '#e5e7eb',
        paddingTop: 8,
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    footerText: { fontSize: 7, color: GRAY },
    pageNum: { fontSize: 7, color: GRAY }
})

// ── Helpers ──────────────────────────────────────────────────────────────────
function t(key: string): string {
    return i18n.t(key) as string
}

// ── Component ────────────────────────────────────────────────────────────────
interface LedgerPDFProps {
    rows: EstimateRow[]
    settings: AppSettings
    dateFrom: string
    dateTo: string
}

export function LedgerPDF({ rows, settings, dateFrom, dateTo }: LedgerPDFProps) {
    const lang = settings.language
    const curr = settings.currency
    const rate = settings.exchangeRate
    const company = settings.company

    const locale = lang === 'es' ? 'es-MX' : 'en-US'
    const fmtDate = (d: string) => formatDate(d, lang)

    const fmtRange = (iso: string) => {
        try {
            return new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })
        } catch {
            return iso
        }
    }

    // Stats
    const totalAmount = rows.reduce((sum, r) => sum + (r.total_amount || 0), 0)
    const approvedRows = rows.filter((r) => r.status === 'approved')
    const approvedAmount = approvedRows.reduce((sum, r) => sum + (r.total_amount || 0), 0)
    const pendingRows = rows.filter((r) => r.status === 'pending' || r.status === 'sent' || r.status === 'draft')
    const pendingAmount = pendingRows.reduce((sum, r) => sum + (r.total_amount || 0), 0)

    const fmt = (amount: number) => formatCurrency(amount, curr, rate)

    return (
        <Document
            title={`${t('ledger.title')} — ${fmtRange(dateFrom)} - ${fmtRange(dateTo)}`}
            author={company.name}
            creator="ConcreTool"
        >
            <Page size="LETTER" style={s.page} wrap>
                {/* Header */}
                <View style={s.header} fixed>
                    <View>
                        {company.logoPath ? (
                            <Image src={company.logoPath} style={s.logo} />
                        ) : (
                            <View style={{ width: 60 }}>
                                <Text style={{ fontSize: 12, fontFamily: 'Helvetica-Bold', color: BRAND_COLOR }}>
                                    {company.name.split(' ')[0]}
                                </Text>
                            </View>
                        )}
                    </View>
                    <View style={s.companyBlock}>
                        <Text style={s.companyName}>{company.name}</Text>
                        {company.phone && <Text style={s.companyDetail}>{company.phone}</Text>}
                        {company.address && <Text style={s.companyDetail}>{company.address}</Text>}
                    </View>
                </View>

                {/* Title */}
                <Text style={s.title}>{t('ledger.title')}</Text>
                <Text style={s.subtitle}>
                    {fmtRange(dateFrom)} — {fmtRange(dateTo)}
                </Text>

                {/* Summary */}
                <View style={s.summaryRow}>
                    <View style={s.summaryBox}>
                        <Text style={s.summaryLabel}>{t('ledger.totalEstimates')}</Text>
                        <Text style={s.summaryValue}>{rows.length}</Text>
                    </View>
                    <View style={s.summaryBoxAccent}>
                        <Text style={s.summaryLabelWhite}>{t('ledger.totalAmount')}</Text>
                        <Text style={s.summaryValueWhite}>{fmt(totalAmount)}</Text>
                    </View>
                    <View style={s.summaryBox}>
                        <Text style={s.summaryLabel}>{t('ledger.approved')}</Text>
                        <Text style={s.summaryValue}>{fmt(approvedAmount)}</Text>
                    </View>
                    <View style={s.summaryBox}>
                        <Text style={s.summaryLabel}>{t('ledger.pending')}</Text>
                        <Text style={s.summaryValue}>{fmt(pendingAmount)}</Text>
                    </View>
                </View>

                {/* Table */}
                <View style={s.table}>
                    {/* Header */}
                    <View style={s.tableHeader}>
                        <Text style={[s.colHeaderText, s.colNum]}>#</Text>
                        <Text style={[s.colHeaderText, s.colDate]}>{t('ledger.date')}</Text>
                        <Text style={[s.colHeaderText, s.colClient]}>{t('ledger.client')}</Text>
                        <Text style={[s.colHeaderText, s.colType]}>{t('ledger.type')}</Text>
                        <Text style={[s.colHeaderText, s.colStatus]}>{t('ledger.status')}</Text>
                        <Text style={[s.colHeaderText, s.colAmount, s.colRight]}>{t('ledger.amount')}</Text>
                        <Text style={[s.colHeaderText, s.colCurrency, s.colRight]}>{t('ledger.currency')}</Text>
                    </View>

                    {/* Rows */}
                    {rows.map((row, i) => (
                        <View key={row.id} style={i % 2 === 0 ? s.tableRow : s.tableRowAlt} wrap={false}>
                            <Text style={[s.colText, s.colNum]}>{row.estimate_number}</Text>
                            <Text style={[s.colText, s.colDate]}>{fmtDate(row.created_at)}</Text>
                            <Text style={[s.colText, s.colClient]}>{row.client_name || '—'}</Text>
                            <Text style={[s.colText, s.colType]}>{t(`projectTypes.${row.project_type}`)}</Text>
                            <Text style={[s.colText, s.colStatus]}>{t(`status.${row.status}`)}</Text>
                            <Text style={[s.colText, s.colAmount, s.colRight]}>
                                {formatCurrency(row.total_amount, row.currency as 'USD' | 'MXN', rate)}
                            </Text>
                            <Text style={[s.colText, s.colCurrency, s.colRight]}>{row.currency}</Text>
                        </View>
                    ))}

                    {/* Total */}
                    <View style={s.totalRow}>
                        <Text style={[s.totalLabel, { width: '74%' }]}>
                            {t('ledger.grandTotal')} ({rows.length} {t('ledger.estimates')})
                        </Text>
                        <Text style={[s.totalValue, { width: '16%' }, s.colRight]}>{fmt(totalAmount)}</Text>
                        <Text style={[s.colText, { width: '10%' }, s.colRight]}>{curr}</Text>
                    </View>
                </View>

                {/* Footer */}
                <View style={s.footer} fixed>
                    <Text style={s.footerText}>
                        {company.name} • {t('ledger.generatedOn')}{' '}
                        {new Date().toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })}
                    </Text>
                    <Text
                        style={s.pageNum}
                        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
                    />
                </View>
            </Page>
        </Document>
    )
}
