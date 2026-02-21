import React from 'react'
import { Form, Row, Col } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useUnits } from '../../hooks/useUnits'
import { usePriceInput } from '../../hooks/usePriceInput'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { UnitLabel } from '../ui/UnitLabel'
import { lengthFromInput } from '../../utils/units'

interface ConcreteSectionProps {
    areaId: string
}

export function ConcreteSection({ areaId }: ConcreteSectionProps) {
    const { t } = useTranslation()
    const setConcrete = useEstimateStore((s) => s.setConcrete)
    const area = useEstimateStore((s) => s.current.serviceAreas.find((a) => a.id === areaId))
    const { displayArea, displayVolume, displayLength, displayThickness, lengthLabel, thicknessLabel, areaLabel, volumeLabel, unitSystem } = useUnits()
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    if (!area) return null
    const { concrete } = area

    const onField = (field: string, value: number | null) => {
        // Los campos de longitud/espesor se almacenan internamente en pies/pulgadas
        // Si el sistema es métrico el usuario escribe en m/cm, hay que convertir de vuelta
        let stored = value ?? 0
        if (field === 'length' || field === 'width') {
            stored = lengthFromInput(stored, unitSystem)
        } else if (field === 'thickness') {
            // reutilizamos la constante: pulgadas → cm es multiplicar por 2.54
            // cm → pulgadas es dividir por 2.54
            stored = unitSystem === 'metric' ? Math.round((stored / 2.54) * 100) / 100 : stored
        }
        setConcrete(areaId, { [field]: stored })
    }

    return (
        <SectionCard step={2} title={t('estimate.step2')} subtotal={concrete.laborTotal}>
            <Form layout="vertical" size="middle">
                <Row gutter={16}>
                    <Col span={8}>
                        <Form.Item label={`${t('concrete.length')} (${lengthLabel()})`}>
                            <CalcInput
                                value={displayLength(concrete.length)}
                                onChange={(v) => onField('length', v as number)}
                                min={0}
                                step={0.5}
                                precision={2}
                                suffix={<UnitLabel type="length" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={`${t('concrete.width')} (${lengthLabel()})`}>
                            <CalcInput
                                value={displayLength(concrete.width)}
                                onChange={(v) => onField('width', v as number)}
                                min={0}
                                step={0.5}
                                precision={2}
                                suffix={<UnitLabel type="length" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={`${t('concrete.thickness')} (${thicknessLabel()})`}>
                            <CalcInput
                                value={displayThickness(concrete.thickness)}
                                onChange={(v) => onField('thickness', v as number)}
                                min={1}
                                step={0.5}
                                precision={1}
                                suffix={<UnitLabel type="thickness" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('concrete.pricePerSqFt')}>
                            <CalcInput
                                value={priceDisplay(concrete.pricePerSqFt)}
                                onChange={(v) => onField('pricePerSqFt', priceStore((v as number) ?? 0))}
                                min={0}
                                step={0.25}
                                precision={2}
                                prefix={currSymbol}
                            />
                        </Form.Item>
                    </Col>

                    {/* Campos calculados — solo lectura, fondo rojo de marca */}
                    <Col span={8}>
                        <Form.Item label={`${t('concrete.totalSqFt')} (${areaLabel()})`}>
                            <CalcInput
                                value={displayArea(concrete.totalSqFt)}
                                readOnly
                                suffix={<UnitLabel type="area" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={`${t('concrete.totalYards')} (${volumeLabel()})`}>
                            <CalcInput
                                value={displayVolume(concrete.totalYards)}
                                readOnly
                                suffix={<UnitLabel type="volume" />}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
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
