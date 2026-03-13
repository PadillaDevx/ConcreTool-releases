import React, { useEffect } from 'react'
import { Row, Col, Card, Statistic, Input, Table, Button, Space, Spin, Skeleton } from 'antd'
import {
    DollarOutlined,
    FileTextOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    PlusOutlined
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useEstimatesListStore } from '../store/estimatesListStore'
import { useEstimateActions } from '../hooks/useEstimateActions'
import { useEstimateColumns } from '../hooks/useEstimateColumns'
import { useCurrency } from '../hooks/useCurrency'
import { StatusBadge } from '../components/ui/StatusBadge'
import { getEffectiveStatus } from '../utils/constants'
import { C } from '../utils/colors'
import type { EstimateRow, EstimateStatus } from '../types/estimate'

const { Search } = Input

export function Dashboard() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { rows, isLoading, load, search } = useEstimatesListStore()
    const { duplicateEstimate, deleteEstimate, startNew } = useEstimateActions()
    const { format } = useCurrency()

    const columns = useEstimateColumns({
        onDuplicate: (id) => duplicateEstimate(id),
        onDelete: async (id) => { await deleteEstimate(id); load() },
        extraColumns: [
            {
                title: t('common.status'),
                dataIndex: 'status',
                key: 'status',
                width: 120,
                render: (v: EstimateStatus, record: EstimateRow) => <StatusBadge status={getEffectiveStatus(record)} />
            }
        ]
    })

    useEffect(() => {
        load()
    }, [load])

    // Stats
    const thisMonth = new Date().toISOString().slice(0, 7)
    const monthRows = rows.filter((r) => r.created_at?.startsWith(thisMonth) && r.status === 'approved')
    const totalMonth = monthRows.reduce((s, r) => s + r.total_amount, 0)
    const active = rows.filter((r) => r.status === 'pending' || r.status === 'sent').length
    const approved = rows.filter((r) => r.status === 'approved').length
    const expired = rows.filter((r) => getEffectiveStatus(r) === 'expired').length

    // Monthly revenue chart data (last 6 months, approved only)
    const monthlyData = Array.from({ length: 6 }, (_, i) => {
        const d = new Date()
        d.setDate(1)
        d.setMonth(d.getMonth() - (5 - i))
        const key = d.toISOString().slice(0, 7)
        const label = d.toLocaleDateString('en-US', { month: 'short' })
        const amount = rows
            .filter((r) => r.created_at?.startsWith(key) && r.status === 'approved')
            .reduce((s, r) => s + r.total_amount, 0)
        return { key, label, amount }
    })
    const maxMonthly = Math.max(...monthlyData.map((m) => m.amount), 1)

    return (
        <div>
            {/* Stats */}
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} sm={6}>
                    <Card className="stat-card">
                        {isLoading ? <Skeleton active paragraph={false} /> : (
                            <Statistic
                                title={t('dashboard.totalMonth')}
                                value={totalMonth}
                                formatter={(v) => format(Number(v))}
                                prefix={<DollarOutlined />}
                                valueStyle={{ color: C.success, fontWeight: 700 }}
                            />
                        )}
                    </Card>
                </Col>
                <Col xs={24} sm={6}>
                    <Card className="stat-card">
                        {isLoading ? <Skeleton active paragraph={false} /> : (
                            <Statistic
                                title={t('dashboard.activeEstimates')}
                                value={active}
                                prefix={<FileTextOutlined />}
                                valueStyle={{ fontWeight: 700 }}
                            />
                        )}
                    </Card>
                </Col>
                <Col xs={24} sm={6}>
                    <Card className="stat-card">
                        {isLoading ? <Skeleton active paragraph={false} /> : (
                            <Statistic
                                title={t('dashboard.approved')}
                                value={approved}
                                prefix={<CheckCircleOutlined />}
                                valueStyle={{ color: C.successLight, fontWeight: 700 }}
                            />
                        )}
                    </Card>
                </Col>
                <Col xs={24} sm={6}>
                    <Card className="stat-card">
                        {isLoading ? <Skeleton active paragraph={false} /> : (
                            <Statistic
                                title={t('dashboard.expired')}
                                value={expired}
                                prefix={<ClockCircleOutlined />}
                                valueStyle={{ color: C.expired, fontWeight: 700 }}
                            />
                        )}
                    </Card>
                </Col>
            </Row>

            {/* Monthly revenue chart */}
            <Card
                size="small"
                title={t('dashboard.monthlyRevenue')}
                style={{ marginBottom: 24 }}
            >
                {isLoading ? (
                    <Skeleton active paragraph={{ rows: 3 }} title={false} />
                ) : (
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 80, padding: '0 4px' }}>
                        {monthlyData.map((m) => (
                            <div
                                key={m.key}
                                style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}
                            >
                                <div
                                    title={format(m.amount)}
                                    style={{
                                        width: '100%',
                                        height: Math.max(4, (m.amount / maxMonthly) * 56),
                                        background: m.key === thisMonth ? C.success : C.info,
                                        borderRadius: '3px 3px 0 0',
                                        opacity: m.amount === 0 ? 0.2 : 1,
                                        transition: 'height 0.3s ease'
                                    }}
                                />
                                <span style={{ fontSize: 11, opacity: 0.6, whiteSpace: 'nowrap' }}>{m.label}</span>
                            </div>
                        ))}
                    </div>
                )}
            </Card>

            {/* Recent estimates */}
            <Card
                title={t('dashboard.recentEstimates')}
                extra={
                    <Space>
                        <Search
                            placeholder={t('common.search')}
                            allowClear
                            onSearch={search}
                            onChange={(e) => !e.target.value && load()}
                            style={{ width: 280 }}
                            size="small"
                        />
                        <Button type="link" size="small" onClick={() => navigate('/history')}>
                            {t('dashboard.viewAll')}
                        </Button>
                    </Space>
                }
            >
                <Spin spinning={isLoading}>
                    <Table
                        rowKey="id"
                        columns={columns}
                        dataSource={rows.slice(0, 10)}
                        pagination={false}
                        size="small"
                        locale={{
                            emptyText: (
                                <div className="py-8 text-center">
                                    <FileTextOutlined style={{ fontSize: 32, opacity: 0.3, marginBottom: 8 }} />
                                    <p className="text-gray-400 mb-3">{t('common.noData')}</p>
                                    <Button type="primary" icon={<PlusOutlined />} onClick={startNew} size="small">
                                        {t('common.createFirst')}
                                    </Button>
                                </div>
                            )
                        }}
                    />
                </Spin>
            </Card>
        </div>
    )
}
