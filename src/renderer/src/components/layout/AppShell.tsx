import type { ReactNode } from 'react'
import { Layout } from 'antd'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

const { Content } = Layout

interface AppShellProps {
    children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
    return (
        <Layout style={{ height: '100vh' }}>
            <Sidebar />
            <Layout>
                <Topbar />
                <Content style={{ padding: 24, overflow: 'auto' }}>
                    {children}
                </Content>
            </Layout>
        </Layout>
    )
}
