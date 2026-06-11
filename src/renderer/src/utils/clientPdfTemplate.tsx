import { Document, Page, View, Text, StyleSheet, Image } from '@react-pdf/renderer'
import type { EstimateRow } from '../types/estimate'
import type { ClientRow } from '../store/clientsStore'
import type { AppSettings } from '../types/settings'
import { formatCurrency } from './currency'
import { formatDate } from './dates'
import { BRAND_COLOR, DARK, GRAY, LIGHT_BORDER, LIGHT, WHITE } from './pdfColors'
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

    infoBox: { backgroundColor: LIGHT, borderRadius: 4, padding: 12, marginBottom: 16 },
    infoRow: { flexDirection: 'row', marginBottom: 4 },
    infoLabel: { width: '28%', fontSize: 8, fontFamily: 'Helvetica-Bold', color: GRAY },
    infoValue: { flex: 1, fontSize: 8 },

    table: { marginBottom: 10 },
    tableHeader: { flexDirection: 'row', backgroundColor: DARK, padding: '5 8', borderRadius: 3 },
    tableRow: {
        flexDirection: 'row', padding: '4 8',
        borderBottomWidth: 0.5, borderBottomColor: LIGHT_BORDER
    },
    tableRowAlt: {
        flexDirection: 'row', padding: '4 8',
        backgroundColor: LIGHT, borderBottomWidth: 0.5, borderBottomColor: LIGHT_BORDER
    },
    colHeaderText: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: WHITE },
    colText: { fontSize: 8 },
    colRight: { textAlign: 'right' },

    colDate: { width: '16%' },
    colNum: { width: '16%' },
    colType: { width: '22%' },
    colStatus: { width: '18%' },
    colAmount: { width: '28%' },

    totalRow: {
        flexDirection: 'row', padding: '6 8',
        borderTopWidth: 2, borderTopColor: BRAND_COLOR, marginTop: 2
    },
    totalLabel: { fontSize: 9, fontFamily: 'Helvetica-Bold', flex: 1 },
    totalValue: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: BRAND_COLOR, textAlign: 'right', width: '28%' },

    footer: {
        position: 'absolute', bottom: 24, left: 40, right: 40,
        borderTopWidth: 0.5, borderTopColor: LIGHT_BORDER, paddingTop: 8,
        flexDirection: 'row', justifyContent: 'space-between'
    },
    footerText: { fontSize: 7, color: GRAY },
    pageNum: { fontSize: 7, color: GRAY }
})

interface ClientPDFProps {
    client: ClientRow
    estimates: EstimateRow[]
    settings: AppSettings
    logoDataUrl?: string
}

export function ClientPDF({ client, estimates, settings, logoDataUrl }: ClientPDFProps) {
    const lang = settings.language
    const curr = settings.currency
    const rate = settings.exchangeRate
    const company = settings.company
    const fmt = (n: number) => formatCurrency(n, curr, rate)
    const grandTotal = estimates.reduce((s, r) => s + (r.total_amount || 0), 0)

    return (
        <Document title={`${client.name} — ${t('clients.history')}`} author={company.name}>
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
                <Text style={s.title}>{t('clients.history')}</Text>
                <Text style={s.subtitle}>{client.name}</Text>

                {/* Client info */}
                <View style={s.infoBox}>
                    <View style={s.infoRow}>
                        <Text style={s.infoLabel}>{t('clients.phone')}</Text>
                        <Text style={s.infoValue}>{client.phone || '—'}</Text>
                    </View>
                    <View style={s.infoRow}>
                        <Text style={s.infoLabel}>{t('clients.address')}</Text>
                        <Text style={s.infoValue}>{[client.address, client.city, client.state].filter(Boolean).join(', ') || '—'}</Text>
                    </View>
                    {client.country ? (
                        <View style={s.infoRow}>
                            <Text style={s.infoLabel}>{t('clients.country')}</Text>
                            <Text style={s.infoValue}>{client.country}</Text>
                        </View>
                    ) : null}
                </View>

                {/* Estimates table */}
                <View style={s.table}>
                    <View style={s.tableHeader}>
                        <Text style={[s.colHeaderText, s.colDate]}>{t('common.date')}</Text>
                        <Text style={[s.colHeaderText, s.colNum]}>{t('estimate.number')}</Text>
                        <Text style={[s.colHeaderText, s.colType]}>{t('client.projectType')}</Text>
                        <Text style={[s.colHeaderText, s.colStatus]}>{t('common.status')}</Text>
                        <Text style={[s.colHeaderText, s.colAmount, s.colRight]}>{t('common.total')}</Text>
                    </View>
                    {estimates.map((est, i) => (
                        <View key={est.id} style={i % 2 === 0 ? s.tableRow : s.tableRowAlt}>
                            <Text style={[s.colText, s.colDate]}>{formatDate(est.created_at, lang)}</Text>
                            <Text style={[s.colText, s.colNum]}>{est.estimate_number}</Text>
                            <Text style={[s.colText, s.colType]}>{est.project_type ? t(`projectTypes.${est.project_type}`) : '—'}</Text>
                            <Text style={[s.colText, s.colStatus]}>{est.status ? t(`status.${est.status}`) : '—'}</Text>
                            <Text style={[s.colText, s.colAmount, s.colRight]}>{fmt(est.total_amount || 0)}</Text>
                        </View>
                    ))}
                    <View style={s.totalRow}>
                        <Text style={s.totalLabel}>{t('ledger.grandTotal')}</Text>
                        <Text style={s.totalValue}>{fmt(grandTotal)}</Text>
                    </View>
                </View>

                {/* Footer */}
                <View style={s.footer} fixed>
                    <Text style={s.footerText}>
                        {t('ledger.generatedOn')} {new Date().toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US')}
                    </Text>
                    <Text style={s.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
                </View>
            </Page>
        </Document>
    )
}
