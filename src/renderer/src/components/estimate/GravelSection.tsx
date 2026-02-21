import React from 'react'
import { Form, Row, Col, Switch } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { usePriceInput } from '../../hooks/usePriceInput'

interface GravelSectionProps {
    areaId: string
}

export function GravelSection({ areaId }: GravelSectionProps) {
    const { t } = useTranslation()
    const area = useEstimateStore((s) => s.current.serviceAreas.find((a) => a.id === areaId))
    const setGravel = useEstimateStore((s) => s.setGravel)
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    if (!area) return null
    const { gravel } = area

    const onField = (field: string, value: unknown) => {
        setGravel(areaId, { [field]: value ?? 0 })
    }

    return (
        <SectionCard
            step={6}
            title={t('estimate.step6')}
            subtotal={gravel.enabled ? gravel.gravelTotal : 0}
            extra={
                <Switch
                    size="small"
                    checked={gravel.enabled}
                    onChange={(v) => onField('enabled', v)}
                    className="mr-2"
                />
            }
        >
            <Form layout="vertical" size="middle">
                <Row gutter={16}>
                    <Col span={8}>
                        <Form.Item label={t('gravel.quantity')}>
                            <CalcInput
                                value={gravel.quantity}
                                onChange={(v) => onField('quantity', v)}
                                min={0}
                                step={1}
                                precision={1}
                                disabled={!gravel.enabled}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('gravel.pricePerTrailer')}>
                            <CalcInput
                                value={priceDisplay(gravel.pricePerTrailer)}
                                onChange={(v) => onField('pricePerTrailer', priceStore((v as number) ?? 0))}
                                min={0}
                                step={10}
                                precision={2}
                                prefix={currSymbol}
                                disabled={!gravel.enabled}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('gravel.total')}>
                            <CalcInput value={priceDisplay(gravel.gravelTotal)} readOnly prefix={currSymbol} precision={2} />
                        </Form.Item>
                    </Col>
                </Row>
            </Form>
        </SectionCard>
    )
}
