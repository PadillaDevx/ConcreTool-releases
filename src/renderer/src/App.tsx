import React, { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider, Spin, theme as antdTheme } from 'antd'
import { useSettingsStore } from './store/settingsStore'
import { lightTheme, darkTheme } from './theme'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AppShell } from './components/layout/AppShell'
import { Dashboard } from './pages/Dashboard'
import { NewEstimate } from './pages/NewEstimate'
import { History } from './pages/History'
import { Templates } from './pages/Templates'
import { Settings } from './pages/Settings'

export default function App() {
    const { settings, isLoading, loadSettings } = useSettingsStore()

    // Load settings from electron-store on first load
    useEffect(() => { loadSettings() }, [loadSettings])

    const isDark = settings.theme === 'dark'
    const antThemeConfig = isDark
        ? { ...darkTheme, algorithm: antdTheme.darkAlgorithm }
        : { ...lightTheme, algorithm: antdTheme.defaultAlgorithm }

    if (isLoading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: isDark ? '#0e1420' : '#f0f4fa' }}>
                <Spin size="large" />
            </div>
        )
    }

    return (
        <ErrorBoundary>
            <ConfigProvider theme={antThemeConfig}>
                <HashRouter>
                    <AppShell>
                        <Routes>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/estimate/new" element={<NewEstimate />} />
                            <Route path="/estimate/:id" element={<NewEstimate />} />
                            <Route path="/history" element={<History />} />
                            <Route path="/templates" element={<Templates />} />
                            <Route path="/settings" element={<Settings />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </AppShell>
                </HashRouter>
            </ConfigProvider>
        </ErrorBoundary>
    )
}
