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

const BRAND_COLOR = '#ef4444'
const DARK = '#1a1a1a'
const GRAY = '#6b7280'
const LIGHT = '#f3f4f6'
const WHITE = '#ffffff'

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

/** Simple i18n lookup for contract keys */
const contractStrings: Record<string, Record<string, string>> = {
    en: {
        title: 'CONCRETE WORK CONTRACT',
        contractInfo: 'Contract Information',
        contractNo: 'Contract No',
        date: 'Date',
        clientName: 'Client Name',
        projectAddress: 'Project Address',
        projectType: 'Project Type',
        totalAmount: 'Total Contract Amount',
        termsTitle: 'Terms and Conditions',
        clause1Title: '1. SCOPE OF WORK',
        clause1Text: 'The Contractor agrees to provide all labor, materials, equipment, and services necessary for the concrete work as described in Estimate #{{num}}, which is part of this contract. The work includes but is not limited to site preparation, formwork, concrete pouring, finishing, and cleanup.',
        clause2Title: '2. PAYMENT TERMS',
        clause2Text: 'The Client agrees to pay the total contract amount of {{amount}} as follows: 50% deposit before work begins, and 50% upon completion of the work. Payment shall be made by cash, check, or bank transfer.',
        clause3Title: '3. PROJECT TIMELINE',
        clause3Text: 'Work shall commence upon receipt of the initial deposit and approval of this contract. The Contractor will make reasonable efforts to complete the work in a timely manner, subject to weather conditions and material availability.',
        clause4Title: '4. PERMITS AND REGULATIONS',
        clause4Text: 'The Contractor will obtain all necessary permits for the work. The Client is responsible for ensuring that the work location is accessible and properly prepared.',
        clause5Title: '5. WARRANTY',
        clause5Text: 'The Contractor warrants that all work will be completed in a professional manner according to industry standards. Any defects in workmanship will be corrected at no additional cost if reported within 30 days of project completion.',
        clause6Title: '6. CHANGES AND MODIFICATIONS',
        clause6Text: 'Any changes to the scope of work must be agreed upon in writing by both parties and may result in adjustments to the contract price and timeline.',
        clause7Title: '7. ADDITIONAL NOTES',
        agreementTitle: 'AGREEMENT AND ACCEPTANCE',
        agreementText: 'By signing below, both parties agree to the terms and conditions outlined in this contract.',
        contractorSignature: 'Contractor Signature',
        clientSignature: 'Client Signature',
        generated: 'Generated',
        contract: 'Contract'
    },
    es: {
        title: 'CONTRATO DE TRABAJO DE CONCRETO',
        contractInfo: 'Información del Contrato',
        contractNo: 'No. de Contrato',
        date: 'Fecha',
        clientName: 'Nombre del Cliente',
        projectAddress: 'Dirección del Proyecto',
        projectType: 'Tipo de Proyecto',
        totalAmount: 'Monto Total del Contrato',
        termsTitle: 'Términos y Condiciones',
        clause1Title: '1. ALCANCE DEL TRABAJO',
        clause1Text: 'El Contratista se compromete a proporcionar toda la mano de obra, materiales, equipo y servicios necesarios para el trabajo de concreto descrito en el Estimado #{{num}}, que forma parte de este contrato. El trabajo incluye, pero no se limita a, preparación del sitio, cimbra, vaciado de concreto, acabado y limpieza.',
        clause2Title: '2. TÉRMINOS DE PAGO',
        clause2Text: 'El Cliente acepta pagar el monto total del contrato de {{amount}} de la siguiente manera: 50% de anticipo antes de iniciar los trabajos, y 50% al finalizar la obra. El pago se realizará en efectivo, cheque o transferencia bancaria.',
        clause3Title: '3. PLAZO DEL PROYECTO',
        clause3Text: 'Los trabajos comenzarán al recibir el anticipo inicial y la aprobación de este contrato. El Contratista hará esfuerzos razonables para completar el trabajo de manera oportuna, sujeto a condiciones climáticas y disponibilidad de materiales.',
        clause4Title: '4. PERMISOS Y REGULACIONES',
        clause4Text: 'El Contratista obtendrá todos los permisos necesarios para el trabajo. El Cliente es responsable de asegurar que la ubicación del trabajo sea accesible y esté debidamente preparada.',
        clause5Title: '5. GARANTÍA',
        clause5Text: 'El Contratista garantiza que todo el trabajo se completará de manera profesional según los estándares de la industria. Cualquier defecto en la mano de obra será corregido sin costo adicional si se reporta dentro de los 30 días posteriores a la finalización del proyecto.',
        clause6Title: '6. CAMBIOS Y MODIFICACIONES',
        clause6Text: 'Cualquier cambio en el alcance del trabajo debe ser acordado por escrito por ambas partes y puede resultar en ajustes al precio y plazo del contrato.',
        clause7Title: '7. NOTAS ADICIONALES',
        agreementTitle: 'ACUERDO Y ACEPTACIÓN',
        agreementText: 'Al firmar a continuación, ambas partes aceptan los términos y condiciones descritos en este contrato.',
        contractorSignature: 'Firma del Contratista',
        clientSignature: 'Firma del Cliente',
        generated: 'Generado',
        contract: 'Contrato'
    }
}

export function ContractPDF({ estimate, settings, lang = 'en' }: ContractPDFProps) {
    const ct = contractStrings[lang] ?? contractStrings.en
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
                <Text style={s.title}>{ct.title}</Text>

                {/* Contract Info */}
                <View style={s.section}>
                    <Text style={s.sectionTitle}>{ct.contractInfo}</Text>
                    {([
                        [ct.contractNo, estimate.estimateNumber],
                        [ct.date, contractDate],
                        [ct.clientName, estimate.meta.clientName],
                        [ct.projectAddress, estimate.meta.clientAddress],
                        [ct.projectType, estimate.meta.projectType.toUpperCase()]
                    ] as const).map(([label, value], i) => (
                        <View key={i} style={s.infoRow}>
                            <Text style={s.infoLabel}>{label}:</Text>
                            <Text style={s.infoValue}>{value}</Text>
                        </View>
                    ))}
                </View>

                {/* Contract Amount */}
                <View style={s.totalBox}>
                    <Text style={s.totalLabel}>{ct.totalAmount}:</Text>
                    <Text style={s.totalValue}>{formatAmount(estimate.grandTotal)}</Text>
                </View>

                {/* Terms and Conditions */}
                <View style={s.section}>
                    <Text style={s.sectionTitle}>{ct.termsTitle}</Text>

                    {[1, 2, 3, 4, 5, 6].map((n) => {
                        const titleKey = `clause${n}Title` as keyof typeof ct
                        const textKey = `clause${n}Text` as keyof typeof ct
                        let text = ct[textKey]
                        if (!text) return null
                        // Interpolate placeholders
                        text = text.replace('{{num}}', estimate.estimateNumber)
                        text = text.replace('{{amount}}', formatAmount(estimate.grandTotal))
                        return (
                            <View key={n} style={s.clause}>
                                <Text style={s.clauseTitle}>{ct[titleKey]}</Text>
                                <Text style={s.clauseText}>{text}</Text>
                            </View>
                        )
                    })}

                    {estimate.meta.notes && (
                        <View style={s.clause}>
                            <Text style={s.clauseTitle}>{ct.clause7Title}</Text>
                            <Text style={s.clauseText}>{estimate.meta.notes}</Text>
                        </View>
                    )}
                </View>

                {/* Signatures */}
                <View style={s.signatureSection}>
                    <Text style={{ fontSize: 11, fontFamily: 'Helvetica-Bold', marginBottom: 10 }}>
                        {ct.agreementTitle}
                    </Text>
                    <Text style={{ fontSize: 10, marginBottom: 30 }}>
                        {ct.agreementText}
                    </Text>

                    <View style={s.signatureRow}>
                        <View style={s.signatureBox}>
                            <View style={s.signatureLine} />
                            <Text style={s.signatureLabel}>{ct.contractorSignature}</Text>
                            <Text style={s.signatureLabel}>{settings.company.name}</Text>
                            <Text style={s.signatureLabel}>{ct.date}: ______________</Text>
                        </View>

                        <View style={s.signatureBox}>
                            <View style={s.signatureLine} />
                            <Text style={s.signatureLabel}>{ct.clientSignature}</Text>
                            <Text style={s.signatureLabel}>{estimate.meta.clientName}</Text>
                            <Text style={s.signatureLabel}>{ct.date}: ______________</Text>
                        </View>
                    </View>
                </View>

                {/* Footer */}
                <View style={s.footer}>
                    <Text style={s.footerText}>
                        {settings.company.name} • {ct.contract} #{estimate.estimateNumber}
                    </Text>
                    <Text style={s.footerText}>{ct.generated}: {contractDate}</Text>
                </View>
            </Page>
        </Document>
    )
}
