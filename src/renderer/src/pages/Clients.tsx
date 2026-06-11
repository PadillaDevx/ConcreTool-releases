import React, { useEffect, useState, useCallback } from 'react'
import {
    Button, Input, Table, Drawer, Form, Space, Typography, Tooltip,
    Row, Col, Divider, Empty, Spin
} from 'antd'
import {
    PlusOutlined, EditOutlined, DeleteOutlined, HistoryOutlined,
    FilePdfOutlined, FileExcelOutlined, SearchOutlined
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useClientsStore, type ClientRow } from '../store/clientsStore'
import { useSettingsStore } from '../store/settingsStore'
import { confirmDanger, notifySuccess, notifyError } from '../utils/appModals'
import { ClientPDF } from '../utils/clientPdfTemplate'
import { generateClientExcel } from '../utils/clientExcel'
import { formatDate } from '../utils/dates'
import { formatMoney } from '../utils/currency'
import { savePdfFile, saveExcelFile } from '../utils/exportFile'
import type { EstimateRow } from '../types/estimate'
import type { ColumnsType } from 'antd/es/table'
import { C } from '../utils/colors'

const { Title, Text } = Typography
const { Search } = Input

export function Clients() {
    const { t } = useTranslation()
    const { clients, isLoading, load, saveClient, updateClient, deleteClient, setSearch } = useClientsStore()
    const settings = useSettingsStore((s) => s.settings)

    const [form] = Form.useForm()
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [editingClient, setEditingClient] = useState<ClientRow | null>(null)
    const [drawerLoading, setDrawerLoading] = useState(false)

    const [historyOpen, setHistoryOpen] = useState(false)
    const [historyClient, setHistoryClient] = useState<ClientRow | null>(null)
    const [historyEstimates, setHistoryEstimates] = useState<EstimateRow[]>([])
    const [historyLoading, setHistoryLoading] = useState(false)
    const [exporting, setExporting] = useState(false)

    useEffect(() => { load() }, [load])

    // ── CRUD handlers ──────────────────────────────────────────────────────────
    const openAdd = () => {
        setEditingClient(null)
        form.resetFields()
        setDrawerOpen(true)
    }

    const openEdit = (client: ClientRow) => {
        setEditingClient(client)
        form.setFieldsValue({
            name: client.name,
            phone: client.phone,
            address: client.address,
            city: client.city,
            state: client.state,
            zip: client.zip,
            country: client.country
        })
        setDrawerOpen(true)
    }

    const handleDrawerSave = async () => {
        try {
            const values = await form.validateFields()
            setDrawerLoading(true)
            if (editingClient) {
                await updateClient(editingClient.id, values)
                notifySuccess(t('clients.saved'))
            } else {
                await saveClient(values)
                notifySuccess(t('clients.saved'))
            }
            setDrawerOpen(false)
            form.resetFields()
        } catch (err: unknown) {
            if (err && typeof err === 'object' && 'errorFields' in err) return // validation only
            notifyError(editingClient ? t('clients.updateFailed') : t('clients.saveFailed'))
        } finally {
            setDrawerLoading(false)
        }
    }

    const handleDelete = (client: ClientRow) => {
        confirmDanger({
            title: t('clients.deleteConfirm'),
            content: client.name,
            onOk: async () => {
                try {
                    await deleteClient(client.id)
                    notifySuccess(t('clients.deleted'))
                } catch {
                    notifyError(t('clients.deleteFailed'))
                }
            }
        })
    }

    // ── History ────────────────────────────────────────────────────────────────
    const openHistory = useCallback(async (client: ClientRow) => {
        setHistoryClient(client)
        setHistoryOpen(true)
        setHistoryLoading(true)
        try {
            const rows = await window.electronAPI.estimates.list({ limit: 500 })
            const filtered = (rows as unknown as EstimateRow[]).filter(
                (r) => r.client_name?.toLowerCase() === client.name.toLowerCase()
            )
            filtered.sort((a, b) => b.created_at.localeCompare(a.created_at))
            setHistoryEstimates(filtered)
        } catch {
            setHistoryEstimates([])
        } finally {
            setHistoryLoading(false)
        }
    }, [])

    const handleExportPDF = async () => {
        if (!historyClient) return
        setExporting(true)
        try {
            const logoDataUrl = await window.electronAPI.system.readFileAsDataUrl(settings.company.logoPath).catch(() => undefined)
            const doc = ClientPDF({ client: historyClient, estimates: historyEstimates, settings, logoDataUrl })
            const slug = historyClient.name.replace(/\s+/g, '_').slice(0, 30)
            const result = await savePdfFile(doc, `Client_${slug}.pdf`)
            if (result.canceled) return
            if (!result.success) { notifyError(t('clients.exportFailed')); return }
            notifySuccess(t('pdf.saved'))
        } catch {
            notifyError(t('clients.exportFailed'))
        } finally {
            setExporting(false)
        }
    }

    const handleExportExcel = async () => {
        if (!historyClient) return
        setExporting(true)
        try {
            const buffer = await generateClientExcel(historyClient, historyEstimates, settings)
            const slug = historyClient.name.replace(/\s+/g, '_').slice(0, 30)
            const result = await saveExcelFile(buffer, `Client_${slug}.xlsx`)
            if (result.canceled) return
            if (!result.success) { notifyError(t('clients.exportFailed')); return }
            notifySuccess(t('ledger.saved'))
        } catch {
            notifyError(t('clients.exportFailed'))
        } finally {
            setExporting(false)
        }
    }

    // ── Table columns ──────────────────────────────────────────────────────────
    const columns: ColumnsType<ClientRow> = [
        {
            title: t('common.name'),
            dataIndex: 'name',
            key: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name)
        },
        {
            title: t('clients.phone'),
            dataIndex: 'phone',
            key: 'phone',
            render: (v: string) => v || '—'
        },
        {
            title: t('clients.city'),
            key: 'location',
            render: (_: unknown, r: ClientRow) =>
                [r.city, r.state].filter(Boolean).join(', ') || '—'
        },
        {
            title: t('clients.createdAt'),
            dataIndex: 'created_at',
            key: 'created_at',
            render: (v: string) => formatDate(v, settings.language),
            sorter: (a, b) => a.created_at.localeCompare(b.created_at),
            defaultSortOrder: 'descend'
        },
        {
            title: t('common.actions'),
            key: 'actions',
            width: 150,
            render: (_: unknown, record: ClientRow) => (
                <Space size={4}>
                    <Tooltip title={t('common.edit')}>
                        <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
                    </Tooltip>
                    <Tooltip title={t('clients.history')}>
                        <Button size="small" icon={<HistoryOutlined />} onClick={() => openHistory(record)} />
                    </Tooltip>
                    <Tooltip title={t('common.delete')}>
                        <Button size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)} />
                    </Tooltip>
                </Space>
            )
        }
    ]

    const historyColumns: ColumnsType<EstimateRow> = [
        {
            title: t('common.date'),
            dataIndex: 'created_at',
            key: 'date',
            render: (v: string) => formatDate(v, settings.language),
            width: 110
        },
        {
            title: t('estimate.number'),
            dataIndex: 'estimate_number',
            key: 'num',
            width: 110
        },
        {
            title: t('client.projectType'),
            dataIndex: 'project_type',
            key: 'type',
            render: (v: string) => v ? t(`projectTypes.${v}`) : '—'
        },
        {
            title: t('common.status'),
            dataIndex: 'status',
            key: 'status',
            render: (v: string) => v ? t(`status.${v}`) : '—',
            width: 100
        },
        {
            title: t('common.total'),
            dataIndex: 'total_amount',
            key: 'total',
            align: 'right',
            render: (v: number) => {
                if (!v) return '—'
                return formatMoney(v, settings.currency)
            }
        }
    ]

    return (
        <div style={{ padding: '24px 24px 0' }}>
            {/* Page title + action */}
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Title level={3} style={{ margin: 0 }}>{t('clients.title')}</Title>
                </Col>
                <Col>
                    <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
                        {t('clients.addClient')}
                    </Button>
                </Col>
            </Row>

            {/* Search bar */}
            <Search
                placeholder={t('clients.searchPlaceholder')}
                allowClear
                style={{ maxWidth: 360, marginBottom: 16 }}
                prefix={<SearchOutlined />}
                onChange={(e) => {
                    const q = e.target.value
                    setSearch(q)
                    load(q)
                }}
            />

            {/* Clients table */}
            <Table<ClientRow>
                rowKey="id"
                columns={columns}
                dataSource={clients}
                loading={isLoading}
                size="small"
                pagination={{ pageSize: 20, showSizeChanger: false }}
                locale={{ emptyText: <Empty description={t('clients.noClients')} /> }}
            />

            {/* Add / Edit Drawer */}
            <Drawer
                title={editingClient ? t('clients.editClient') : t('clients.addClient')}
                open={drawerOpen}
                onClose={() => { setDrawerOpen(false); form.resetFields() }}
                width={460}
                footer={
                    <Space style={{ float: 'right' }}>
                        <Button onClick={() => { setDrawerOpen(false); form.resetFields() }}>
                            {t('common.cancel')}
                        </Button>
                        <Button type="primary" loading={drawerLoading} onClick={handleDrawerSave}>
                            {t('common.save')}
                        </Button>
                    </Space>
                }
            >
                <Form form={form} layout="vertical" requiredMark={false}>
                    <Form.Item
                        name="name"
                        label={t('common.name')}
                        rules={[{ required: true, whitespace: true, message: ' ' }]}
                    >
                        <Input placeholder={t('client.namePlaceholder')} maxLength={120} onFocus={(e) => e.target.select()} />
                    </Form.Item>
                    <Form.Item name="phone" label={t('clients.phone')}>
                        <Input placeholder={t('clients.phonePlaceholder')} maxLength={30} onFocus={(e) => e.target.select()} />
                    </Form.Item>
                    <Form.Item name="address" label={t('clients.address')}>
                        <Input placeholder={t('clients.addressPlaceholder')} maxLength={200} onFocus={(e) => e.target.select()} />
                    </Form.Item>
                    <Row gutter={12}>
                        <Col span={12}>
                            <Form.Item name="city" label={t('clients.city')}>
                                <Input placeholder={t('clients.cityPlaceholder')} maxLength={80} onFocus={(e) => e.target.select()} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="state" label={t('clients.state')}>
                                <Input placeholder={t('clients.statePlaceholder')} maxLength={80} onFocus={(e) => e.target.select()} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={12}>
                        <Col span={12}>
                            <Form.Item name="zip" label={t('clients.zip')}>
                                <Input placeholder={t('clients.zipPlaceholder')} maxLength={20} onFocus={(e) => e.target.select()} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="country" label={t('clients.country')}>
                                <Input placeholder={t('clients.countryPlaceholder')} maxLength={80} onFocus={(e) => e.target.select()} />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Drawer>

            {/* History Drawer */}
            <Drawer
                title={historyClient ? t('clients.historyFor', { name: historyClient.name }) : t('clients.history')}
                open={historyOpen}
                onClose={() => setHistoryOpen(false)}
                width={680}
                extra={
                    <Space>
                        <Button
                            icon={<FilePdfOutlined />}
                            loading={exporting}
                            disabled={historyEstimates.length === 0}
                            onClick={handleExportPDF}
                        >
                            {t('clients.exportPDF')}
                        </Button>
                        <Button
                            icon={<FileExcelOutlined />}
                            loading={exporting}
                            disabled={historyEstimates.length === 0}
                            onClick={handleExportExcel}
                        >
                            {t('clients.exportExcel')}
                        </Button>
                    </Space>
                }
            >
                {historyClient && (
                    <div style={{ marginBottom: 16 }}>
                        {historyClient.phone && (
                            <Text type="secondary">{t('clients.phone')}: {historyClient.phone}</Text>
                        )}
                        {historyClient.phone && historyClient.address && <Divider type="vertical" />}
                        {historyClient.address && (
                            <Text type="secondary">
                                {[historyClient.address, historyClient.city, historyClient.state].filter(Boolean).join(', ')}
                            </Text>
                        )}
                    </div>
                )}

                {historyLoading ? (
                    <Spin style={{ display: 'block', marginTop: 40 }} />
                ) : (
                    <Table<EstimateRow>
                        rowKey="id"
                        columns={historyColumns}
                        dataSource={historyEstimates}
                        size="small"
                        pagination={{ pageSize: 15, showSizeChanger: false }}
                        locale={{ emptyText: <Empty description={t('clients.noEstimates')} /> }}
                        summary={(pageData) => {
                            const total = pageData.reduce((s, r) => s + (r.total_amount || 0), 0)
                            if (!total) return null
                            const fmtTotal = formatMoney(total, settings.currency)
                            return (
                                <Table.Summary.Row>
                                    <Table.Summary.Cell index={0} colSpan={4} align="right">
                                        <strong>{t('ledger.grandTotal')}</strong>
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={1} align="right">
                                        <strong style={{ color: C.brand }}>{fmtTotal}</strong>
                                    </Table.Summary.Cell>
                                </Table.Summary.Row>
                            )
                        }}
                    />
                )}
            </Drawer>
        </div>
    )
}
