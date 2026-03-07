import React from 'react'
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
        fontSize: 11,
        color: DARK,
        padding: 50,
        backgroundColor: WHITE,
        lineHeight: 1.6
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 30,
        borderBottomWidth: 2,
        borderBottomColor: BRAND_COLOR,
        paddingBottom: 20
    },
    logo: { width: 80, height: 60, objectFit: 'contain' },
    companyBlock: { alignItems: 'flex-end' },
    companyName: {
        fontSize: 16,
        fontFamily: 'Helvetica-Bold',
        color: BRAND_COLOR
    },
    companyDetail: { fontSize: 9, color: GRAY, marginTop: 3 },

    title: {
        fontSize: 20,
        fontFamily: 'Helvetica-Bold',
        textAlign: 'center',
        marginBottom: 20,
        color: BRAND_COLOR
    },

    section: { marginBottom: 20 },
    sectionTitle: {
        fontSize: 13,
        fontFamily: 'Helvetica-Bold',
        color: DARK,
        marginBottom: 8,
        textTransform: 'uppercase'
    },

    infoRow: {
        flexDirection: 'row',
        marginBottom: 6
    },
    infoLabel: {
        fontSize: 10,
        fontFamily: 'Helvetica-Bold',
        width: 150,
        color: GRAY
    },
    infoValue: {
        fontSize: 10,
        flex: 1
    },

    paragraph: {
        marginBottom: 12,
        textAlign: 'justify',
        lineHeight: 1.5
    },

    clause: {
        marginBottom: 15
    },
    clauseTitle: {
        fontSize: 11,
        fontFamily: 'Helvetica-Bold',
        marginBottom: 5
    },
    clauseText: {
        fontSize: 10,
        textAlign: 'justify',
        lineHeight: 1.5,
        color: '#333333'
    },

    signatureSection: {
        marginTop: 40,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb'
    },
    signatureRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 50
    },
    signatureBox: {
        width: '45%'
    },
    signatureLine: {
        borderTopWidth: 1,
        borderTopColor: DARK,
        marginBottom: 5
    },
    signatureLabel: {
        fontSize: 9,
        color: GRAY,
        textAlign: 'center'
    },

    totalBox: {
        marginTop: 20,
        marginBottom: 20,
        padding: 12,
        backgroundColor: LIGHT,
        borderRadius: 4,
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    totalLabel: {
        fontSize: 12,
        fontFamily: 'Helvetica-Bold'
    },
    totalValue: {
        fontSize: 14,
        fontFamily: 'Helvetica-Bold',
        color: BRAND_COLOR
    },

    footer: {
        position: 'absolute',
        bottom: 30,
        left: 50,
        right: 50,
        borderTopWidth: 0.5,
        borderTopColor: '#e5e7eb',
        paddingTop: 8,
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    footerText: {
        fontSize: 8,
        color: GRAY
    }
})

interface ContractPDFProps {
    estimate: Estimate
    settings: AppSettings
    lang?: string
}

/** Shorthand for contract i18n keys with interpolation */
function ct(key: string, params?: Record<string, string>): string {
    return i18n.t(`contract.${key}`, params ?? {}) as string
}

export function ContractPDF({ estimate, settings, lang = 'en' }: ContractPDFProps) {
    // Ensure i18n is set to the requested language for this render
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
                        {settings.company.logoPath && (
                            <Image style={s.logo} src={settings.company.logoPath} />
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
                    {([
                        [ct('contractNo'), estimate.estimateNumber],
                        [ct('date'), contractDate],
                        [ct('clientName'), estimate.meta.clientName],
                        [ct('projectAddress'), estimate.meta.clientAddress],
                        [ct('projectType'), estimate.meta.projectType.toUpperCase()]
                    ] as const).map(([label, value], i) => (
                        <View key={i} style={s.infoRow}>
                            <Text style={s.infoLabel}>{label}:</Text>
                            <Text style={s.infoValue}>{value}</Text>
                        </View>
                    ))}
                </View>

                {/* Contract Amount */}
                <View style={s.totalBox}>
                    <Text style={s.totalLabel}>{ct('totalAmount')}:</Text>
                    <Text style={s.totalValue}>{formatAmount(estimate.grandTotal)}</Text>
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
                            <View key={n} style={s.clause}>
                                <Text style={s.clauseTitle}>{ct(`clause${n}Title`)}</Text>
                                <Text style={s.clauseText}>{clauseText}</Text>
                            </View>
                        )
                    })}

                    {estimate.meta.notes && (
                        <View style={s.clause}>
                            <Text style={s.clauseTitle}>{ct('clause10Title')}</Text>
                            <Text style={s.clauseText}>{estimate.meta.notes}</Text>
                        </View>
                    )}
                </View>

                {/* Signatures */}
                <View style={s.signatureSection}>
                    <Text style={{ fontSize: 11, fontFamily: 'Helvetica-Bold', marginBottom: 10 }}>
                        {ct('agreementTitle')}
                    </Text>
                    <Text style={{ fontSize: 10, marginBottom: 30 }}>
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
