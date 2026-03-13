import React from 'react'
import { Layout, Menu, Badge, Tooltip } from 'antd'
import {
    AppstoreOutlined,
    PlusCircleOutlined,
    HistoryOutlined,
    SettingOutlined,
    ThunderboltOutlined,
    AppstoreAddOutlined,
    DollarOutlined,
    TeamOutlined,
    ToolOutlined
} from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useEstimatesListStore } from '../../store/estimatesListStore'
import { useEstimateStore } from '../../store/estimateStore'
import { useSettingsStore } from '../../store/settingsStore'
import { defaultEstimate } from '../../types/estimate'
import type { ProjectType } from '../../types/estimate'
import { C } from '../../utils/colors'

const { Sider } = Layout

export function Sidebar() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const { rows } = useEstimatesListStore()
    const setEstimate = useEstimateStore((s) => s.setEstimate)
    const priceList = useSettingsStore((s) => s.settings.priceList)
    const company = useSettingsStore((s) => s.settings.company)

    const TEMPLATE_TYPES = ['stamped', 'regular', 'demolition', 'driveway'] as const

    const menuItems = [
        {
            type: 'group' as const,
            label: t('nav.principal'),
            key: 'g-principal',
            children: [
                {
                    key: '/',
                    icon: <AppstoreOutlined />,
                    label: t('nav.dashboard')
                },
                {
                    key: '/estimate/new',
                    icon: <PlusCircleOutlined />,
                    label: t('nav.newEstimate')
                },
                {
                    key: '/history',
                    icon: <HistoryOutlined />,
                    label: (
                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            {t('nav.history')}
                            {rows.length > 0 && (
                                <Badge
                                    count={rows.length}
                                    size="small"
                                    style={{ backgroundColor: C.brand, fontSize: 10 }}
                                />
                            )}
                        </span>
                    )
                },
                {
                    key: '/clients',
                    icon: <TeamOutlined />,
                    label: t('nav.clients')
                },
                {
                    key: '/workers',
                    icon: <ToolOutlined />,
                    label: t('nav.workers')
                }
            ]
        },
        {
            key: 'sub-templates',
            icon: <ThunderboltOutlined />,
            label: t('nav.templates'),
            children: [
                ...TEMPLATE_TYPES.map((type) => ({
                    key: `tpl-${type}`,
                    icon: <ThunderboltOutlined />,
                    label: (
                        <Tooltip title={t(`projectTypes.${type}`)} placement="right" mouseEnterDelay={0.5}>
                            <span>{t(`projectTypes.${type}`)}</span>
                        </Tooltip>
                    )
                })),
                {
                    key: '/templates',
                    icon: <AppstoreAddOutlined />,
                    label: t('nav.allTemplates')
                }
            ]
        },
        {
            type: 'group' as const,
            label: t('nav.settings').toUpperCase(),
            key: 'g-config',
            children: [
                {
                    key: '/settings',
                    icon: <SettingOutlined />,
                    label: t('nav.settings')
                },
                {
                    key: '/settings?tab=priceList',
                    icon: <DollarOutlined />,
                    label: t('settings.priceList')
                }
            ]
        }
    ]

    const handleClick = ({ key }: { key: string }) => {
        if (key.startsWith('tpl-')) {
            const projectType = key.replace('tpl-', '') as ProjectType
            const fresh = defaultEstimate()
            fresh.meta.projectType = projectType
            if (projectType === 'demolition') {
                fresh.serviceAreas[0].demolition.enabled = true
            }

            // Apply rates from price list if available
            const priceItem = priceList.find((p) => p.projectType === projectType)
            if (priceItem) {
                fresh.serviceAreas.forEach((area) => {
                    if (priceItem.laborRate > 0) {
                        area.concrete.pricePerSqFt = priceItem.laborRate
                    }
                    if (priceItem.demolitionRate > 0) {
                        area.demolition.pricePerSqFt = priceItem.demolitionRate
                    }
                    if (priceItem.concretePricePerYard > 0) {
                        area.concretePrice.pricePerYard = priceItem.concretePricePerYard
                    }
                })
            }

            setEstimate(fresh)
            navigate('/estimate/new')
        } else if (key.includes('?')) {
            // Handle routes with query params (e.g. /settings?tab=priceList)
            navigate(key)
        } else {
            navigate(key)
        }
    }

    const selectedKey =
        location.pathname === '/'
            ? '/'
            : location.pathname.startsWith('/estimate')
                ? '/estimate/new'
                : location.pathname.startsWith('/settings')
                    ? location.pathname + location.search
                    : location.pathname

    return (
        <Sider width={256} className="sidebar-container">
            <div
                className={`sidebar-logo cursor-pointer ${company.logoPath ? 'sidebar-logo--has-image' : ''}`}
                onClick={() => navigate('/')}
                title="Go to Dashboard"
            >
                {company.logoPath ? (
                    <>
                        <img
                            src={company.logoPath}
                            alt={company.name}
                            className="sidebar-logo-img"
                        />
                        <div className="sidebar-logo-title">{company.name || 'ConcreTool'}</div>
                        <div className="sidebar-logo-subtitle">{t('app.tagline')}</div>
                    </>
                ) : (
                    <>
                        <div className="sidebar-logo-icon">
                            {(company.name || 'C').charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div className="sidebar-logo-title">{company.name || 'ConcreTool'}</div>
                            <div className="sidebar-logo-subtitle">{t('app.tagline')}</div>
                        </div>
                    </>
                )}
            </div>

            <Menu
                mode="inline"
                selectedKeys={[selectedKey]}
                items={menuItems}
                onClick={handleClick}
                className="sidebar-menu"
            />
        </Sider>
    )
}
