import React from 'react'
import { Form, Row, Col } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useUnits } from '../../hooks/useUnits'
import { usePriceInput } from '../../hooks/usePriceInput'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { UnitLabel } from '../ui/UnitLabel'

interface ConcretePriceSectionProps {
    areaId: string
}

export function ConcretePriceSection({ areaId }: ConcretePriceSectionProps) {
    const { t } = useTranslation()
    const area = useEstimateStore((s) => s.current.serviceAreas.find((a) => a.id === areaId))
    const setConcretePrice = useEstimateStore((s) => s.setConcretePrice)
    const { displayVolume, volumeLabel } = useUnits()
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    if (!area) return null
    const { concretePrice } = area

    return (
        <SectionCard step={8} title={t('estimate.step8')} subtotal={concretePrice.concreteTotal}>
            <Form layout="vertical" size="middle">
                <Row gutter={16}>
                    <Col span={8}>
                        <Form.Item label={t('concretePrice.pricePerYard')}>
                            <CalcInput
                                value={priceDisplay(concretePrice.pricePerYard)}
                                onChange={(v) =>
                                    setConcretePrice(areaId, { pricePerYard: priceStore((v as number) ?? 0) })
                                }
                                min={0}
                                step={5}
                                precision={2}
                                prefix={currSymbol}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={`${t('concretePrice.totalYards')} (${volumeLabel()})`}>
                            <CalcInput
                                value={displayVolume(concretePrice.totalYards)}
                                readOnly
                                suffix={<UnitLabel type="volume" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('concretePrice.total')}>
                            <CalcInput value={priceDisplay(concretePrice.concreteTotal)} readOnly prefix={currSymbol} precision={2} />
                        </Form.Item>
                    </Col>
                </Row>
            </Form>
        </SectionCard>
    )
}
