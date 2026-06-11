import React, { useEffect, useState } from 'react'
import { Row, Col, Card, Button, Typography, Spin, Empty } from 'antd'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useEstimateStore } from '../store/estimateStore'
import { defaultEstimate, type ServiceArea } from '../types/estimate'
import { notifyError } from '../utils/appModals'

const { Title, Text } = Typography

interface Template {
    id: number
    name: string
    type: string
    data_json: string
}

export function Templates() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [templates, setTemplates] = useState<Template[]>([])
    const [loading, setLoading] = useState(true)
    const setEstimate = useEstimateStore((s) => s.setEstimate)

    useEffect(() => {
        let mounted = true
        window.electronAPI.templates.list()
            .then((list) => {
                if (mounted) {
                    setTemplates(list as unknown as Template[])
                    setLoading(false)
                }
            })
            .catch(() => {
                if (mounted) {
                    setLoading(false)
                    notifyError(t('templates.loadError'))
                }
            })
        return () => { mounted = false }
    }, [])

    const useTemplate = (template: Template) => {
        let data: Record<string, unknown> = {}
        try {
            data = JSON.parse(template.data_json || '{}')
        } catch {
            // Use empty data if JSON is corrupt
        }
        const fresh = defaultEstimate()
        const rawType = data.projectType as string | undefined
        const validTypes = ['regular', 'stamped', 'demolition', 'driveway', 'patio', 'sidewalk', 'steps', 'custom'] as const
        fresh.meta.projectType = (validTypes as readonly string[]).includes(rawType ?? '')
            ? (rawType as typeof fresh.meta.projectType)
            : 'custom'

        // Restore unit/currency from the template if present (otherwise keep app defaults)
        if (typeof data.currency === 'string') {
            fresh.currency = data.currency as typeof fresh.currency
        }
        if (typeof data.unitSystem === 'string') {
            fresh.unitSystem = data.unitSystem as typeof fresh.unitSystem
        }

        // Restore full service areas (H-46) — fall back to the default first area
        // only if the template doesn't include any.
        const areas = data.serviceAreas as ServiceArea[] | undefined
        if (Array.isArray(areas) && areas.length > 0) {
            fresh.serviceAreas = areas
        }

        setEstimate(fresh)
        navigate('/estimate/new')
    }

    return (
        <div>
            <Title level={4} className="mb-6">{t('templates.title')}</Title>

            <Spin spinning={loading}>
                {templates.length === 0 && !loading ? (
                    <Empty description={t('templates.noTemplates')} />
                ) : (
                    <Row gutter={[16, 16]}>
                        {templates.map((tpl) => (
                            <Col key={tpl.id} xs={24} sm={12} lg={8} xl={6}>
                                <Card
                                    hoverable
                                    actions={[
                                        <Button
                                            key="use"
                                            type="primary"
                                            size="small"
                                            onClick={() => useTemplate(tpl)}
                                        >
                                            {t('templates.use')}
                                        </Button>
                                    ]}
                                >
                                    <Card.Meta
                                        title={tpl.name}
                                        description={
                                            <Text type="secondary" className="text-sm">
                                                {t(`templates.typeDescriptions.${tpl.type}`, { defaultValue: t(`projectTypes.${tpl.type}`) })}
                                            </Text>
                                        }
                                    />
                                </Card>
                            </Col>
                        ))}
                    </Row>
                )}
            </Spin>
        </div>
    )
}
