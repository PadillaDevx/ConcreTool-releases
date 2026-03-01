import React from 'react'
import { Form, Row, Col, Switch } from 'antd'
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
    const area = useArea(areaId)
    const { displayLength, displayArea, lengthLabel, areaLabel, unitSystem } = useUnits()
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()
    const [manualOpen, setManualOpen] = React.useState<boolean | null>(null)

    if (!area) return null
    const { demolition } = area

    // Section is open if user manually opened it, or if demolition is enabled
    const isOpen = manualOpen !== null ? manualOpen : demolition.enabled

    const onField = (field: string, value: number | null | boolean) => {
        if (field === 'enabled') {
            const enabled = value as boolean
            setDemolition(areaId, { enabled })
        } else if (field === 'length' || field === 'width') {
            setDemolition(areaId, { [field]: lengthFromInput((value as number) ?? 0, unitSystem) })
        } else {
            setDemolition(areaId, { [field]: value ?? 0 })
        }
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
                        onChange={(v) => onField('enabled', v)}
                        className="mr-2"
                    />
                </span>
            }
        >
            <Form layout="vertical" size="middle">
                <Row gutter={16}>
                    <Col span={8}>
                        <Form.Item label={`${t('demolition.length')} (${lengthLabel()})`}>
                            <CalcInput
                                value={displayLength(demolition.length)}
                                onChange={(v) => onField('length', v as number)}
                                min={0}
                                step={0.5}
                                precision={2}
                                disabled={!demolition.enabled}
                                suffix={<UnitLabel type="length" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={`${t('demolition.width')} (${lengthLabel()})`}>
                            <CalcInput
                                value={displayLength(demolition.width)}
                                onChange={(v) => onField('width', v as number)}
                                min={0}
                                step={0.5}
                                precision={2}
                                disabled={!demolition.enabled}
                                suffix={<UnitLabel type="length" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('demolition.pricePerSqFt')}>
                            <CalcInput
                                value={priceDisplay(demolition.pricePerSqFt)}
                                onChange={(v) => onField('pricePerSqFt', priceStore((v as number) ?? 0))}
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
