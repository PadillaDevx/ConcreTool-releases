import { Card, Divider, Button, Space, Typography, Spin, InputNumber } from 'antd'
import { FilePdfOutlined, SaveOutlined, SendOutlined } from '@ant-design/icons'
import { useDeferredValue } from 'react'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useCalculations } from '../../hooks/useCalculations'
import { useEstimateActions } from '../../hooks/useEstimateActions'
import { usePDF } from '../../hooks/usePDF'
import { MoneyDisplay } from '../ui/MoneyDisplay'
import { C } from '../../utils/colors'

const { Text, Title } = Typography

interface SummaryRowProps {
    label: string
    amount: number
    isTotal?: boolean
}

function SummaryRow({ label, amount, isTotal }: SummaryRowProps) {
    return (
        <div className={`flex justify-between items-center py-1 ${isTotal ? 'mt-2' : ''}`}>
            <Text className={isTotal ? 'text-base font-semibold' : 'text-sm text-gray-600 dark:text-gray-400'}>
                {label}
            </Text>
            <MoneyDisplay amountUSD={amount} size={isTotal ? 'lg' : 'sm'} muted={!isTotal} />
        </div>
    )
}

export function SummaryPanel() {
    const { t } = useTranslation()
    const { allSubtotals, grandTotal } = useCalculations()
    const isSaving = useEstimateStore((s) => s.isSaving)
    const current = useEstimateStore((s) => s.current)
    const taxPercent = useEstimateStore((s) => s.current.taxPercent)
    const setTaxPercent = useEstimateStore((s) => s.setTaxPercent)
    const { saveEstimate, markSent } = useEstimateActions()
    const { generateAndSave } = usePDF()

    // H-42: defer the heavy subtotal/tax/grandTotal calculation so keystrokes
    // in inputs (e.g. `setMaterialsItem.qty`) keep their snappy feel. The
    // computed value updates within one or two paint frames, which is well
    // below human perception for a number.
    const deferredTax = useDeferredValue(taxPercent)
    const deferredSubtotals = useDeferredValue(allSubtotals)
    const subtotal = deferredSubtotals.labor + deferredSubtotals.demolition + deferredSubtotals.materials +
        deferredSubtotals.rebar + deferredSubtotals.gravel + deferredSubtotals.helpers + deferredSubtotals.concrete
    const taxAmount = Math.round(subtotal * (deferredTax / 100) * 100) / 100
    const deferredGrandTotal = useDeferredValue(grandTotal)

    const rows = [
        { key: 'labor', label: t('summary.labor'), amount: deferredSubtotals.labor },
        { key: 'demolition', label: t('summary.demolition'), amount: deferredSubtotals.demolition },
        { key: 'materials', label: t('summary.materials'), amount: deferredSubtotals.materials },
        { key: 'rebar', label: t('summary.rebar'), amount: deferredSubtotals.rebar },
        { key: 'gravel', label: t('summary.gravel'), amount: deferredSubtotals.gravel },
        { key: 'helpers', label: t('summary.helpers'), amount: deferredSubtotals.helpers },
        { key: 'concrete', label: t('summary.concrete'), amount: deferredSubtotals.concrete }
    ]

    return (
        <Card
            className="sticky top-4 shadow-md"
            style={{
                borderTop: `3px solid ${deferredGrandTotal > 0 ? C.success : 'transparent'}`,
                transition: 'border-top-color 0.4s ease'
            }}
            title={
                <div className="flex items-center gap-2">
                    <span className="text-base font-semibold">{t('estimate.summary')}</span>
                    {current.estimateNumber && (
                        <span className="text-xs text-gray-400">{current.estimateNumber}</span>
                    )}
                </div>
            }
        >
            <Spin spinning={isSaving}>
                {/* Dimension metrics */}
                {(deferredSubtotals.totalSqFt > 0 || deferredSubtotals.totalYards > 0) && (
                    <div className="flex gap-4 mb-3 pb-3 border-b border-gray-200 dark:border-gray-700">
                        {deferredSubtotals.totalSqFt > 0 && (
                            <div className="flex-1 text-center">
                                <div className="text-lg font-bold leading-none">{deferredSubtotals.totalSqFt.toLocaleString(undefined, { maximumFractionDigits: 1 })}</div>
                                <div className="text-xs text-gray-500 mt-0.5">{t('summary.totalSqFt')}</div>
                            </div>
                        )}
                        {deferredSubtotals.totalYards > 0 && (
                            <div className="flex-1 text-center">
                                <div className="text-lg font-bold leading-none">{deferredSubtotals.totalYards.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                                <div className="text-xs text-gray-500 mt-0.5">{t('summary.totalYards')}</div>
                            </div>
                        )}
                    </div>
                )}

                {/* Section subtotals */}
                <div className="space-y-0.5">
                    {rows.map((row) => (
                        <SummaryRow key={row.key} label={row.label} amount={row.amount} />
                    ))}
                </div>

                <Divider className="my-3" />

                {/* Subtotal row */}
                <div className="flex justify-between items-center py-1.5 px-1 rounded" style={{ background: 'var(--surface2)' }}>
                    <Text className="text-sm font-semibold">{t('summary.subtotal')}</Text>
                    <MoneyDisplay amountUSD={subtotal} size="sm" />
                </div>

                {/* Tax input row */}
                <div className="flex justify-between items-center py-1.5 mt-1">
                    <Text className="text-sm text-gray-600 dark:text-gray-400">
                        {t('summary.tax')}
                    </Text>
                    <Space size={6} align="center">
                        {taxAmount > 0 && (
                            <MoneyDisplay amountUSD={taxAmount} size="sm" muted />
                        )}
                        <InputNumber
                            value={taxPercent}
                            onChange={(v) => setTaxPercent(v ?? 0)}
                            min={0}
                            max={100}
                            step={0.5}
                            precision={2}
                            size="small"
                            style={{ width: 76 }}
                            suffix="%"
                            placeholder="0"
                        />
                    </Space>
                </div>

                {/* Grand Total */}
                <div className="flex justify-between items-center py-3 mt-1 rounded-lg bg-[var(--surface2)] px-4 -mx-1">
                    <Title level={5} className="!mb-0">
                        {t('estimate.grandTotal')}
                    </Title>
                    <MoneyDisplay amountUSD={deferredGrandTotal} size="xl" className="!text-emerald-400 dark:!text-emerald-400" />
                </div>

                <Divider className="my-4" />

                {/* Actions */}
                <Space direction="vertical" className="w-full" size="middle">
                    <Button
                        type="primary"
                        icon={<SaveOutlined />}
                        block
                        size="large"
                        loading={isSaving}
                        onClick={() => saveEstimate('draft')}
                    >
                        {t('estimate.saveDraft')}
                    </Button>
                    <Button
                        type="primary"
                        ghost
                        icon={<FilePdfOutlined />}
                        block
                        onClick={generateAndSave}
                        disabled={isSaving}
                    >
                        {t('common.export')}
                    </Button>
                    <Button
                        icon={<SendOutlined />}
                        block
                        disabled={isSaving}
                        onClick={markSent}
                    >
                        {t('estimate.markSent')}
                    </Button>
                </Space>
            </Spin>
        </Card>
    )
}
