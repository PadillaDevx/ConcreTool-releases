import React from 'react'
import { Layout, Button, Tooltip, Breadcrumb, Switch } from 'antd'
import {
    PlusOutlined,
    SunOutlined,
    MoonOutlined,
    ArrowLeftOutlined
} from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useEstimateActions } from '../../hooks/useEstimateActions'
import { useSettingsStore } from '../../store/settingsStore'
import { C } from '../../utils/colors'

const { Header } = Layout

export function Topbar() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const { startNew } = useEstimateActions()
    const { settings, setTheme } = useSettingsStore()

    const isRoot = location.pathname === '/'

    // Map path → label for breadcrumb
    const getLabel = (): string => {
        if (location.pathname === '/') return t('nav.dashboard')
        if (location.pathname === '/estimate/new') return t('nav.newEstimate')
        if (location.pathname.startsWith('/estimate/')) return t('estimate.edit')
        if (location.pathname === '/history') return t('nav.history')
        if (location.pathname === '/templates') return t('nav.templates')
        if (location.pathname === '/settings') return t('nav.settings')
        return t('nav.dashboard')
    }

    const breadcrumbItems = isRoot
        ? [{ title: t('nav.dashboard') }]
        : [
            { title: <span className="cursor-pointer opacity-60 hover:opacity-100" onClick={() => navigate('/')}>{t('nav.dashboard')}</span> },
            { title: getLabel() }
        ]

    return (
        <Header className="topbar">
            <div className="topbar-left">
                {!isRoot && (
                    <Tooltip title={t('common.back')}>
                        <Button
                            type="text"
                            icon={<ArrowLeftOutlined />}
                            size="small"
                            onClick={() => navigate(-1)}
                            style={{ marginRight: 8 }}
                            aria-label={t('common.back')}
                        />
                    </Tooltip>
                )}
                <Breadcrumb items={breadcrumbItems} />
            </div>

            <div className="topbar-right">
                <Button type="primary" icon={<PlusOutlined />} onClick={startNew}>
                    {t('nav.newEstimate')}
                </Button>
                <Tooltip title={settings.theme === 'dark' ? t('settings.light') : t('settings.dark')}>
                    <Switch
                        checked={settings.theme === 'dark'}
                        onChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                        checkedChildren={<MoonOutlined />}
                        unCheckedChildren={<SunOutlined />}
                        aria-label={t('common.toggleTheme')}
                        style={{ backgroundColor: settings.theme === 'dark' ? C.brandDark : C.brand }}
                    />
                </Tooltip>
            </div>
        </Header>
    )
}
