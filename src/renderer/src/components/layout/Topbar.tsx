import React from 'react'
import { Layout, Button, Tooltip, Typography } from 'antd'
import {
    PlusOutlined,
    SunOutlined,
    MoonOutlined
} from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useEstimateActions } from '../../hooks/useEstimateActions'
import { useSettingsStore } from '../../store/settingsStore'

const { Header } = Layout
const { Text } = Typography

export function Topbar() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const { startNew } = useEstimateActions()
    const { settings, setTheme } = useSettingsStore()

    // Determine current page title for breadcrumb
    const getPageTitle = (): string => {
        if (location.pathname === '/') return t('nav.dashboard')
        if (location.pathname === '/estimate/new') return t('nav.newEstimate')
        if (location.pathname.startsWith('/estimate/')) return t('estimate.edit')
        if (location.pathname === '/history') return t('nav.history')
        if (location.pathname === '/templates') return t('nav.templates')
        if (location.pathname === '/settings') return t('nav.settings')
        return t('nav.dashboard')
    }

    return (
        <Header className="topbar">
            <div className="topbar-left">
                <Text strong style={{ fontSize: 15 }}>{getPageTitle()}</Text>
            </div>

            <div className="topbar-right">
                <Button type="primary" icon={<PlusOutlined />} onClick={startNew}>
                    {t('nav.newEstimate')}
                </Button>
                <Tooltip title={settings.theme === 'dark' ? t('settings.light') : t('settings.dark')}>
                    <Button
                        type="text"
                        icon={settings.theme === 'dark' ? <SunOutlined /> : <MoonOutlined />}
                        onClick={() => setTheme(settings.theme === 'dark' ? 'light' : 'dark')}
                        aria-label={t('common.toggleTheme')}
                    />
                </Tooltip>
            </div>
        </Header>
    )
}
