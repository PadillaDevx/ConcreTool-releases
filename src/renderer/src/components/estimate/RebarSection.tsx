import React from 'react'
import { Form, Row, Col, Select } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useArea } from '../../hooks/useArea'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { usePriceInput } from '../../hooks/usePriceInput'

interface RebarSectionProps {
    areaId: string
}

export function RebarSection({ areaId }: RebarSectionProps) {
    const { t } = useTranslation()
    const area = useArea(areaId)
    const setRebar = useEstimateStore((s) => s.setRebar)
    const { symbol: currSymbol, toDisplay, toStore } = usePriceInput()

    if (!area) return null
    const { rebar } = area

    const onField = (field: string, value: unknown) => {
        setRebar(areaId, { [field]: value ?? 0 })
    }

    return (
        <SectionCard step={5} title={t('estimate.step5')} subtotal={rebar.rebarTotal} defaultOpen={false}>
            <Form layout="vertical" size="middle">
                <Row gutter={16}>
                    <Col span={8}>
                        <Form.Item label={t('rebar.size')}>
                            <Select
                                value={rebar.size}
                                onChange={(v) => onField('size', v)}
                                options={['#3', '#4', '#5', '#6'].map((s) => ({ value: s, label: s }))}
                                style={{ width: '100%' }}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('rebar.pieces')}>
                            <CalcInput
                                value={rebar.pieces}
                                onChange={(v) => onField('pieces', v)}
                                min={0}
                                step={1}
                                precision={0}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('rebar.costPerPiece')}>
                            <CalcInput
                                value={toDisplay(rebar.costPerPiece)}
                                onChange={(v) => onField('costPerPiece', toStore(v ?? 0))}
                                min={0}
                                step={0.5}
                                precision={2}
                                prefix={currSymbol}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('rebar.total')}>
                            <CalcInput value={toDisplay(rebar.rebarTotal)} readOnly prefix={currSymbol} precision={2} />
                        </Form.Item>
                    </Col>
                </Row>
            </Form>
        </SectionCard>
    )
}
