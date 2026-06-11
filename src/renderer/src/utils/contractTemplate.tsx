import {
    Document,
    Page,
    View,
    Text,
    StyleSheet,
    Image
} from '@react-pdf/renderer'
import type { Estimate } from '../types/estimate'
import type { AppSettings } from '../types/settings'
import { formatCurrency } from './currency'
import { BRAND_COLOR, DARK, GRAY, LIGHT, WHITE } from './pdfColors'
import i18n from '../i18n'

const s = StyleSheet.create({
    page: {
        fontFamily: 'Helvetica',
        fontSize: 9,
        color: DARK,
        padding: 28,
        backgroundColor: WHITE,
        lineHeight: 1.4
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
        borderBottomWidth: 2,
        borderBottomColor: BRAND_COLOR,
        paddingBottom: 8
    },
    logo: { width: 60, height: 45, objectFit: 'contain' },
    companyBlock: { alignItems: 'flex-end' },
    companyName: {
        fontSize: 12,
        fontFamily: 'Helvetica-Bold',
        color: BRAND_COLOR
    },
    companyDetail: { fontSize: 7.5, color: GRAY, marginTop: 2 },

    title: {
        fontSize: 14,
        fontFamily: 'Helvetica-Bold',
        textAlign: 'center',
        marginBottom: 8,
        color: BRAND_COLOR
    },

    section: { marginBottom: 8 },
    sectionTitle: {
        fontSize: 9,
        fontFamily: 'Helvetica-Bold',
        color: WHITE,
        backgroundColor: DARK,
        padding: '3 6',
        borderRadius: 2,
        marginBottom: 4,
        textTransform: 'uppercase'
    },

    infoRow: {
        flexDirection: 'row',
        marginBottom: 3
    },
    infoLabel: {
        fontSize: 8,
        fontFamily: 'Helvetica-Bold',
        width: 130,
        color: GRAY
    },
    infoValue: {
        fontSize: 8,
        flex: 1
    },

    totalBox: {
        marginTop: 6,
        marginBottom: 6,
        padding: '6 10',
        backgroundColor: LIGHT,
        borderRadius: 3,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    totalLabel: {
        fontSize: 10,
        fontFamily: 'Helvetica-Bold'
    },
    totalValue: {
        fontSize: 12,
        fontFamily: 'Helvetica-Bold',
        color: BRAND_COLOR
    },

    clauseRow: {
        marginBottom: 5
    },
    clauseText: {
        fontSize: 7.5,
        lineHeight: 1.35,
        color: '#333333',
        textAlign: 'justify'
    },
    clauseBold: {
        fontFamily: 'Helvetica-Bold',
        color: DARK
    },

    extensionBox: {
        marginTop: 6,
        marginBottom: 6,
        borderWidth: 1,
        borderColor: BRAND_COLOR,
        borderRadius: 3,
        padding: '6 8'
    },
    extensionTitle: {
        fontSize: 8,
        fontFamily: 'Helvetica-Bold',
        color: BRAND_COLOR,
        marginBottom: 4,
        textTransform: 'uppercase'
    },
    writingLine: {
        borderBottomWidth: 0.5,
        borderBottomColor: '#c0c0c0',
        marginBottom: 7,
        height: 10
    },

    signatureSection: {
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 0.5,
        borderTopColor: '#e5e7eb'
    },
    signatureRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20
    },
    signatureBox: {
        width: '45%'
    },
    signatureLine: {
        borderTopWidth: 0.5,
        borderTopColor: DARK,
        marginBottom: 3
    },
    signatureLabel: {
        fontSize: 7.5,
        color: GRAY,
        textAlign: 'center'
    },

    footer: {
        position: 'absolute',
        bottom: 18,
        left: 28,
        right: 28,
        borderTopWidth: 0.5,
        borderTopColor: '#e5e7eb',
        paddingTop: 5,
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    footerText: {
        fontSize: 6.5,
        color: GRAY
    }
})

interface ContractPDFProps {
    estimate: Estimate
    settings: AppSettings
    lang?: string
    /** Resolved data URL for the company logo (optional). */
    logoDataUrl?: string
}

/** Shorthand for contract i18n keys with interpolation */
function ct(key: string, params?: Record<string, string>): string {
    return i18n.t(`contract.${key}`, params ?? {}) as string
}

export function ContractPDF({ estimate, settings, lang = 'en', logoDataUrl }: ContractPDFProps) {
    if (i18n.language !== lang) i18n.changeLanguage(lang)

    const formatAmount = (amount: number) => formatCurrency(amount, estimate.currency, settings.exchangeRate)
    const locale = lang === 'es' ? 'es-MX' : 'en-US'
    const contractDate = estimate.meta.date
        ? new Date(estimate.meta.date).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })
        : new Date().toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })

    return (
        <Document>
            <Page size="LETTER" style={s.page}>
                {/* Header */}
                <View style={s.header}>
                    <View>
                        {(logoDataUrl ?? (settings.company.logoPath?.startsWith('data:') ? settings.company.logoPath : undefined)) && (
                            <Image style={s.logo} src={(logoDataUrl ?? settings.company.logoPath) as string} />
                        )}
                    </View>
                    <View style={s.companyBlock}>
                        <Text style={s.companyName}>{settings.company.name}</Text>
                        {settings.company.phone && (
                            <Text style={s.companyDetail}>{settings.company.phone}</Text>
                        )}
                        {settings.company.address && (
                            <Text style={s.companyDetail}>{settings.company.address}</Text>
                        )}
                    </View>
                </View>

                {/* Title */}
                <Text style={s.title}>{ct('title')}</Text>

                {/* Contract Info */}
                <View style={s.section}>
                    <Text style={s.sectionTitle}>{ct('contractInfo')}</Text>
                    {((): [string, string][] => {
                        const rows: [string, string][] = [
                            [ct('contractNo'), estimate.estimateNumber],
                            [ct('date'), contractDate],
                            [ct('clientName'), estimate.meta.clientName],
                            [ct('projectAddress'), estimate.meta.clientAddress],
                        ]
                        const cityLine = [estimate.meta.clientCity, estimate.meta.clientState, estimate.meta.clientZip].filter(Boolean).join(', ')
                        if (cityLine) rows.push(['', cityLine])
                        if (estimate.meta.clientCountry) rows.push(['', estimate.meta.clientCountry])
                        rows.push([ct('projectType'), estimate.meta.projectType.toUpperCase()])
                        return rows
                    })().map(([label, value], i) => (
                        <View key={i} style={s.infoRow}>
                            {label
                                ? <Text style={s.infoLabel}>{label}:</Text>
                                : <View style={{ width: 130 }} />
                            }
                            <Text style={s.infoValue}>{value}</Text>
                        </View>
                    ))}
                </View>

                {/* Contract Amount */}
                <View style={s.totalBox}>
                    <Text style={s.totalLabel}>{ct('totalAmount')}:</Text>
                    <Text style={s.totalValue}>{formatAmount(estimate.grandTotal)}</Text>
                </View>

                {/* Payment Terms Legend */}
                <View style={{ marginTop: 8, marginBottom: 10, padding: '6 10', backgroundColor: LIGHT, borderRadius: 3, borderLeftWidth: 2, borderLeftColor: BRAND_COLOR }}>
                    <Text style={{ fontSize: 8, color: DARK, fontFamily: 'Helvetica-Bold' }}>
                        {lang === 'es'
                            ? '* Se paga el 50% de anticipo y al finalizar se completa el pago del otro 50% al terminar el proyecto.'
                            : '* A 50% deposit is due before work begins, and the remaining 50% is due upon project completion.'}
                    </Text>
                </View>

                {/* Terms and Conditions */}
                <View style={s.section}>
                    <Text style={s.sectionTitle}>{ct('termsTitle')}</Text>

                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                        const clauseText = ct(`clause${n}Text`, {
                            estimateNumber: estimate.estimateNumber,
                            amount: formatAmount(estimate.grandTotal)
                        })
                        if (!clauseText) return null
                        return (
                            <View key={n} style={s.clauseRow}>
                                <Text style={s.clauseText}>
                                    <Text style={s.clauseBold}>{ct(`clause${n}Title`)}: </Text>
                                    {clauseText}
                                </Text>
                            </View>
                        )
                    })}

                    {estimate.meta.notes && (
                        <View style={s.clauseRow}>
                            <Text style={s.clauseText}>
                                <Text style={s.clauseBold}>{ct('clause10Title')}: </Text>
                                {estimate.meta.notes}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Contract Extension Box */}
                {(() => {
                    // Normalize: old estimates stored contractExtension as {enabled, amount, description}
                    const raw = estimate.meta.contractExtension as unknown
                    const extText: string | undefined =
                        typeof raw === 'string' && raw.trim()
                            ? raw
                            : typeof raw === 'object' && raw !== null && (raw as { enabled?: boolean }).enabled
                                ? (raw as { description?: string }).description?.trim() || undefined
                                : undefined
                    return (
                        <View style={s.extensionBox}>
                            <Text style={s.extensionTitle}>{ct('extensionLabel')}</Text>
                            {extText ? (
                                <Text style={s.clauseText}>{extText}</Text>
                            ) : (
                                <>
                                    <View style={s.writingLine} />
                                    <View style={s.writingLine} />
                                    <View style={s.writingLine} />
                                </>
                            )}
                        </View>
                    )
                })()}

                {/* Signatures */}
                <View style={s.signatureSection}>
                    <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', marginBottom: 4 }}>
                        {ct('agreementTitle')}
                    </Text>
                    <Text style={{ fontSize: 7.5, color: GRAY }}>
                        {ct('agreementText')}
                    </Text>

                    <View style={s.signatureRow}>
                        <View style={s.signatureBox}>
                            <View style={s.signatureLine} />
                            <Text style={s.signatureLabel}>{ct('contractorSignature')}</Text>
                            <Text style={s.signatureLabel}>{settings.company.name}</Text>
                            <Text style={s.signatureLabel}>{ct('date')}: ______________</Text>
                        </View>

                        <View style={s.signatureBox}>
                            <View style={s.signatureLine} />
                            <Text style={s.signatureLabel}>{ct('clientSignature')}</Text>
                            <Text style={s.signatureLabel}>{estimate.meta.clientName}</Text>
                            <Text style={s.signatureLabel}>{ct('date')}: ______________</Text>
                        </View>
                    </View>
                </View>

                {/* Footer */}
                <View style={s.footer}>
                    <Text style={s.footerText}>
                        {settings.company.name} • {ct('contract')} #{estimate.estimateNumber}
                    </Text>
                    <Text style={s.footerText}>{ct('generated')}: {contractDate}</Text>
                </View>
            </Page>
        </Document>
    )
}


