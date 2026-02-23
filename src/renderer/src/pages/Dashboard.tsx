import React, { useEffect } from 'react'
import { Row, Col, Card, Statistic, Input, Table, Button, Space, Spin } from 'antd'
import {
    DollarOutlined,
    FileTextOutlined,
    CheckCircleOutlined,
    PlusOutlined
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useEstimatesListStore } from '../store/estimatesListStore'
import { useEstimateActions } from '../hooks/useEstimateActions'
import { useEstimateColumns } from '../hooks/useEstimateColumns'
import { useCurrency } from '../hooks/useCurrency'
import { StatusBadge } from '../components/ui/StatusBadge'
import type { EstimateStatus } from '../types/estimate'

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
                render: (v: EstimateStatus) => <StatusBadge status={v} />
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

    return (
        <div>
            {/* Stats */}
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} sm={8}>
                    <Card className="stat-card">
                        <Statistic
                            title={t('dashboard.totalMonth')}
                            value={totalMonth}
                            formatter={(v) => format(Number(v))}
                            prefix={<DollarOutlined />}
                            valueStyle={{ color: '#22c55e', fontWeight: 700 }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={8}>
                    <Card className="stat-card">
                        <Statistic
                            title={t('dashboard.activeEstimates')}
                            value={active}
                            prefix={<FileTextOutlined />}
                            valueStyle={{ fontWeight: 700 }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={8}>
                    <Card className="stat-card">
                        <Statistic
                            title={t('dashboard.approved')}
                            value={approved}
                            prefix={<CheckCircleOutlined />}
                            valueStyle={{ color: '#4ade80', fontWeight: 700 }}
                        />
                    </Card>
                </Col>
            </Row>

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
