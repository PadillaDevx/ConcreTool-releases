import React from 'react'
import { Form, Row, Col, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useArea } from '../../hooks/useArea'
import { useUnits } from '../../hooks/useUnits'
import { usePriceInput } from '../../hooks/usePriceInput'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { UnitLabel } from '../ui/UnitLabel'

const { Text } = Typography

interface ConcretePriceSectionProps {
    areaId: string
}

export function ConcretePriceSection({ areaId }: ConcretePriceSectionProps) {
    const { t } = useTranslation()
    const area = useArea(areaId)
    const setConcretePrice = useEstimateStore((s) => s.setConcretePrice)
    const { displayVolume, volumeLabel } = useUnits()
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    if (!area) return null
    const { concretePrice } = area

    // +20% calculations for preview
    const yardsPlus20 = Math.ceil(concretePrice.totalYards * 1.2 * 100) / 100
    const totalPlus20 = yardsPlus20 * concretePrice.pricePerYard

    return (
        <SectionCard step={8} title={t('estimate.step8')} subtotal={concretePrice.concreteTotal} defaultOpen={false}>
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
                            {concretePrice.totalYards > 0 && concretePrice.pricePerYard > 0 && (
                                <Text type="success" style={{ fontSize: 11, display: 'block', marginTop: 2 }}>
                                    +20%: {displayVolume(yardsPlus20).toFixed(2)} {volumeLabel()}
                                </Text>
                            )}
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('concretePrice.total')}>
                            <CalcInput value={priceDisplay(concretePrice.concreteTotal)} readOnly prefix={currSymbol} precision={2} />
                            {concretePrice.totalYards > 0 && concretePrice.pricePerYard > 0 && (
                                <Text type="success" style={{ fontSize: 11, display: 'block', marginTop: 2 }}>
                                    +20%: {currSymbol}{priceDisplay(totalPlus20).toFixed(2)}
                                </Text>
                            )}
                        </Form.Item>
                    </Col>
                </Row>
            </Form>
        </SectionCard>
    )
}
