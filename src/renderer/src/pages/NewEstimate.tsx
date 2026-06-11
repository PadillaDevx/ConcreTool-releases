import React, { useEffect, useRef, useState } from 'react'
import { Row, Col, Typography, Button, Tooltip, Tag, Segmented } from 'antd'
import { ArrowLeftOutlined, ClearOutlined, AppstoreAddOutlined, SaveOutlined } from '@ant-design/icons'
import { confirmWarning, confirmSaveTemplate, notifySuccess, notifyError } from '../utils/appModals'
import { useTranslation } from 'react-i18next'
import { useParams, useNavigate } from 'react-router-dom'
import { ClientSection } from '../components/estimate/ClientSection'
import { ServiceAreaTabs } from '../components/estimate/ServiceAreaTabs'
import { SummaryPanel } from '../components/estimate/SummaryPanel'
import { useEstimateActions } from '../hooks/useEstimateActions'
import { useEstimateStore } from '../store/estimateStore'
import { useSettingsStore } from '../store/settingsStore'
import { defaultEstimate } from '../types/estimate'
import type { Estimate } from '../types/estimate'

const { Title } = Typography

interface NewEstimateProps {
    mode?: 'new' | 'edit'
}

export function NewEstimate({ mode: modeProp = 'new' }: NewEstimateProps) {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const { loadEstimate, autoSave } = useEstimateActions()
    const setEstimate = useEstimateStore((s) => s.setEstimate)
    const setEstimateUnitSystem = useEstimateStore((s) => s.setEstimateUnitSystem)
    const settings = useSettingsStore((s) => s.settings)
    const setUnitSystem = useSettingsStore((s) => s.setUnitSystem)
    const estimateNumber = useEstimateStore((s) => s.current.estimateNumber)
    const isDirty = useEstimateStore((s) => s.isDirty)
    const isSaving = useEstimateStore((s) => s.isSaving)
    const currentId = useEstimateStore((s) => s.current.id)
    const unitSystem = useEstimateStore((s) => s.current.unitSystem)
    const currentEstimateData = useEstimateStore((s) => s.current)
    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)
    const autoSaveTimer = useRef<ReturnType<typeof setInterval> | null>(null)
    const loadedRef = useRef<boolean>(modeProp === 'new' && !id)

    // Auto-detect edit mode when an id is present in the URL
    const mode = id ? 'edit' : modeProp

    // Autosave every 30s when dirty and client name is filled.
    // `loadedRef` blocks autosave until the existing estimate has finished loading,
    // preventing a duplicate insert before the loader overwrites the store.
    useEffect(() => {
        autoSaveTimer.current = setInterval(async () => {
            if (!loadedRef.current) return
            const { isDirty: dirty, current } = useEstimateStore.getState()
            if (dirty && current.meta.clientName) {
                const ok = await autoSave()
                if (ok) setLastSavedAt(new Date())
            }
        }, 30_000)
        return () => {
            if (autoSaveTimer.current) clearInterval(autoSaveTimer.current)
        }
    }, [autoSave])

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
            loadedRef.current = false
            loadEstimate(parseInt(id, 10)).finally(() => {
                loadedRef.current = true
            })
        } else if (mode === 'new') {
            // Read reactive values directly from the store to avoid stale closures
            // without causing unwanted re-runs when these values change.
            const { isDirty: storeDirty, current: currentEstimate } = useEstimateStore.getState()
            const { settings: storeSettings } = useSettingsStore.getState()
            // Only reset if there is no in-progress estimate (id === undefined means unsaved/fresh)
            // This preserves work when the user navigates away and comes back
            if (!storeDirty && !currentEstimate.id) {
                const fresh: Estimate = defaultEstimate()
                fresh.currency = storeSettings.currency
                fresh.unitSystem = storeSettings.unitSystem
                setEstimate(fresh)
            }
            loadedRef.current = true
        }
    }, [mode, id, loadEstimate, setEstimate])

    const handleUnitToggle = (value: string | number) => {
        const sys = value as 'imperial' | 'metric'
        setEstimateUnitSystem(sys)
        setUnitSystem(sys)
    }

    const handleSaveAsTemplate = () => {
        confirmSaveTemplate({
            onOk: async (name) => {
                if (!name.trim()) return
                try {
                    await window.electronAPI.templates.save({
                        name: name.trim(),
                        type: currentEstimateData.meta.projectType || 'custom',
                        data: {
                            projectType: currentEstimateData.meta.projectType,
                            currency: currentEstimateData.currency,
                            unitSystem: currentEstimateData.unitSystem,
                            serviceAreas: currentEstimateData.serviceAreas
                        }
                    })
                    notifySuccess(t('templates.saved'))
                } catch {
                    notifyError(t('templates.saveFailed'))
                }
            }
        })
    }

    const handleManualSave = async () => {
        const ok = await autoSave()
        if (ok) setLastSavedAt(new Date())
    }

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
            <div className="mb-4 flex items-center gap-3 flex-wrap">
                <Tooltip title={t('common.back')}>
                    <Button
                        type="text"
                        icon={<ArrowLeftOutlined />}
                        onClick={handleBack}
                        size="small"
                    />
                </Tooltip>
                <Title level={4} className="!mb-0 flex-1">{title}</Title>

                {/* Unit system toggle */}
                <Segmented
                    size="small"
                    value={unitSystem}
                    onChange={handleUnitToggle}
                    options={[
                        { label: 'ft / yd', value: 'imperial' },
                        { label: 'm / m³', value: 'metric' }
                    ]}
                />

                {isDirty && (
                    <Tag color="warning" className="text-xs">{t('common.unsavedChanges')}</Tag>
                )}

                {/* Manual save */}
                <Tooltip title={t('common.save')}>
                    <Button
                        type="text"
                        icon={<SaveOutlined />}
                        size="small"
                        loading={isSaving}
                        disabled={!isDirty || isSaving}
                        onClick={handleManualSave}
                    />
                </Tooltip>

                {/* Save as Template */}
                <Tooltip title={t('templates.saveAs')}>
                    <Button
                        type="text"
                        icon={<AppstoreAddOutlined />}
                        size="small"
                        onClick={handleSaveAsTemplate}
                    />
                </Tooltip>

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

            {/* Autosave indicator */}
            {lastSavedAt && (
                <div
                    style={{
                        position: 'fixed',
                        bottom: 16,
                        right: 20,
                        fontSize: 12,
                        opacity: 0.6,
                        pointerEvents: 'none',
                        userSelect: 'none'
                    }}
                >
                    {t('estimate.autoSaved', {
                        time: lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    })}
                </div>
            )}
        </div>
    )
}
