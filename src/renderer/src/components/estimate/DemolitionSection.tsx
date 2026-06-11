import { useState } from 'react'
import { Form, Row, Col, Switch, Button, Input, Divider } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useArea } from '../../hooks/useArea'
import { useUnits } from '../../hooks/useUnits'
import { usePriceInput } from '../../hooks/usePriceInput'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { UnitLabel } from '../ui/UnitLabel'
import { lengthFromInput } from '../../utils/units'

interface DemolitionSectionProps {
    areaId: string
}

export function DemolitionSection({ areaId }: DemolitionSectionProps) {
    const { t } = useTranslation()
    const setDemolition = useEstimateStore((s) => s.setDemolition)
    const addDemolitionSubSection = useEstimateStore((s) => s.addDemolitionSubSection)
    const updateDemolitionSubSection = useEstimateStore((s) => s.updateDemolitionSubSection)
    const removeDemolitionSubSection = useEstimateStore((s) => s.removeDemolitionSubSection)
    const area = useArea(areaId)
    const { displayLength, displayArea, lengthLabel, areaLabel, unitSystem } = useUnits()
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()
    const [manualOpen, setManualOpen] = useState<boolean | null>(null)

    if (!area) return null
    const { demolition } = area

    const isOpen = manualOpen !== null ? manualOpen : demolition.enabled

    const onSubField = (subId: string, field: 'length' | 'width', value: number | null) => {
        updateDemolitionSubSection(areaId, subId, {
            [field]: lengthFromInput((value as number) ?? 0, unitSystem)
        })
    }

    return (
        <SectionCard
            step={3}
            title={t('estimate.step3')}
            subtotal={demolition.enabled ? demolition.demolitionTotal : 0}
            isOpen={isOpen}
            onToggle={(open) => setManualOpen(open)}
            extra={
                <span onClick={(e) => e.stopPropagation()}>
                    <Switch
                        size="small"
                        checked={demolition.enabled}
                        onChange={(v) => setDemolition(areaId, { enabled: v })}
                        className="mr-2"
                    />
                </span>
            }
        >
            <Form layout="vertical" size="middle">

                {/* ── Column headers ─────────────────────────────────────── */}
                <Row gutter={[16, 0]} align="middle" className="mb-2">
                    <Col span={6}>
                        <span className="text-xs text-gray-400">{t('concrete.section')}</span>
                    </Col>
                    <Col span={6}>
                        <span className="text-xs text-gray-400">
                            {`${t('demolition.length')} (${lengthLabel()})`}
                        </span>
                    </Col>
                    <Col span={6}>
                        <span className="text-xs text-gray-400">
                            {`${t('demolition.width')} (${lengthLabel()})`}
                        </span>
                    </Col>
                    <Col span={5}>
                        <span className="text-xs text-gray-400">
                            {`${t('demolition.totalSqFt')} (${areaLabel()})`}
                        </span>
                    </Col>
                    <Col span={1} />
                </Row>

                {/* ── Sub-section rows ───────────────────────────────────── */}
                {(demolition.subSections ?? []).map((sub) => (
                    <Row key={sub.id} gutter={[16, 8]} align="middle" className="mb-2">
                        <Col span={6}>
                            <Input
                                value={sub.label}
                                onChange={(e) =>
                                    updateDemolitionSubSection(areaId, sub.id, { label: e.target.value })
                                }
                                size="middle"
                                placeholder={t('concrete.section')}
                                disabled={!demolition.enabled}
                            />
                        </Col>
                        <Col span={6}>
                            <CalcInput
                                value={displayLength(sub.length)}
                                onChange={(v) => onSubField(sub.id, 'length', v as number)}
                                min={0}
                                step={0.5}
                                precision={2}
                                disabled={!demolition.enabled}
                                suffix={<UnitLabel type="length" />}
                            />
                        </Col>
                        <Col span={6}>
                            <CalcInput
                                value={displayLength(sub.width)}
                                onChange={(v) => onSubField(sub.id, 'width', v as number)}
                                min={0}
                                step={0.5}
                                precision={2}
                                disabled={!demolition.enabled}
                                suffix={<UnitLabel type="length" />}
                            />
                        </Col>
                        <Col span={5}>
                            <CalcInput
                                value={displayArea(sub.sqFt)}
                                readOnly
                                suffix={<UnitLabel type="area" />}
                            />
                        </Col>
                        <Col span={1} className="flex justify-center">
                            {demolition.subSections.length > 1 && (
                                <Button
                                    icon={<DeleteOutlined />}
                                    type="text"
                                    danger
                                    disabled={!demolition.enabled}
                                    onClick={() => removeDemolitionSubSection(areaId, sub.id)}
                                />
                            )}
                        </Col>
                    </Row>
                ))}

                {/* ── Add section button ─────────────────────────────────── */}
                <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    block
                    className="mb-3"
                    disabled={!demolition.enabled}
                    onClick={() => addDemolitionSubSection(areaId)}
                >
                    {t('concrete.addSection')}
                </Button>

                <Divider className="my-3" />

                {/* ── Totals row ─────────────────────────────────────────── */}
                <Row gutter={16}>
                    <Col span={8}>
                        <Form.Item label={t('demolition.pricePerSqFt')}>
                            <CalcInput
                                value={priceDisplay(demolition.pricePerSqFt)}
                                onChange={(v) =>
                                    setDemolition(areaId, { pricePerSqFt: priceStore((v as number) ?? 0) })
                                }
                                min={0}
                                step={0.25}
                                precision={2}
                                disabled={!demolition.enabled}
                                prefix={currSymbol}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={`${t('demolition.totalSqFt')} (${areaLabel()})`}>
                            <CalcInput
                                value={displayArea(demolition.totalSqFt)}
                                readOnly
                                suffix={<UnitLabel type="area" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('demolition.total')}>
                            <CalcInput
                                value={priceDisplay(demolition.demolitionTotal)}
                                readOnly
                                prefix={currSymbol}
                                precision={2}
                            />
                        </Form.Item>
                    </Col>
                </Row>
            </Form>
        </SectionCard>
    )
}
