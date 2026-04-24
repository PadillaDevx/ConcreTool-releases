import React, { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { App as AntApp, ConfigProvider, Spin, theme as antdTheme } from 'antd'
import { AppHolder, getModal } from './utils/appHolder'
import { ExclamationCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useSettingsStore } from './store/settingsStore'
import { useEstimateStore } from './store/estimateStore'
import { lightTheme, darkTheme } from './theme'
import { C } from './utils/colors'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AppShell } from './components/layout/AppShell'
import { Dashboard } from './pages/Dashboard'
import { NewEstimate } from './pages/NewEstimate'
import { History } from './pages/History'
import { Clients } from './pages/Clients'
import { Workers } from './pages/Workers'
import { Templates } from './pages/Templates'
import { Settings } from './pages/Settings'
import { useAutoUpdater } from './hooks/useAutoUpdater'

/** Hook: show native Electron context menu on right-click (works with Mac trackpad) */
function useContextMenu() {
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            e.preventDefault()
            const target = e.target as HTMLElement
            const isEditable = !!target.closest('input, textarea, [contenteditable]')
            window.electronAPI.system.showContextMenu(
                Math.round(e.clientX),
                Math.round(e.clientY),
                isEditable
            )
        }
        window.addEventListener('contextmenu', handler)
        return () => window.removeEventListener('contextmenu', handler)
    }, [])
}

/** Hook: intercept Electron window close when the estimate has unsaved changes */
function useCloseGuard() {
    const { t } = useTranslation()

    useEffect(() => {
        const cleanup = window.electronAPI.system.onCloseRequested(() => {
            const { isDirty } = useEstimateStore.getState()
            if (!isDirty) {
                window.electronAPI.system.confirmClose()
                return
            }
            getModal().confirm({
                title: t('common.unsavedTitle'),
                content: t('common.unsavedMessage'),
                icon: <ExclamationCircleOutlined style={{ color: C.warning, fontSize: 20 }} />,
                width: 440,
                centered: true,
                okText: t('common.discard'),
                cancelText: t('common.stay'),
                okButtonProps: { danger: true, size: 'large' },
                cancelButtonProps: { size: 'large' },
                onOk: () => {
                    window.electronAPI.system.confirmClose()
                }
            })
        })
        return cleanup
    }, [t])
}

export default function App() {
    const { settings, isLoading, loadSettings } = useSettingsStore()

    // Load settings from electron-store on first load
    useEffect(() => { loadSettings() }, [loadSettings])

    // Native right-click context menu (Mac trackpad + mouse)
    useContextMenu()

    // Intercept window close when estimate has unsaved changes
    useCloseGuard()

    // Auto-updater: SweetAlert2 modals for update lifecycle
    useAutoUpdater()

    const isDark = settings.theme === 'dark'
    const antThemeConfig = isDark
        ? { ...darkTheme, algorithm: antdTheme.darkAlgorithm }
        : { ...lightTheme, algorithm: antdTheme.defaultAlgorithm }

    if (isLoading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: isDark ? C.darkBg : C.lightBg }}>
                <Spin size="large" />
            </div>
        )
    }

    return (
        <ErrorBoundary>
            <ConfigProvider theme={antThemeConfig}>
                <AntApp>
                    <AppHolder />
                    <HashRouter>
                        <AppShell>
                            <Routes>
                                <Route path="/" element={<Dashboard />} />
                                <Route path="/estimate/new" element={<NewEstimate />} />
                                <Route path="/estimate/:id" element={<NewEstimate />} />
                                <Route path="/history" element={<History />} />
                                <Route path="/clients" element={<Clients />} />
                                <Route path="/workers" element={<Workers />} />
                                <Route path="/templates" element={<Templates />} />
                                <Route path="/settings" element={<Settings />} />
                                <Route path="*" element={<Navigate to="/" replace />} />
                            </Routes>
                        </AppShell>
                    </HashRouter>
                </AntApp>
            </ConfigProvider>
        </ErrorBoundary>
    )
}
