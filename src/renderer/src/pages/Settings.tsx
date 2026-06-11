import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
    Tabs, Form, Input, Select, InputNumber, Button, Typography,
    Divider, Space, Table, Slider, Row, Col
} from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { useSettingsStore } from '../store/settingsStore'
import { notifySuccess, notifyError } from '../utils/appModals'
import { C } from '../utils/colors'
import { getUnitLabel } from '../utils/units'
import { useLogoDataUrl } from '../hooks/useLogoDataUrl'
import type { PriceListItem } from '../types/settings'
import type { ProjectType } from '../types/estimate'

const SETTINGS_TABS = ['appearance', 'units', 'company', 'priceList', 'about'] as const
type SettingsTab = typeof SETTINGS_TABS[number]

function LogoPreview({ path }: { path: string }) {
    const dataUrl = useLogoDataUrl(path)
    if (!dataUrl) return null
    return (
        <img
            src={dataUrl}
            alt="Logo"
            style={{
                maxWidth: 240,
                maxHeight: 120,
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                borderRadius: 6,
                border: `1px solid ${C.antBorder}`
            }}
        />
    )
}

const { Title, Text } = Typography

export function Settings() {
    const { t } = useTranslation()
    const [searchParams, setSearchParams] = useSearchParams()
    const { settings, setLanguage, setTheme, setUnitSystem, setCurrency, setExchangeRate, setCompany, setPriceList, setGlobalDefaults } = useSettingsStore()
    const [appVersion, setAppVersion] = useState('')
    const [editablePrices, setEditablePrices] = useState<PriceListItem[]>([])
    const pricesSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    // Dynamic unit labels for price list column headers
    const areaLabel = getUnitLabel('area', settings.unitSystem)
    const volLabel = getUnitLabel('volume', settings.unitSystem)

    // Auto-save prices with debounce
    const debouncedSavePrices = useCallback((prices: PriceListItem[]) => {
        if (pricesSaveTimer.current) clearTimeout(pricesSaveTimer.current)
        pricesSaveTimer.current = setTimeout(() => {
            setPriceList(prices)
        }, 800)
    }, [setPriceList])

    // H-32: use react-router's useSearchParams (memoised internally) instead
    // of re-parsing `location.search` on every render. H-49: whitelist the
    // tab key to avoid an unknown `?tab=…` from polluting UI state.
    const rawTab = searchParams.get('tab')
    const initialTab: SettingsTab = (SETTINGS_TABS as readonly string[]).includes(rawTab ?? '')
        ? (rawTab as SettingsTab)
        : 'appearance'
    const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab)

    // H-44: flush the pending debounce when leaving the page.
    useEffect(() => {
        const flush = () => {
            if (pricesSaveTimer.current) {
                clearTimeout(pricesSaveTimer.current)
                pricesSaveTimer.current = null
                setPriceList(editablePrices)
            }
        }
        window.addEventListener('beforeunload', flush)
        return () => {
            flush()
            window.removeEventListener('beforeunload', flush)
        }
    }, [editablePrices, setPriceList])

    // Keep the URL in sync when the user changes tab inside the page so the
    // sidebar selection stays correct and a refresh re-opens the right tab.
    useEffect(() => {
        if (activeTab !== (searchParams.get('tab') ?? 'appearance')) {
            setSearchParams(activeTab === 'appearance' ? {} : { tab: activeTab }, { replace: true })
        }
    }, [activeTab, searchParams, setSearchParams])

    useEffect(() => {
        window.electronAPI.system.getAppVersion().then(setAppVersion)
    }, [])

    useEffect(() => {
        setEditablePrices(settings.priceList)
    }, [settings.priceList])

    const tabItems = [
        {
            key: 'appearance',
            label: t('settings.appearance'),
            children: (
                <Form layout="vertical" style={{ maxWidth: 480 }}>
                    <Form.Item label={t('settings.language')}>
                        <Select
                            value={settings.language}
                            onChange={(v) => setLanguage(v)}
                            options={[
                                { value: 'en', label: 'English' },
                                { value: 'es', label: 'Español' }
                            ]}
                        />
                    </Form.Item>
                    <Form.Item label={t('settings.theme')}>
                        <Select
                            value={settings.theme}
                            onChange={(v) => setTheme(v)}
                            options={[
                                { value: 'light', label: `☀ ${t('settings.light')}` },
                                { value: 'dark', label: `🌙 ${t('settings.dark')}` }
                            ]}
                        />
                    </Form.Item>
                </Form>
            )
        },
        {
            key: 'units',
            label: t('settings.unitsAndCurrency'),
            children: (
                <Form layout="vertical" style={{ maxWidth: 480 }}>
                    <Form.Item label={t('settings.unitSystem')}>
                        <Select
                            value={settings.unitSystem}
                            onChange={(v) => setUnitSystem(v)}
                            options={[
                                { value: 'imperial', label: t('settings.imperial') },
                                { value: 'metric', label: t('settings.metric') }
                            ]}
                        />
                    </Form.Item>
                    <Form.Item label={t('settings.currency')}>
                        <Select
                            value={settings.currency}
                            onChange={(v) => setCurrency(v)}
                            options={[
                                { value: 'USD', label: t('settings.usd') },
                                { value: 'MXN', label: t('settings.mxn') }
                            ]}
                        />
                    </Form.Item>
                    <Form.Item label={t('settings.exchangeRate')}>
                        <Space.Compact style={{ width: '100%' }}>
                            <Button disabled style={{ cursor: 'default' }}>$1 USD =</Button>
                            <InputNumber
                                value={settings.exchangeRate}
                                min={1}
                                step={0.5}
                                precision={2}
                                onChange={(v) => setExchangeRate(v ?? 17.5)}
                                style={{ flex: 1 }}
                            />
                            <Button disabled style={{ cursor: 'default' }}>MXN</Button>
                        </Space.Compact>
                    </Form.Item>
                </Form>
            )
        },
        {
            key: 'company',
            label: t('settings.company'),
            children: (
                <Form layout="vertical" style={{ maxWidth: 480 }}>
                    <Form.Item label={t('settings.companyName')}>
                        <Input
                            value={settings.company.name}
                            onChange={(e) => setCompany({ name: e.target.value })}
                        />
                    </Form.Item>
                    <Form.Item label={t('settings.companyPhone')}>
                        <Input
                            value={settings.company.phone}
                            onChange={(e) => setCompany({ phone: e.target.value })}
                        />
                    </Form.Item>
                    <Form.Item label={t('settings.companyAddress')}>
                        <Input.TextArea
                            rows={2}
                            value={settings.company.address}
                            onChange={(e) => setCompany({ address: e.target.value })}
                        />
                    </Form.Item>
                    <Form.Item label={t('settings.companyLogo')}>
                        <Space direction="vertical" size="small">
                            <Space>
                                <Button
                                    icon={<UploadOutlined />}
                                    onClick={async () => {
                                        const result = await window.electronAPI.system.showOpenDialog({
                                            filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg'] }],
                                            properties: ['openFile']
                                        })
                                        if (!result.canceled && result.filePaths[0]) {
                                            try {
                                                // H-02: keep absolute path in settings; preview via the data URL only.
                                                await window.electronAPI.system.readFileAsDataUrl(result.filePaths[0])
                                                setCompany({ logoPath: result.filePaths[0] })
                                                notifySuccess(t('settings.logoUpdated'))
                                            } catch (err) {
                                                notifyError(err instanceof Error ? err.message : t('settings.logoTooLarge'))
                                            }
                                        }
                                    }}
                                >
                                    {t('settings.uploadLogo')}
                                </Button>
                                {settings.company.logoPath && (
                                    <Button
                                        danger
                                        type="text"
                                        size="small"
                                        onClick={() => {
                                            setCompany({ logoPath: '' })
                                            notifySuccess(t('settings.logoRemoved'))
                                        }}
                                    >
                                        {t('settings.removeLogo')}
                                    </Button>
                                )}
                            </Space>
                            {settings.company.logoPath && (
                                <LogoPreview path={settings.company.logoPath} />
                            )}
                        </Space>
                    </Form.Item>
                    {settings.company.logoPath && (
                        <Form.Item label={t('settings.logoScale')}>
                            <Slider
                                min={0.5}
                                max={3}
                                step={0.1}
                                value={settings.company.logoScale ?? 1}
                                onChange={(v) => setCompany({ logoScale: v })}
                                marks={{ 0.5: '0.5x', 1: '1x', 2: '2x', 3: '3x' }}
                            />
                        </Form.Item>
                    )}
                </Form>
            )
        },
        {
            key: 'priceList',
            label: t('settings.priceList'),
            children: (
                <div style={{ maxWidth: 720 }}>
                    {/* Global default prices */}
                    <Divider orientation="left">{t('settings.globalDefaults')}</Divider>
                    <Text type="secondary" className="block mb-3" style={{ fontSize: 12 }}>
                        {t('settings.globalDefaultsDescription')}
                    </Text>
                    <Row gutter={16} className="mb-6">
                        <Col span={8}>
                            <Form.Item label={t('settings.rebarCostPerPiece')} style={{ marginBottom: 0 }}>
                                <InputNumber
                                    prefix="$"
                                    value={settings.globalDefaults.rebarCostPerPiece}
                                    min={0} step={0.5} precision={2}
                                    style={{ width: '100%' }}
                                    onChange={(v) => setGlobalDefaults({ rebarCostPerPiece: v ?? 0 })}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item label={t('settings.gravelPricePerTrailer')} style={{ marginBottom: 0 }}>
                                <InputNumber
                                    prefix="$"
                                    value={settings.globalDefaults.gravelPricePerTrailer}
                                    min={0} step={10} precision={2}
                                    style={{ width: '100%' }}
                                    onChange={(v) => setGlobalDefaults({ gravelPricePerTrailer: v ?? 0 })}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item label={t('settings.helperDailyRate')} style={{ marginBottom: 0 }}>
                                <InputNumber
                                    prefix="$"
                                    value={settings.globalDefaults.helperDailyRate}
                                    min={0} step={10} precision={2}
                                    style={{ width: '100%' }}
                                    onChange={(v) => setGlobalDefaults({ helperDailyRate: v ?? 0 })}
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    {/* Per-type price list */}
                    <Divider orientation="left">{t('settings.priceListByType')}</Divider>
                    <Text type="secondary" className="block mb-4" style={{ fontSize: 12 }}>
                        {t('settings.priceListDescription')}
                    </Text>
                    <Table
                        dataSource={editablePrices}
                        rowKey="projectType"
                        pagination={false}
                        size="small"
                        scroll={{ x: 700 }}
                        columns={[
                            {
                                title: t('client.projectType'),
                                dataIndex: 'projectType',
                                key: 'projectType',
                                width: 160,
                                render: (v: ProjectType) => t(`projectTypes.${v}`)
                            },
                            {
                                title: t('settings.laborRateLabel', { unit: areaLabel }),
                                dataIndex: 'laborRate',
                                key: 'laborRate',
                                width: 170,
                                render: (v: number, record: PriceListItem) => (
                                    <Space.Compact style={{ width: '100%' }}>
                                        <Button disabled style={{ cursor: 'default' }}>$</Button>
                                        <InputNumber
                                            value={v}
                                            min={0}
                                            step={0.5}
                                            precision={2}
                                            style={{ flex: 1 }}
                                            onChange={(newVal) => {
                                                setEditablePrices((prev) => {
                                                    const updated = prev.map((item) =>
                                                        item.projectType === record.projectType
                                                            ? { ...item, laborRate: newVal ?? 0 }
                                                            : item
                                                    )
                                                    debouncedSavePrices(updated)
                                                    return updated
                                                })
                                            }}
                                        />
                                    </Space.Compact>
                                )
                            },
                            {
                                title: t('settings.demolitionRateLabel', { unit: areaLabel }),
                                dataIndex: 'demolitionRate',
                                key: 'demolitionRate',
                                width: 170,
                                render: (v: number, record: PriceListItem) => (
                                    <Space.Compact style={{ width: '100%' }}>
                                        <Button disabled style={{ cursor: 'default' }}>$</Button>
                                        <InputNumber
                                            value={v}
                                            min={0}
                                            step={0.5}
                                            precision={2}
                                            style={{ flex: 1 }}
                                            onChange={(newVal) => {
                                                setEditablePrices((prev) => {
                                                    const updated = prev.map((item) =>
                                                        item.projectType === record.projectType
                                                            ? { ...item, demolitionRate: newVal ?? 0 }
                                                            : item
                                                    )
                                                    debouncedSavePrices(updated)
                                                    return updated
                                                })
                                            }}
                                        />
                                    </Space.Compact>
                                )
                            },
                            {
                                title: t('settings.concretePriceLabel', { unit: volLabel }),
                                dataIndex: 'concretePricePerYard',
                                key: 'concretePricePerYard',
                                width: 170,
                                render: (v: number, record: PriceListItem) => (
                                    <Space.Compact style={{ width: '100%' }}>
                                        <Button disabled style={{ cursor: 'default' }}>$</Button>
                                        <InputNumber
                                            value={v}
                                            min={0}
                                            step={5}
                                            precision={2}
                                            style={{ flex: 1 }}
                                            onChange={(newVal) => {
                                                setEditablePrices((prev) => {
                                                    const updated = prev.map((item) =>
                                                        item.projectType === record.projectType
                                                            ? { ...item, concretePricePerYard: newVal ?? 0 }
                                                            : item
                                                    )
                                                    debouncedSavePrices(updated)
                                                    return updated
                                                })
                                            }}
                                        />
                                    </Space.Compact>
                                )
                            }
                        ]}
                    />
                </div>
            )
        },
        {
            key: 'about',
            label: t('settings.about'),
            children: (
                <div style={{ maxWidth: 480 }}>
                    <Divider orientation="left">{t('app.name')}</Divider>
                    <p>
                        <Text strong>{t('settings.version')}: </Text>
                        <Text
                            copyable
                            className="font-mono"
                        >
                            {appVersion || '0.1.0'}
                        </Text>
                    </p>
                    <p><Text strong>{t('settings.aboutCompany')}: </Text><Text>PadillaDevx</Text></p>
                    <p><Text type="secondary">{t('settings.aboutDescription')}</Text></p>
                </div>
            )
        }
    ]

    return (
        <div>
            <Title level={4} className="mb-6">{t('settings.title')}</Title>
            <Tabs
                tabPosition="left"
                items={tabItems}
                activeKey={activeTab}
                onChange={(k) => setActiveTab(k as SettingsTab)}
                style={{ minHeight: 400 }}
            />
        </div>
    )
}
