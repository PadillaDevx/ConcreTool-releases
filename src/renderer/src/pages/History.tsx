import React, { useEffect, useState } from 'react'
import {
    Card, Table, Button, Input, Select, DatePicker,
    Typography, Spin, Row, Col, Dropdown
} from 'antd'
import { DownOutlined, FilterOutlined, FileExcelOutlined, FilePdfOutlined, ExportOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimatesListStore } from '../store/estimatesListStore'
import { useEstimateActions, rowToEstimate } from '../hooks/useEstimateActions'
import { useEstimateColumns } from '../hooks/useEstimateColumns'
import { useContract } from '../hooks/useContract'
import { useLedgerExport } from '../hooks/useLedgerExport'
import { StatusBadge } from '../components/ui/StatusBadge'
import { confirmAction, notifySuccess } from '../utils/appModals'
import { PROJECT_TYPES, STATUS_OPTIONS, STATUS_CHANGE_OPTIONS, getEffectiveStatus } from '../utils/constants'
import type { EstimateRow, EstimateStatus } from '../types/estimate'
import type { Dayjs } from 'dayjs'

const { Search } = Input
const { Title } = Typography
const { RangePicker } = DatePicker

export function History() {
    const { t } = useTranslation()
    const { rows, total, isLoading, load, search, setFilters, setSelectedIds, selectedIds, deleteEstimate: storeDelete, updateEstimateStatus, page, setPage, pageSize, setPageSize } = useEstimatesListStore()
    const { duplicateEstimate } = useEstimateActions()
    const { generateAndSaveContract } = useContract()
    const { exportLedger } = useLedgerExport()
    const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
    const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined)
    const [searchValue, setSearchValue] = useState('')
    const [dateRange, setDateRange] = useState<[string, string] | null>(null)

    const hasActiveFilters = !!statusFilter || !!typeFilter || !!searchValue || !!dateRange

    const clearAllFilters = () => {
        setStatusFilter(undefined)
        setTypeFilter(undefined)
        setSearchValue('')
        setDateRange(null)
        setFilters({ status: '', projectType: '', dateFrom: undefined, dateTo: undefined })
        load()
    }

    const handleDateRangeChange = (dates: [Dayjs | null, Dayjs | null] | null, dateStrings: [string, string]) => {
        const from = dateStrings[0] || undefined
        const to = dateStrings[1] || undefined
        setDateRange(from && to ? [from, to] : null)
        setFilters({ dateFrom: from, dateTo: to })
    }

    const handleExport = (format: 'pdf' | 'excel') => {
        const from = dateRange?.[0] || rows[rows.length - 1]?.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10)
        const to = dateRange?.[1] || rows[0]?.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10)
        exportLedger(rows, from, to, format)
    }

    useEffect(() => {
        load()
    }, [load])

    const handleStatusChange = async (record: EstimateRow, newStatus: string) => {
        await updateEstimateStatus(record.id, newStatus)
        notifySuccess(t('history.statusChanged'))

        if (newStatus === 'approved') {
            confirmAction({
                title: t('contract.generateTitle'),
                content: t('contract.generateMessage'),
                okText: t('common.yes'),
                cancelText: t('common.no'),
                onOk: async () => {
                    try {
                        const row = await window.electronAPI.estimates.get(record.id) as unknown as EstimateRow
                        if (row) {
                            await generateAndSaveContract(rowToEstimate(row))
                        }
                    } catch (err) {
                        console.error('Failed to generate contract:', err)
                    }
                }
            })
        }
    }

    const columns = useEstimateColumns({
        showTypeTag: true,
        onDuplicate: (id) => duplicateEstimate(id),
        onDelete: async (id) => { await storeDelete(id) },
        extraColumns: [
            {
                title: t('common.status'),
                dataIndex: 'status',
                key: 'status',
                width: 170,
                render: (v: EstimateStatus, record: EstimateRow) => {
                    const effective = getEffectiveStatus(record)
                    return (
                        <Dropdown
                            trigger={['click']}
                            disabled={effective === 'expired'}
                            menu={{
                                items: STATUS_CHANGE_OPTIONS.map((s) => ({
                                    key: s,
                                    label: t(`status.${s}`),
                                    disabled: s === effective
                                })),
                                onClick: ({ key }) => handleStatusChange(record, key)
                            }}
                        >
                            <span
                                className="cursor-pointer inline-flex items-center gap-1"
                                role="button"
                                tabIndex={0}
                                aria-label={t('common.status')}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.currentTarget.click() }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <StatusBadge status={effective} />
                                {effective !== 'expired' && <DownOutlined style={{ fontSize: 10, opacity: 0.5 }} />}
                            </span>
                        </Dropdown>
                    )
                }
            }
        ]
    })

    return (
        <div>
            <Title level={4} className="mb-4">{t('history.title')}</Title>

            <Card className="mb-4">
                <Row gutter={[12, 12]} align="middle">
                    <Col xs={24} sm={7}>
                        <Search
                            placeholder={t('common.search')}
                            allowClear
                            value={searchValue}
                            onChange={(e) => {
                                setSearchValue(e.target.value)
                                if (!e.target.value) load()
                            }}
                            onSearch={search}
                        />
                    </Col>
                    <Col xs={12} sm={4}>
                        <Select
                            placeholder={t('history.allStatuses')}
                            allowClear
                            value={statusFilter}
                            style={{ width: '100%' }}
                            onChange={(v) => {
                                setStatusFilter(v)
                                setFilters({ status: v ?? '' })
                            }}
                            options={STATUS_OPTIONS.map((s) => ({ value: s, label: t(`status.${s}`) }))}
                        />
                    </Col>
                    <Col xs={12} sm={4}>
                        <Select
                            placeholder={t('history.allTypes')}
                            allowClear
                            value={typeFilter}
                            style={{ width: '100%' }}
                            onChange={(v) => {
                                setTypeFilter(v)
                                setFilters({ projectType: v ?? '' })
                            }}
                            options={PROJECT_TYPES.map((s) => ({ value: s, label: t(`projectTypes.${s}`) }))}
                        />
                    </Col>
                    <Col xs={24} sm={6}>
                        <RangePicker
                            style={{ width: '100%' }}
                            onChange={handleDateRangeChange}
                        />
                    </Col>
                    <Col xs={24} sm={3}>
                        <Dropdown
                            menu={{
                                items: [
                                    {
                                        key: 'pdf',
                                        icon: <FilePdfOutlined />,
                                        label: t('ledger.exportPDF')
                                    },
                                    {
                                        key: 'excel',
                                        icon: <FileExcelOutlined />,
                                        label: t('ledger.exportExcel')
                                    }
                                ],
                                onClick: ({ key }) => handleExport(key as 'pdf' | 'excel')
                            }}
                            disabled={rows.length === 0}
                        >
                            <Button
                                icon={<ExportOutlined />}
                                type="primary"
                                ghost
                                block
                            >
                                {t('ledger.export')} <DownOutlined />
                            </Button>
                        </Dropdown>
                    </Col>
                    {hasActiveFilters && (
                        <Col xs={24} sm={3}>
                            <Button
                                type="text"
                                icon={<FilterOutlined />}
                                onClick={clearAllFilters}
                                size="small"
                                danger
                            >
                                {t('history.clearFilters')}
                            </Button>
                        </Col>
                    )}
                </Row>
            </Card>

            <Spin spinning={isLoading}>
                <Table
                    rowKey="id"
                    rowSelection={{ selectedRowKeys: selectedIds, onChange: (keys) => setSelectedIds(keys as number[]) }}
                    columns={columns}
                    dataSource={rows}
                    size="small"
                    pagination={{
                        current: page,
                        pageSize,
                        total,
                        showSizeChanger: true,
                        pageSizeOptions: ['10', '20', '50'],
                        onChange: (p, ps) => { setPage(p); setPageSize(ps) }
                    }}
                    locale={{
                        emptyText: hasActiveFilters ? (
                            <div className="py-8 text-center">
                                <FilterOutlined style={{ fontSize: 32, opacity: 0.3, marginBottom: 8 }} />
                                <p className="text-gray-400 mb-3">{t('history.noResults')}</p>
                                <Button type="text" size="small" danger onClick={clearAllFilters}>
                                    {t('history.clearFilters')}
                                </Button>
                            </div>
                        ) : t('common.noData')
                    }}
                />
            </Spin>
        </div>
    )
}
