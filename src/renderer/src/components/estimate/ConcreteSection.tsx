import React from 'react'
import { Form, Row, Col, Button, Input, Divider, Switch, Tooltip } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useArea } from '../../hooks/useArea'
import { useUnits } from '../../hooks/useUnits'
import { usePriceInput } from '../../hooks/usePriceInput'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { UnitLabel } from '../ui/UnitLabel'
import { lengthFromInput, thicknessFromInput } from '../../utils/units'

interface ConcreteSectionProps {
    areaId: string
}

export function ConcreteSection({ areaId }: ConcreteSectionProps) {
    const { t } = useTranslation()
    const setConcrete = useEstimateStore((s) => s.setConcrete)
    const addConcreteSubSection = useEstimateStore((s) => s.addConcreteSubSection)
    const updateConcreteSubSection = useEstimateStore((s) => s.updateConcreteSubSection)
    const removeConcreteSubSection = useEstimateStore((s) => s.removeConcreteSubSection)
    const area = useArea(areaId)
    const { displayArea, displayVolume, displayLength, displayThickness, lengthLabel, thicknessLabel, areaLabel, volumeLabel, unitSystem } = useUnits()
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    if (!area) return null
    const { concrete } = area

    const onField = (field: string, value: number | null) => {
        setConcrete(areaId, { [field]: value ?? 0 })
    }

    const onSubField = (subId: string, field: 'length' | 'width' | 'thickness', value: number | null) => {
        let stored = value ?? 0
        if (field === 'length' || field === 'width') {
            stored = lengthFromInput(stored, unitSystem)
        } else if (field === 'thickness') {
            stored = thicknessFromInput(stored, unitSystem)
        }
        updateConcreteSubSection(areaId, subId, { [field]: stored })
    }

    return (
        <SectionCard step={2} title={t('estimate.step2')} subtotal={concrete.laborTotal}>
            <Form layout="vertical" size="middle">

                {/* ── Column headers ─────────────────────────────────────── */}
                <Row gutter={[16, 0]} align="middle" className="mb-2">
                    <Col span={4}>
                        <span className="text-xs text-gray-400">{t('concrete.section')}</span>
                    </Col>
                    <Col span={4}>
                        <span className="text-xs text-gray-400">
                            {`${t('concrete.length')} (${lengthLabel()})`}
                        </span>
                    </Col>
                    <Col span={4}>
                        <span className="text-xs text-gray-400">
                            {`${t('concrete.width')} (${lengthLabel()})`}
                        </span>
                    </Col>
                    <Col span={4}>
                        <span className="text-xs text-gray-400">
                            {`${t('concrete.thickness')} (${thicknessLabel()})`}
                        </span>
                    </Col>
                    <Col span={5}>
                        <span className="text-xs text-gray-400">
                            {`${t('concrete.totalSqFt')} (${areaLabel()})`}
                        </span>
                    </Col>
                    <Col span={3} />
                </Row>

                {/* ── Sub-section rows ───────────────────────────────────── */}
                {(concrete.subSections ?? []).map((sub) => (
                    <Row key={sub.id} gutter={[16, 8]} align="middle" className="mb-2">
                        <Col span={4}>
                            <Input
                                value={sub.label}
                                onChange={(e) =>
                                    updateConcreteSubSection(areaId, sub.id, { label: e.target.value })
                                }
                                size="middle"
                                placeholder={t('concrete.section')}
                            />
                        </Col>
                        <Col span={4}>
                            <CalcInput
                                value={displayLength(sub.length)}
                                onChange={(v) => onSubField(sub.id, 'length', v as number)}
                                min={0}
                                step={0.5}
                                precision={2}
                                suffix={<UnitLabel type="length" />}
                            />
                        </Col>
                        <Col span={4}>
                            <CalcInput
                                value={displayLength(sub.width)}
                                onChange={(v) => onSubField(sub.id, 'width', v as number)}
                                min={0}
                                step={0.5}
                                precision={2}
                                suffix={<UnitLabel type="length" />}
                            />
                        </Col>
                        <Col span={4}>
                            <CalcInput
                                value={displayThickness(sub.thickness)}
                                onChange={(v) => onSubField(sub.id, 'thickness', v as number)}
                                min={1}
                                step={0.5}
                                precision={1}
                                suffix={<UnitLabel type="thickness" />}
                            />
                        </Col>
                        <Col span={5}>
                            <CalcInput
                                value={displayArea(sub.sqFt)}
                                readOnly
                                suffix={<UnitLabel type="area" />}
                            />
                        </Col>
                        <Col span={3} className="flex justify-center">
                            {concrete.subSections.length > 1 && (
                                <Button
                                    icon={<DeleteOutlined />}
                                    type="text"
                                    danger
                                    onClick={() => removeConcreteSubSection(areaId, sub.id)}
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
                    onClick={() => addConcreteSubSection(areaId)}
                >
                    {t('concrete.addSection')}
                </Button>

                <Divider className="my-3" />

                {/* ── Totals row ─────────────────────────────────────────── */}
                <Row gutter={16}>
                    <Col span={6}>
                        <Form.Item label={t('concrete.pricePerSqFt')}>
                            <CalcInput
                                value={priceDisplay(concrete.pricePerSqFt)}
                                onChange={(v) =>
                                    onField('pricePerSqFt', priceStore((v as number) ?? 0))
                                }
                                min={0}
                                step={0.25}
                                precision={2}
                                prefix={currSymbol}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item label={`${t('concrete.totalSqFt')} (${areaLabel()})`}>
                            <CalcInput
                                value={displayArea(concrete.totalSqFt)}
                                readOnly
                                suffix={<UnitLabel type="area" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item
                            label={
                                <span className="flex items-center gap-2">
                                    {`${t('concrete.totalYards')} (${volumeLabel()})`}
                                    <Tooltip title={t('concrete.useManualYards')}>
                                        <Switch
                                            size="small"
                                            checked={concrete.useManualYards}
                                            onChange={(v) => setConcrete(areaId, { useManualYards: v })}
                                        />
                                    </Tooltip>
                                </span>
                            }
                        >
                            <CalcInput
                                value={concrete.useManualYards
                                    ? displayVolume(concrete.manualYards)
                                    : displayVolume(concrete.totalYards)
                                }
                                readOnly={!concrete.useManualYards}
                                onChange={(v) => setConcrete(areaId, { manualYards: (v as number) ?? 0 })}
                                min={0}
                                step={0.25}
                                precision={2}
                                suffix={<UnitLabel type="volume" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item label={t('concrete.laborTotal')}>
                            <CalcInput
                                value={priceDisplay(concrete.laborTotal)}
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

