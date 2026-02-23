import React, { useEffect } from 'react'
import { Row, Col, Typography, Button, Tooltip, Tag } from 'antd'
import { ArrowLeftOutlined, ClearOutlined } from '@ant-design/icons'
import { confirmWarning } from '../utils/appModals'
import { useTranslation } from 'react-i18next'
import { useParams, useNavigate } from 'react-router-dom'
import { ClientSection } from '../components/estimate/ClientSection'
import { ServiceAreaTabs } from '../components/estimate/ServiceAreaTabs'
import { SummaryPanel } from '../components/estimate/SummaryPanel'
import { useEstimateActions } from '../hooks/useEstimateActions'
import { useEstimateStore } from '../store/estimateStore'
import { useSettingsStore } from '../store/settingsStore'
import { defaultEstimate } from '../types/estimate'

const { Title } = Typography

interface NewEstimateProps {
    mode?: 'new' | 'edit'
}

export function NewEstimate({ mode: modeProp = 'new' }: NewEstimateProps) {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const { loadEstimate } = useEstimateActions()
    const setEstimate = useEstimateStore((s) => s.setEstimate)
    const settings = useSettingsStore((s) => s.settings)
    const estimateNumber = useEstimateStore((s) => s.current.estimateNumber)
    const isDirty = useEstimateStore((s) => s.isDirty)
    const currentId = useEstimateStore((s) => s.current.id)

    // Auto-detect edit mode when an id is present in the URL
    const mode = id ? 'edit' : modeProp

    // Warn before closing/refreshing with unsaved changes
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirty) {
                e.preventDefault()
                e.returnValue = ''
            }
        }
        window.addEventListener('beforeunload', handleBeforeUnload)
        return () => window.removeEventListener('beforeunload', handleBeforeUnload)
    }, [isDirty])

    useEffect(() => {
        if (mode === 'edit' && id) {
            loadEstimate(parseInt(id, 10))
        } else if (mode === 'new') {
            // Read reactive values directly from the store to avoid stale closures
            // without causing unwanted re-runs when these values change.
            const { isDirty: storeDirty, current: currentEstimate } = useEstimateStore.getState()
            const { settings: storeSettings } = useSettingsStore.getState()
            // Only reset if there is no in-progress estimate (id === undefined means unsaved/fresh)
            // This preserves work when the user navigates away and comes back
            if (!storeDirty && !currentEstimate.id) {
                const fresh = defaultEstimate()
                fresh.currency = storeSettings.currency
                fresh.unitSystem = storeSettings.unitSystem
                setEstimate(fresh)
            }
        }
    }, [mode, id, loadEstimate, setEstimate])

    const handleClear = () => {
        const fresh = defaultEstimate()
        fresh.currency = settings.currency
        fresh.unitSystem = settings.unitSystem
        setEstimate(fresh)
    }

    const handleBack = () => {
        if (isDirty) {
            confirmWarning({
                title: t('common.unsavedTitle'),
                content: t('common.unsavedMessage'),
                okText: t('common.leave'),
                cancelText: t('common.stay'),
                onOk: () => navigate(-1)
            })
        } else {
            navigate(-1)
        }
    }

    const title = mode === 'new'
        ? t('estimate.new')
        : `${t('estimate.edit')} — ${estimateNumber}`

    return (
        <div>
            <div className="mb-4 flex items-center gap-3">
                <Tooltip title={t('common.back')}>
                    <Button
                        type="text"
                        icon={<ArrowLeftOutlined />}
                        onClick={handleBack}
                        size="small"
                    />
                </Tooltip>
                <Title level={4} className="!mb-0 flex-1">{title}</Title>
                {isDirty && (
                    <Tag color="warning" className="text-xs">{t('common.unsavedChanges')}</Tag>
                )}
                {mode === 'new' && (
                    <Button
                        type="text"
                        icon={<ClearOutlined />}
                        size="small"
                        danger
                        onClick={() => confirmWarning({
                            title: t('estimate.clearConfirm'),
                            okText: t('common.yes'),
                            cancelText: t('common.cancel'),
                            onOk: handleClear
                        })}
                    >
                        {t('estimate.clear')}
                    </Button>
                )}
            </div>

            <Row gutter={[20, 0]}>
                {/* Left column — form sections */}
                <Col xs={24} lg={15} xl={16}>
                    <ClientSection />
                    <ServiceAreaTabs />
                </Col>

                {/* Right column — sticky summary */}
                <Col xs={24} lg={9} xl={8}>
                    <SummaryPanel />
                </Col>
            </Row>
        </div>
    )
}
