import React from 'react'
import {
    Document,
    Page,
    View,
    Text,
    StyleSheet,
    Image
} from '@react-pdf/renderer'
import type { Estimate, EstimateMeta, ServiceArea, ConcreteSubSection, RectangularInputs, CircularInputs, TubeInputs, StairsInputs, CurbInputs } from '../types/estimate'
import type { AppSettings } from '../types/settings'
import {
    lengthToDisplay,
    areaToDisplay,
    volumeToDisplay,
    thicknessToDisplay,
    getUnitLabel,
    convertToFeet
} from './units'
import { formatCurrency } from './currency'
import { BRAND_COLOR, DARK, GRAY, LIGHT, WHITE } from './pdfColors'

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
    page: { fontFamily: 'Helvetica', fontSize: 8, color: DARK, padding: 28, backgroundColor: WHITE },

    // Header
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
    logo: { width: 65, height: 48, objectFit: 'contain' as const },
    companyBlock: { alignItems: 'flex-end' },
    companyName: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: BRAND_COLOR },
    companyDetail: { fontSize: 7, color: GRAY, marginTop: 1 },

    // Estimate Info
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    infoBox: { backgroundColor: LIGHT, borderRadius: 4, padding: 8, width: '48%' },
    infoLabel: { fontSize: 6.5, color: GRAY, textTransform: 'uppercase', letterSpacing: 0.5 },
    infoValue: { fontSize: 9, fontFamily: 'Helvetica-Bold', marginTop: 1 },
    infoValueSmall: { fontSize: 8, marginTop: 1 },

    // Section
    sectionTitle: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: WHITE, backgroundColor: BRAND_COLOR, padding: '3 6', borderRadius: 2, marginBottom: 3, marginTop: 6 },
    areaHeader: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: DARK, borderBottomWidth: 2, borderBottomColor: BRAND_COLOR, paddingBottom: 2, marginTop: 10, marginBottom: 5 },

    // Table
    table: { marginBottom: 5 },
    tableHeader: { flexDirection: 'row', backgroundColor: DARK, color: WHITE, padding: '3 5', borderRadius: 2 },
    tableRow: { flexDirection: 'row', padding: '2 5', borderBottomWidth: 0.5, borderBottomColor: '#e5e7eb' },
    tableRowAlt: { flexDirection: 'row', padding: '2 5', backgroundColor: LIGHT, borderBottomWidth: 0.5, borderBottomColor: '#e5e7eb' },
    colHeaderText: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: WHITE },
    colText: { fontSize: 7.5 },
    colRight: { textAlign: 'right' },

    // Widths
    w30: { width: '30%' },
    w20: { width: '20%' },
    w15: { width: '15%' },
    w25: { width: '25%' },

    // Subtotal
    subtotalRow: { flexDirection: 'row', justifyContent: 'flex-end', padding: '2 5', borderTopWidth: 0.5, borderTopColor: BRAND_COLOR },
    subtotalLabel: { fontSize: 7, color: GRAY, marginRight: 16 },
    subtotalValue: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: BRAND_COLOR },

    // Grand Total
    totalBox: { marginTop: 10, padding: 10, backgroundColor: BRAND_COLOR, borderRadius: 5, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    totalLabel: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: WHITE },
    totalValue: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: WHITE },

    // Footer
    footer: { position: 'absolute', bottom: 18, left: 28, right: 28, borderTopWidth: 0.5, borderTopColor: '#e5e7eb', paddingTop: 5, flexDirection: 'row', justifyContent: 'space-between' },
    footerText: { fontSize: 6.5, color: GRAY },
    pageNum: { fontSize: 6.5, color: GRAY }
})

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatClientAddress(meta: EstimateMeta): string {
    const lines: string[] = []
    if (meta.clientAddress) lines.push(meta.clientAddress)
    const cityLine = [meta.clientCity, meta.clientState, meta.clientZip].filter(Boolean).join(', ')
    if (cityLine) lines.push(cityLine)
    if (meta.clientCountry) lines.push(meta.clientCountry)
    return lines.join('\n')
}

function makeFmt(currency: string, rate: number) {
    return (usd: number): string => formatCurrency(usd, currency as 'USD' | 'MXN', rate)
}

function fmtNum(val: number, decimals = 2): string {
    if (!Number.isFinite(val)) return '—'
    return val.toFixed(decimals)
}

// Derive per-shape display dimensions from the sub-section inputs.
// Falls back to any legacy flat fields if `inputs` is missing.
function getSubDisplay(sub: ConcreteSubSection): {
    dimsFt: string | null   // raw text like "10 × 20" in feet; converted later by dispLen
    lengthFt: number | null
    widthFt: number | null
    thicknessIn: number | null
    areaSqFt: number | null
    summary: string | null  // free-form summary for non-rectangular shapes
} {
    const inputs = sub.inputs as Partial<RectangularInputs & CircularInputs & TubeInputs & StairsInputs & CurbInputs> | undefined
    const toFt = (d?: { value: number; unit: 'ft' | 'in' | 'm' | 'cm' }): number =>
        d ? convertToFeet(d.value, d.unit) : 0

    switch (sub.shapeType) {
        case 'rectangular': {
            const l = inputs?.length ? toFt(inputs.length) : (sub.length ?? 0)
            const w = inputs?.width ? toFt(inputs.width) : (sub.width ?? 0)
            const thFt = inputs?.thickness ? toFt(inputs.thickness) : ((sub.thickness ?? 0) / 12)
            return {
                dimsFt: null,
                lengthFt: l,
                widthFt: w,
                thicknessIn: thFt * 12,
                areaSqFt: l * w * (sub.quantity ?? 1),
                summary: null
            }
        }
        case 'circular': {
            const d = inputs?.diameter ? toFt(inputs.diameter) : 0
            const hFt = inputs?.height ? toFt(inputs.height) : 0
            return {
                dimsFt: null,
                lengthFt: null,
                widthFt: null,
                thicknessIn: hFt * 12,
                areaSqFt: Math.PI * (d / 2) * (d / 2) * (sub.quantity ?? 1),
                summary: `Ø ${d.toFixed(2)} ft`
            }
        }
        case 'tube': {
            const od = inputs?.outerDiameter ? toFt(inputs.outerDiameter) : 0
            const id = inputs?.innerDiameter ? toFt(inputs.innerDiameter) : 0
            const hFt = inputs?.height ? toFt(inputs.height) : 0
            return {
                dimsFt: null,
                lengthFt: null,
                widthFt: null,
                thicknessIn: hFt * 12,
                areaSqFt: Math.PI * ((od / 2) ** 2 - (id / 2) ** 2) * (sub.quantity ?? 1),
                summary: `Ø ${od.toFixed(2)} / ${id.toFixed(2)} ft`
            }
        }
        case 'stairs': {
            const steps = inputs?.numberOfSteps ?? 1
            const run = inputs?.run ? toFt(inputs.run) : 0
            const rise = inputs?.rise ? toFt(inputs.rise) : 0
            const wFt = inputs?.width ? toFt(inputs.width) : 0
            return {
                dimsFt: null,
                lengthFt: null,
                widthFt: null,
                thicknessIn: null,
                areaSqFt: null,
                summary: `${steps} steps · run ${run.toFixed(2)} · rise ${(rise * 12).toFixed(1)}" · w ${wFt.toFixed(2)} ft`
            }
        }
        case 'curb': {
            const lFt = inputs?.length ? toFt(inputs.length) : 0
            const ch = inputs?.curbHeight ? toFt(inputs.curbHeight) * 12 : 0
            const cd = inputs?.curbDepth ? toFt(inputs.curbDepth) * 12 : 0
            return {
                dimsFt: null,
                lengthFt: null,
                widthFt: null,
                thicknessIn: null,
                areaSqFt: null,
                summary: `L ${lFt.toFixed(2)} ft · curb ${cd.toFixed(1)}"×${ch.toFixed(1)}"`
            }
        }
        default:
            return { dimsFt: null, lengthFt: null, widthFt: null, thicknessIn: null, areaSqFt: null, summary: null }
    }
}

// ─── Area Section ─────────────────────────────────────────────────────────────
export type PdfMode = 'client' | 'contractor'

function AreaSection({ area, currency, lang, unitSystem, exchangeRate, mode = 'contractor' }: {
    area: ServiceArea
    currency: string
    lang: string
    unitSystem: string
    exchangeRate: number
    mode?: PdfMode
}) {
    const isClient = mode === 'client'
    const isES = lang === 'es'
    const isMetric = unitSystem === 'metric'
    const fmt = makeFmt(currency, exchangeRate)
    const c = area.concrete
    const d = area.demolition
    const m = area.materials
    const r = area.rebar
    const g = area.gravel
    const h = area.helpers
    const cp = area.concretePrice

    // Unit labels
    const lenLabel = getUnitLabel('length', unitSystem as 'imperial' | 'metric')
    const areaLabel = getUnitLabel('area', unitSystem as 'imperial' | 'metric')
    const volLabel = getUnitLabel('volume', unitSystem as 'imperial' | 'metric')
    const thkLabel = getUnitLabel('thickness', unitSystem as 'imperial' | 'metric')

    // Display conversions
    const dispLen = (ft: number) => fmtNum(lengthToDisplay(ft, unitSystem as 'imperial' | 'metric'))
    const dispArea = (sqft: number) => fmtNum(areaToDisplay(sqft, unitSystem as 'imperial' | 'metric'))
    const dispVol = (yd3: number) => fmtNum(volumeToDisplay(yd3, unitSystem as 'imperial' | 'metric'))
    const dispThk = (inches: number) => fmtNum(thicknessToDisplay(inches, unitSystem as 'imperial' | 'metric'))

    return (
        <View>
            <Text style={s.areaHeader}>{area.label}</Text>

            {/* Concrete */}
            {c.totalSqFt > 0 && (
                <>
                    <Text style={s.sectionTitle}>{isES ? 'Concreto' : 'Concrete'}</Text>
                    <View style={s.table}>
                        {/* Sub-sections table */}
                        {c.subSections && c.subSections.length > 0 && (
                            <>
                                <View style={s.tableHeader}>
                                    <Text style={[s.colHeaderText, s.w25]}>{isES ? 'Sección' : 'Section'}</Text>
                                    <Text style={[s.colHeaderText, s.w20]}>{isES ? `L × A (${lenLabel})` : `L × W (${lenLabel})`}</Text>
                                    <Text style={[s.colHeaderText, s.w20]}>{isES ? `Espesor (${thkLabel})` : `Thickness (${thkLabel})`}</Text>
                                    <Text style={[s.colHeaderText, s.w20, s.colRight]}>{isES ? `Área (${areaLabel})` : `Area (${areaLabel})`}</Text>
                                    <Text style={[s.colHeaderText, s.w15, s.colRight]}>{isES ? 'yd³' : 'yd³'}</Text>
                                </View>
                                {c.subSections.map((sub, i) => {
                                    const disp = getSubDisplay(sub)
                                    const dimsText = disp.summary
                                        ?? (disp.lengthFt != null && disp.widthFt != null
                                            ? `${dispLen(disp.lengthFt)} × ${dispLen(disp.widthFt)}`
                                            : '—')
                                    const thkText = disp.thicknessIn != null ? dispThk(disp.thicknessIn) : '—'
                                    const areaText = disp.areaSqFt != null ? dispArea(disp.areaSqFt) : '—'
                                    return (
                                        <View key={sub.id ?? i} style={i % 2 === 0 ? s.tableRow : s.tableRowAlt}>
                                            <Text style={[s.colText, s.w25]}>{sub.label}</Text>
                                            <Text style={[s.colText, s.w20]}>{dimsText}</Text>
                                            <Text style={[s.colText, s.w20]}>{thkText}</Text>
                                            <Text style={[s.colText, s.w20, s.colRight]}>{areaText}</Text>
                                            <Text style={[s.colText, s.w15, s.colRight]}>{dispVol(sub.yards)}</Text>
                                        </View>
                                    )
                                })}
                            </>
                        )}
                        {/* Totals row */}
                        <View style={[s.subtotalRow, { paddingTop: 3 }]}>
                            <Text style={s.subtotalLabel}>{isES ? 'Total yardas' : 'Total yards'}: {dispVol(c.totalYards)} {isMetric ? 'm³' : 'yd³'}</Text>
                            <Text style={s.subtotalLabel}>{isES ? 'Área total' : 'Total area'}: {dispArea(c.totalSqFt)} {areaLabel}</Text>
                            <Text style={s.subtotalValue}>{isES ? 'Mano de obra' : 'Labor'}: {fmt(isClient ? c.laborTotal + h.helpersTotal : c.laborTotal)}</Text>
                        </View>
                    </View>
                </>
            )}

            {/* ── Client-mode: summary totals only (no unit prices / breakdowns) ── */}
            {isClient && (() => {
                const summaryRows: [string, number][] = []
                if (d.enabled && d.demolitionTotal > 0) summaryRows.push([isES ? 'Demolición' : 'Demolition', d.demolitionTotal])
                if (m.materialsTotal > 0) summaryRows.push([isES ? 'Materiales' : 'Materials', m.materialsTotal])
                if (r.rebarTotal > 0) summaryRows.push([isES ? 'Varilla' : 'Rebar', r.rebarTotal])
                if (g.enabled && g.gravelTotal > 0) summaryRows.push([isES ? 'Grava' : 'Gravel', g.gravelTotal])
                if (cp.concreteTotal > 0) {
                    const yardsPlus20 = Math.ceil(cp.totalYards * 1.2 * 100) / 100
                    summaryRows.push([isES ? 'Concreto (material)' : 'Concrete (material)', yardsPlus20 * cp.pricePerYard])
                }
                if (summaryRows.length === 0) return null
                return (
                    <>
                        <Text style={s.sectionTitle}>{isES ? 'Costos' : 'Costs'}</Text>
                        <View style={s.table}>
                            <View style={s.tableHeader}>
                                <Text style={[s.colHeaderText, { width: '60%' }]}>{isES ? 'Concepto' : 'Item'}</Text>
                                <Text style={[s.colHeaderText, { width: '40%' }, s.colRight]}>{isES ? 'Total' : 'Total'}</Text>
                            </View>
                            {summaryRows.map(([label, amount], i) => (
                                <View key={i} style={i % 2 === 0 ? s.tableRow : s.tableRowAlt}>
                                    <Text style={[s.colText, { width: '60%' }]}>{label}</Text>
                                    <Text style={[s.colText, { width: '40%' }, s.colRight]}>{fmt(amount)}</Text>
                                </View>
                            ))}
                        </View>
                    </>
                )
            })()}

            {/* ── Contractor-mode: full breakdowns with unit prices ── */}
            {!isClient && (
                <>
                    {/* Demolition */}
                    {d.enabled && d.demolitionTotal > 0 && (
                        <>
                            <Text style={s.sectionTitle}>{isES ? 'Demolición' : 'Demolition'}</Text>
                            <View style={s.table}>
                                {d.subSections && d.subSections.length > 0 ? (
                                    <>
                                        <View style={s.tableHeader}>
                                            <Text style={[s.colHeaderText, s.w30]}>{isES ? 'Sección' : 'Section'}</Text>
                                            <Text style={[s.colHeaderText, s.w20]}>{isES ? `L × A (${lenLabel})` : `L × W (${lenLabel})`}</Text>
                                            <Text style={[s.colHeaderText, s.w20, s.colRight]}>{isES ? `Área (${areaLabel})` : `Area (${areaLabel})`}</Text>
                                            <Text style={[s.colHeaderText, s.w15]}>{isES ? `Precio/${areaLabel}` : `Price/${areaLabel}`}</Text>
                                            <Text style={[s.colHeaderText, s.w15, s.colRight]}>{isES ? 'Total' : 'Total'}</Text>
                                        </View>
                                        {d.subSections.map((sub, i) => (
                                            <View key={i} style={i % 2 === 0 ? s.tableRow : s.tableRowAlt}>
                                                <Text style={[s.colText, s.w30]}>{sub.label}</Text>
                                                <Text style={[s.colText, s.w20]}>{dispLen(sub.length)} × {dispLen(sub.width)}</Text>
                                                <Text style={[s.colText, s.w20, s.colRight]}>{dispArea(sub.sqFt)} {areaLabel}</Text>
                                                <Text style={[s.colText, s.w15]}>{fmt(d.pricePerSqFt)}</Text>
                                                <Text style={[s.colText, s.w15, s.colRight]}>{fmt(sub.sqFt * d.pricePerSqFt)}</Text>
                                            </View>
                                        ))}
                                        <View style={[s.subtotalRow, { paddingTop: 3 }]}>
                                            <Text style={s.subtotalLabel}>{isES ? 'Área total' : 'Total area'}: {dispArea(d.totalSqFt)} {areaLabel}</Text>
                                            <Text style={s.subtotalValue}>{fmt(d.demolitionTotal)}</Text>
                                        </View>
                                    </>
                                ) : (
                                    <>
                                        <View style={s.tableHeader}>
                                            <Text style={[s.colHeaderText, s.w30]}>{isES ? 'Área' : 'Area'}</Text>
                                            <Text style={[s.colHeaderText, s.w25]}>{isES ? `Precio/${areaLabel}` : `Price/${areaLabel}`}</Text>
                                            <Text style={[s.colHeaderText, { width: '45%' }, s.colRight]}>{isES ? 'Total' : 'Total'}</Text>
                                        </View>
                                        <View style={s.tableRow}>
                                            <Text style={[s.colText, s.w30]}>{dispArea(d.totalSqFt)} {areaLabel}</Text>
                                            <Text style={[s.colText, s.w25]}>{fmt(d.pricePerSqFt)}</Text>
                                            <Text style={[s.colText, { width: '45%' }, s.colRight]}>{fmt(d.demolitionTotal)}</Text>
                                        </View>
                                    </>
                                )}
                            </View>
                        </>
                    )}

                    {/* Materials */}
                    {m.items.length > 0 && m.materialsTotal > 0 && (
                        <>
                            <Text style={s.sectionTitle}>{isES ? 'Materiales' : 'Materials'}</Text>
                            <View style={s.table}>
                                <View style={s.tableHeader}>
                                    <Text style={[s.colHeaderText, s.w30]}>{isES ? 'Descripción' : 'Description'}</Text>
                                    <Text style={[s.colHeaderText, s.w20]}>{isES ? 'Cant.' : 'Qty'}</Text>
                                    <Text style={[s.colHeaderText, s.w25]}>{isES ? 'Precio unit.' : 'Unit price'}</Text>
                                    <Text style={[s.colHeaderText, s.w25, s.colRight]}>{isES ? 'Total' : 'Total'}</Text>
                                </View>
                                {m.items.map((item, i) => (
                                    <View key={i} style={i % 2 === 0 ? s.tableRow : s.tableRowAlt}>
                                        <Text style={[s.colText, s.w30]}>{item.name}</Text>
                                        <Text style={[s.colText, s.w20]}>{fmtNum(item.qty, 0)}</Text>
                                        <Text style={[s.colText, s.w25]}>{fmt(item.unitPrice)}</Text>
                                        <Text style={[s.colText, s.w25, s.colRight]}>{fmt(item.lineTotal)}</Text>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}

                    {/* Rebar */}
                    {r.pieces > 0 && r.rebarTotal > 0 && (
                        <>
                            <Text style={s.sectionTitle}>{isES ? 'Varilla' : 'Rebar'}</Text>
                            <View style={s.table}>
                                <View style={s.tableHeader}>
                                    <Text style={[s.colHeaderText, s.w25]}>{isES ? 'Tamaño' : 'Size'}</Text>
                                    <Text style={[s.colHeaderText, s.w25]}>{isES ? 'Pzas.' : 'Pieces'}</Text>
                                    <Text style={[s.colHeaderText, s.w25]}>{isES ? 'Precio/pza.' : 'Price/pc'}</Text>
                                    <Text style={[s.colHeaderText, s.w25, s.colRight]}>{isES ? 'Total' : 'Total'}</Text>
                                </View>
                                <View style={s.tableRow}>
                                    <Text style={[s.colText, s.w25]}>{r.size}</Text>
                                    <Text style={[s.colText, s.w25]}>{r.pieces}</Text>
                                    <Text style={[s.colText, s.w25]}>{fmt(r.costPerPiece)}</Text>
                                    <Text style={[s.colText, s.w25, s.colRight]}>{fmt(r.rebarTotal)}</Text>
                                </View>
                            </View>
                        </>
                    )}

                    {/* Gravel */}
                    {g.enabled && g.gravelTotal > 0 && (
                        <>
                            <Text style={s.sectionTitle}>{isES ? 'Grava' : 'Gravel'}</Text>
                            <View style={s.table}>
                                <View style={s.tableHeader}>
                                    <Text style={[s.colHeaderText, s.w30]}>{isES ? 'Trailers' : 'Trailers'}</Text>
                                    <Text style={[s.colHeaderText, s.w30]}>{isES ? 'Precio/trailer' : 'Price/trailer'}</Text>
                                    <Text style={[s.colHeaderText, { width: '40%' }, s.colRight]}>{isES ? 'Total' : 'Total'}</Text>
                                </View>
                                <View style={s.tableRow}>
                                    <Text style={[s.colText, s.w30]}>{g.trailers}</Text>
                                    <Text style={[s.colText, s.w30]}>{fmt(g.pricePerTrailer)}</Text>
                                    <Text style={[s.colText, { width: '40%' }, s.colRight]}>{fmt(g.gravelTotal)}</Text>
                                </View>
                            </View>
                        </>
                    )}

                    {/* Helpers */}
                    {h.helpers.length > 0 && h.helpersTotal > 0 && (
                        <>
                            <Text style={s.sectionTitle}>{isES ? 'Ayudantes' : 'Helpers'}</Text>
                            <View style={s.table}>
                                <View style={s.tableHeader}>
                                    <Text style={[s.colHeaderText, s.w30]}>{isES ? 'Nombre' : 'Name'}</Text>
                                    <Text style={[s.colHeaderText, s.w20]}>{isES ? 'Cant.' : 'Qty'}</Text>
                                    <Text style={[s.colHeaderText, s.w25]}>{isES ? 'Tarifa' : 'Rate'}</Text>
                                    <Text style={[s.colHeaderText, s.w25, s.colRight]}>{isES ? 'Total' : 'Total'}</Text>
                                </View>
                                {h.helpers.map((worker, i) => {
                                    const isHour = (worker.payMode ?? 'day') === 'hour'
                                    const qty = isHour ? (worker.hours ?? 8) : worker.days
                                    const qtyLabel = isHour
                                        ? `${qty} ${isES ? 'hr' : 'hr'}`
                                        : `${qty} ${isES ? 'd' : 'd'}`
                                    return (
                                        <View key={i} style={i % 2 === 0 ? s.tableRow : s.tableRowAlt}>
                                            <Text style={[s.colText, s.w30]}>{worker.name}</Text>
                                            <Text style={[s.colText, s.w20]}>{qtyLabel}</Text>
                                            <Text style={[s.colText, s.w25]}>{fmt(worker.pay)}</Text>
                                            <Text style={[s.colText, s.w25, s.colRight]}>{fmt(qty * worker.pay)}</Text>
                                        </View>
                                    )
                                })}
                                {h.gas > 0 && (
                                    <View style={s.tableRow}>
                                        <Text style={[s.colText, s.w30]}>{isES ? 'Gasolina' : 'Gas'}</Text>
                                        <Text style={[s.colText, s.w20]}>—</Text>
                                        <Text style={[s.colText, s.w25]}>—</Text>
                                        <Text style={[s.colText, s.w25, s.colRight]}>{fmt(h.gas)}</Text>
                                    </View>
                                )}
                            </View>
                        </>
                    )}

                    {/* Concrete Price — uses +20% extra concrete */}
                    {cp.totalYards > 0 && cp.concreteTotal > 0 && (() => {
                        const yardsPlus20 = Math.ceil(cp.totalYards * 1.2 * 100) / 100
                        const totalPlus20 = yardsPlus20 * cp.pricePerYard
                        return (
                            <>
                                <Text style={s.sectionTitle}>{isES ? 'Precio del concreto' : 'Concrete Price'}</Text>
                                <View style={s.table}>
                                    <View style={s.tableHeader}>
                                        <Text style={[s.colHeaderText, s.w30]}>{isES ? 'Yardas (+20%)' : 'Yards (+20%)'}</Text>
                                        <Text style={[s.colHeaderText, { width: '35%' }]}>{isES ? `Precio/${volLabel}` : `Price/${volLabel}`}</Text>
                                        <Text style={[s.colHeaderText, { width: '35%' }, s.colRight]}>{isES ? 'Total' : 'Total'}</Text>
                                    </View>
                                    <View style={s.tableRow}>
                                        <Text style={[s.colText, s.w30]}>{dispVol(yardsPlus20)}</Text>
                                        <Text style={[s.colText, { width: '35%' }]}>{fmt(cp.pricePerYard)}</Text>
                                        <Text style={[s.colText, { width: '35%' }, s.colRight]}>{fmt(totalPlus20)}</Text>
                                    </View>
                                </View>
                            </>
                        )
                    })()}
                </>
            )}

            {/* Area Subtotal — includes +20% concrete price adjustment */}
            {(() => {
                const extraConcrete = cp.totalYards > 0 && cp.pricePerYard > 0
                    ? (Math.ceil(cp.totalYards * 1.2 * 100) / 100) * cp.pricePerYard - cp.concreteTotal
                    : 0
                return (
                    <View style={s.subtotalRow}>
                        <Text style={s.subtotalLabel}>{isES ? 'Subtotal área' : 'Area subtotal'}</Text>
                        <Text style={s.subtotalValue}>{fmt(area.areaSubtotal + extraConcrete)}</Text>
                    </View>
                )
            })()}
        </View>
    )
}

// ─── Main PDF Document ────────────────────────────────────────────────────────
interface EstimatePDFProps {
    estimate: Estimate
    settings: AppSettings
    mode?: PdfMode
}

export function EstimatePDF({ estimate, settings, mode = 'contractor' }: EstimatePDFProps) {
    const isES = settings.language === 'es'
    // Use the currency/unitSystem stored in the estimate itself (not current settings)
    const currency = estimate.currency ?? settings.currency
    const unitSystem = estimate.unitSystem ?? settings.unitSystem
    const exchangeRate = settings.exchangeRate > 0 ? settings.exchangeRate : 17.5
    const company = settings.company

    const fmt = makeFmt(currency, exchangeRate)

    const validityText = isES
        ? 'Este estimado es válido por 30 días a partir de la fecha de emisión.'
        : 'This estimate is valid for 30 days from the date of issue.'

    return (
        <Document
            title={`${estimate.estimateNumber} — ${estimate.meta.clientName}`}
            author={company.name}
            creator="ConcreTool"
        >
            <Page size="LETTER" style={s.page} wrap>
                {/* Header */}
                <View style={s.header} fixed>
                    {company.logoPath ? (
                        <Image src={company.logoPath} style={{ ...s.logo, width: 80 * (company.logoScale ?? 1), height: 60 * (company.logoScale ?? 1) }} />
                    ) : (
                        <View style={{ width: 80 }}>
                            <Text style={{ fontSize: 14, fontFamily: 'Helvetica-Bold', color: BRAND_COLOR }}>
                                {company.name.split(' ')[0]}
                            </Text>
                        </View>
                    )}
                    <View style={s.companyBlock}>
                        <Text style={s.companyName}>{company.name}</Text>
                        {company.phone && <Text style={s.companyDetail}>{company.phone}</Text>}
                        {company.address && <Text style={s.companyDetail}>{company.address}</Text>}
                    </View>
                </View>

                {/* Copy badge */}
                <Text style={{ fontSize: 8, textAlign: 'right', color: GRAY, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
                    {mode === 'client'
                        ? (isES ? 'COPIA PARA EL CLIENTE' : 'CUSTOMER COPY')
                        : (isES ? 'COPIA DEL CONTRATISTA' : 'CONTRACTOR COPY')}
                </Text>

                {/* Estimate info */}
                <View style={s.infoRow}>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>{isES ? 'Número de estimado' : 'Estimate Number'}</Text>
                        <Text style={s.infoValue}>{estimate.estimateNumber}</Text>
                        <Text style={s.infoLabel}>{isES ? 'Fecha' : 'Date'}</Text>
                        <Text style={s.infoValueSmall}>{estimate.meta.date}</Text>
                    </View>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>{isES ? 'Cliente' : 'Client'}</Text>
                        <Text style={s.infoValue}>{estimate.meta.clientName}</Text>
                        {formatClientAddress(estimate.meta) && (
                            <Text style={s.infoValueSmall}>{formatClientAddress(estimate.meta)}</Text>
                        )}
                    </View>
                </View>

                {/* Service areas */}
                {estimate.serviceAreas.map((area, i) => (
                    <AreaSection key={i} area={area} currency={currency} lang={settings.language} unitSystem={unitSystem} exchangeRate={exchangeRate} mode={mode} />
                ))}

                {/* Grand Total — includes +20% concrete price across all areas */}
                {(() => {
                    const extraConcrete = estimate.serviceAreas.reduce((sum, area) => {
                        const cp = area.concretePrice
                        if (cp.totalYards > 0 && cp.pricePerYard > 0) {
                            const totalPlus20 = (Math.ceil(cp.totalYards * 1.2 * 100) / 100) * cp.pricePerYard
                            return sum + (totalPlus20 - cp.concreteTotal)
                        }
                        return sum
                    }, 0)
                    return (
                        <View style={s.totalBox}>
                            <Text style={s.totalLabel}>{isES ? 'TOTAL DEL ESTIMADO' : 'ESTIMATE TOTAL'}</Text>
                            <Text style={s.totalValue}>{fmt(estimate.grandTotal + extraConcrete)}</Text>
                        </View>
                    )
                })()}

                {/* Payment Terms Legend */}
                <View style={{ marginTop: 8, padding: '6 10', backgroundColor: LIGHT, borderRadius: 3, borderLeftWidth: 2, borderLeftColor: BRAND_COLOR }}>
                    <Text style={{ fontSize: 7.5, color: DARK, fontFamily: 'Helvetica-Bold' }}>
                        {isES
                            ? '* Se paga el 50% de anticipo y al finalizar se completa el pago del otro 50% al terminar el proyecto.'
                            : '* A 50% deposit is due before work begins, and the remaining 50% is due upon project completion.'}
                    </Text>
                </View>

                {/* Notes */}
                {estimate.meta.notes && (
                    <View style={{ marginTop: 16 }}>
                        <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', color: GRAY, marginBottom: 4 }}>
                            {isES ? 'NOTAS' : 'NOTES'}
                        </Text>
                        <Text style={{ fontSize: 8, color: DARK }}>{estimate.meta.notes}</Text>
                    </View>
                )}

                {/* Footer */}
                <View style={s.footer} fixed>
                    <Text style={s.footerText}>{validityText}</Text>
                    <Text
                        style={s.pageNum}
                        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
                    />
                </View>
            </Page>
        </Document>
    )
}
