import { useState } from 'react'
import { Form, Row, Col, Switch } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useArea } from '../../hooks/useArea'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { usePriceInput } from '../../hooks/usePriceInput'

interface GravelSectionProps {
    areaId: string
}

export function GravelSection({ areaId }: GravelSectionProps) {
    const { t } = useTranslation()
    const area = useArea(areaId)
    const setGravel = useEstimateStore((s) => s.setGravel)
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()
    const [manualOpen, setManualOpen] = useState<boolean | null>(null)

    if (!area) return null
    const { gravel } = area

    // Section is open if user manually opened it, or if gravel is enabled
    const isOpen = manualOpen !== null ? manualOpen : gravel.enabled

    const onField = (field: string, value: unknown) => {
        if (field === 'enabled') {
            const enabled = value as boolean
            setGravel(areaId, { enabled })
        } else {
            setGravel(areaId, { [field]: value ?? 0 })
        }
    }

    return (
        <SectionCard
            step={6}
            title={t('estimate.step6')}
            subtotal={gravel.enabled ? gravel.gravelTotal : 0}
            isOpen={isOpen}
            onToggle={(open) => setManualOpen(open)}
            extra={
                <span onClick={(e) => e.stopPropagation()}>
                    <Switch
                        size="small"
                        checked={gravel.enabled}
                        onChange={(v) => onField('enabled', v)}
                        className="mr-2"
                    />
                </span>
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
