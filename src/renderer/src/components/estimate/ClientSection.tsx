import React, { useCallback, useEffect, useState } from 'react'
import { Form, Input, DatePicker, Select, Row, Col, AutoComplete, Button, Tooltip, Space } from 'antd'
import { UserAddOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { useEstimateStore } from '../../store/estimateStore'
import { useSettingsStore } from '../../store/settingsStore'
import { SectionCard } from '../ui/SectionCard'
import { PROJECT_TYPES, US_STATES, MX_STATES, COUNTRIES } from '../../utils/constants'
import { notifySuccess, notifyError } from '../../utils/appModals'
import type { ProjectType } from '../../types/estimate'

const { TextArea } = Input

interface SavedClient {
    id: number
    name: string
    phone: string
    address: string
    city: string
    state: string
    zip: string
    country: string
}

export function ClientSection() {
    const { t } = useTranslation()
    const meta = useEstimateStore((s) => s.current.meta)
    const serviceAreas = useEstimateStore((s) => s.current.serviceAreas)
    const setMeta = useEstimateStore((s) => s.setMeta)
    const setConcrete = useEstimateStore((s) => s.setConcrete)
    const setDemolition = useEstimateStore((s) => s.setDemolition)
    const setConcretePrice = useEstimateStore((s) => s.setConcretePrice)
    const setRebar = useEstimateStore((s) => s.setRebar)
    const setGravel = useEstimateStore((s) => s.setGravel)
    const priceList = useSettingsStore((s) => s.settings.priceList)
    const globalDefaults = useSettingsStore((s) => s.settings.globalDefaults)

    const [savedClients, setSavedClients] = useState<SavedClient[]>([])

    const loadClients = useCallback(() => {
        window.electronAPI.clients.list()
            .then((rows) => setSavedClients(rows as unknown as SavedClient[]))
            .catch(() => { /* silent */ })
    }, [])

    useEffect(() => { loadClients() }, [loadClients])

    const clientOptions = savedClients.map((c) => ({ value: c.name, label: c.name, client: c }))

    const handleClientSelect = (name: string, option: unknown) => {
        const opt = option as { client: SavedClient }
        if (!opt?.client) return
        const c = opt.client
        setMeta({
            clientName: c.name,
            clientAddress: c.address,
            clientCity: c.city,
            clientState: c.state,
            clientZip: c.zip,
            clientCountry: c.country || 'US'
        })
    }

    const handleSaveClient = async () => {
        if (!meta.clientName.trim()) return
        try {
            await window.electronAPI.clients.save({
                name: meta.clientName,
                address: meta.clientAddress,
                city: meta.clientCity,
                state: meta.clientState,
                zip: meta.clientZip,
                country: meta.clientCountry || 'US'
            })
            notifySuccess(t('clients.saved'))
            loadClients()
        } catch {
            notifyError(t('clients.saveFailed'))
        }
    }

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

        // Apply global default prices
        serviceAreas.forEach((area) => {
            if (globalDefaults.rebarCostPerPiece > 0) setRebar(area.id, { costPerPiece: globalDefaults.rebarCostPerPiece })
            if (globalDefaults.gravelPricePerTrailer > 0) setGravel(area.id, { pricePerTrailer: globalDefaults.gravelPricePerTrailer })
        })

        // H-04: keep the demolition toggle in sync with the project type.
        // Demolition-only project types enable it; all others disable it
        // so the user does not bill a separate demolition line on, say, a
        // stamped patio estimate.
        const requiresDemolition = newType === 'demolition'
        serviceAreas.forEach((area) => {
            if (area.demolition.enabled !== requiresDemolition) {
                setDemolition(area.id, { enabled: requiresDemolition })
            }
        })
    }

    const sectionStatus = meta.clientName && meta.projectType ? 'complete' : 'idle'

    return (
        <SectionCard step={1} title={t('estimate.step1')} status={sectionStatus}>
            <Form layout="vertical" size="middle">
                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item label={t('client.name')} required>
                            <Space.Compact style={{ display: 'flex', width: '100%' }}>
                                <AutoComplete
                                    style={{ flex: 1 }}
                                    value={meta.clientName}
                                    options={clientOptions}
                                    onSearch={(v) => setMeta({ clientName: v })}
                                    onSelect={handleClientSelect}
                                    onChange={(v) => setMeta({ clientName: v })}
                                    placeholder={t('client.namePlaceholder')}
                                    allowClear
                                    filterOption={(input, opt) =>
                                        (opt?.label as string ?? '').toLowerCase().includes(input.toLowerCase())
                                    }
                                />
                                <Tooltip title={t('clients.saveClient')}>
                                    <Button
                                        icon={<UserAddOutlined />}
                                        onClick={handleSaveClient}
                                        disabled={!meta.clientName.trim()}
                                    />
                                </Tooltip>
                            </Space.Compact>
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

                    {/* Contract Extension */}
                    <Col span={24}>
                        <Form.Item label={t('contract.extensionLabel')}>
                            <TextArea
                                rows={2}
                                value={meta.contractExtension ?? ''}
                                onChange={(e) => setMeta({ contractExtension: e.target.value || undefined })}
                                placeholder={t('contract.extensionPlaceholder')}
                            />
                        </Form.Item>
                    </Col>
                </Row>
            </Form>
        </SectionCard>
    )
}
