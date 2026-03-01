import React from 'react'
import { Form, Input, DatePicker, Select, Row, Col } from 'antd'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { useEstimateStore } from '../../store/estimateStore'
import { useSettingsStore } from '../../store/settingsStore'
import { SectionCard } from '../ui/SectionCard'
import { PROJECT_TYPES, US_STATES, MX_STATES, COUNTRIES } from '../../utils/constants'
import type { ProjectType } from '../../types/estimate'

const { TextArea } = Input

export function ClientSection() {
    const { t } = useTranslation()
    const meta = useEstimateStore((s) => s.current.meta)
    const serviceAreas = useEstimateStore((s) => s.current.serviceAreas)
    const setMeta = useEstimateStore((s) => s.setMeta)
    const setConcrete = useEstimateStore((s) => s.setConcrete)
    const setDemolition = useEstimateStore((s) => s.setDemolition)
    const setConcretePrice = useEstimateStore((s) => s.setConcretePrice)
    const priceList = useSettingsStore((s) => s.settings.priceList)

    const projectTypeOptions = PROJECT_TYPES.map((v) => ({ value: v, label: t(`projectTypes.${v}`) }))

    const handleProjectTypeChange = (newType: ProjectType) => {
        setMeta({ projectType: newType })

        const priceItem = priceList.find((p) => p.projectType === newType)
        if (priceItem) {
            serviceAreas.forEach((area) => {
                // Apply labor rate
                if (priceItem.laborRate > 0) {
                    setConcrete(area.id, { pricePerSqFt: priceItem.laborRate })
                }
                // Apply demolition rate
                if (priceItem.demolitionRate > 0) {
                    setDemolition(area.id, { pricePerSqFt: priceItem.demolitionRate })
                }
                // Apply concrete price per yard
                if (priceItem.concretePricePerYard > 0) {
                    setConcretePrice(area.id, { pricePerYard: priceItem.concretePricePerYard })
                }
            })
        }

        // Auto-enable demolition for demolition project type
        if (newType === 'demolition') {
            serviceAreas.forEach((area) => {
                setDemolition(area.id, { enabled: true })
            })
        }
    }

    return (
        <SectionCard step={1} title={t('estimate.step1')}>
            <Form layout="vertical" size="middle">
                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item label={t('client.name')} required>
                            <Input
                                value={meta.clientName}
                                onChange={(e) => setMeta({ clientName: e.target.value })}
                                placeholder={t('client.namePlaceholder')}
                                allowClear
                            />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label={t('client.date')}>
                            <DatePicker
                                className="w-full"
                                value={meta.date ? dayjs(meta.date) : dayjs()}
                                onChange={(d) => setMeta({ date: d?.format('YYYY-MM-DD') ?? '' })}
                                format="MM/DD/YYYY"
                            />
                        </Form.Item>
                    </Col>
                    <Col span={24}>
                        <Form.Item label={t('client.address')}>
                            <Input
                                value={meta.clientAddress}
                                onChange={(e) => setMeta({ clientAddress: e.target.value })}
                                placeholder={t('client.addressPlaceholder')}
                                allowClear
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('client.city')}>
                            <Input
                                value={meta.clientCity}
                                onChange={(e) => setMeta({ clientCity: e.target.value })}
                                placeholder={t('client.cityPlaceholder')}
                                allowClear
                            />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item label={t('client.state')}>
                            <Select
                                value={meta.clientState || undefined}
                                onChange={(v) => setMeta({ clientState: v })}
                                placeholder={t('client.statePlaceholder')}
                                showSearch
                                allowClear
                                optionFilterProp="label"
                                options={
                                    (meta.clientCountry === 'MX' ? MX_STATES : US_STATES).map((s) => ({
                                        value: s,
                                        label: s
                                    }))
                                }
                                style={{ width: '100%' }}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={4}>
                        <Form.Item label={t('client.zip')}>
                            <Input
                                value={meta.clientZip}
                                onChange={(e) => setMeta({ clientZip: e.target.value })}
                                placeholder="00000"
                                allowClear
                                maxLength={10}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={4}>
                        <Form.Item label={t('client.country')}>
                            <Select
                                value={meta.clientCountry || 'US'}
                                onChange={(v) => setMeta({ clientCountry: v, clientState: '' })}
                                options={COUNTRIES.map((c) => ({ value: c.value, label: c.label }))}
                                style={{ width: '100%' }}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label={t('client.projectType')}>
                            <Select
                                value={meta.projectType}
                                onChange={handleProjectTypeChange}
                                options={projectTypeOptions}
                                style={{ width: '100%' }}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={24}>
                        <Form.Item label={t('common.notes')}>
                            <TextArea
                                rows={3}
                                value={meta.notes}
                                onChange={(e) => setMeta({ notes: e.target.value })}
                                placeholder={t('client.notesPlaceholder')}
                            />
                        </Form.Item>
                    </Col>
                </Row>
            </Form>
        </SectionCard>
    )
}
