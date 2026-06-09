import React from 'react'
import { Form, Row, Col, Button, Divider, Switch, Tooltip } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useArea } from '../../hooks/useArea'
import { useUnits } from '../../hooks/useUnits'
import { usePriceInput } from '../../hooks/usePriceInput'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { UnitLabel } from '../ui/UnitLabel'
import { ShapeInputRow } from './ShapeInputRow'

interface ConcreteSectionProps {
    areaId: string
}

export function ConcreteSection({ areaId }: ConcreteSectionProps) {
    const { t } = useTranslation()
    const setConcrete = useEstimateStore((s) => s.setConcrete)
    const addConcreteSubSection = useEstimateStore((s) => s.addConcreteSubSection)
    const area = useArea(areaId)
    const { displayArea, displayVolume, areaLabel, volumeLabel } = useUnits()
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    if (!area) return null
    const { concrete } = area

    return (
        <SectionCard step={2} title={t('estimate.step2')} subtotal={concrete.laborTotal}>
            <Form layout="vertical" size="middle">

                {/* ── Sub-section rows ───────────────────────────────────── */}
                {(concrete.subSections ?? []).map((sub, i) => (
                    <ShapeInputRow
                        key={sub.id}
                        areaId={areaId}
                        sub={sub}
                        index={i}
                        canRemove={concrete.subSections.length > 1}
                    />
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
                    <Col span={5}>
                        <Form.Item label={t('concrete.pricePerSqFt')}>
                            <CalcInput
                                value={priceDisplay(concrete.pricePerSqFt)}
                                onChange={(v) =>
                                    setConcrete(areaId, { pricePerSqFt: priceStore((v as number) ?? 0) })
                                }
                                min={0}
                                step={0.25}
                                precision={2}
                                prefix={currSymbol}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={4}>
                        <Form.Item label={t('concrete.wastePercent')}>
                            <CalcInput
                                value={concrete.wastePercent ?? 0}
                                onChange={(v) =>
                                    setConcrete(areaId, { wastePercent: (v as number) ?? 0 })
                                }
                                min={0}
                                max={50}
                                step={1}
                                precision={0}
                                suffix="%"
                                disabled={concrete.useManualYards}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={5}>
                        <Form.Item label={`${t('concrete.totalSqFt')} (${areaLabel()})`}>
                            <CalcInput
                                value={displayArea(concrete.totalSqFt)}
                                readOnly
                                suffix={<UnitLabel type="area" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={5}>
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
                    <Col span={5}>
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

