import React, { useEffect, useState, useCallback } from 'react'
import {
    Button, Input, Table, Drawer, Form, Space, Typography, Tabs,
    Row, Col, Select, DatePicker, InputNumber, Empty, Spin, Radio,
    Statistic, Divider, Tooltip
} from 'antd'
import {
    PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined,
    FilePdfOutlined, FileExcelOutlined, TeamOutlined
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import dayjs, { type Dayjs } from 'dayjs'
import { useWorkersStore } from '../store/workersStore'
import { useSettingsStore } from '../store/settingsStore'
import { confirmDanger, notifySuccess, notifyError } from '../utils/appModals'
import { PayrollPDF } from '../utils/payrollPdfTemplate'
import { generatePayrollExcel } from '../utils/payrollExcel'
import { formatMoney } from '../utils/currency'
import { savePdfFile, saveExcelFile } from '../utils/exportFile'
import type { Worker, WorkEntry } from '../types/worker'
import type { ColumnsType } from 'antd/es/table'
import { C } from '../utils/colors'

const { Title, Text } = Typography
const { RangePicker } = DatePicker

type PeriodTab = 'weekly' | 'biweekly' | 'monthly' | 'custom'

function getPeriodRange(tab: PeriodTab, customRange: [Dayjs | null, Dayjs | null]): [string, string] {
    const today = dayjs()
    switch (tab) {
        case 'weekly':
            return [today.startOf('week').format('YYYY-MM-DD'), today.endOf('week').format('YYYY-MM-DD')]
        case 'biweekly': {
            const day = today.date()
            if (day <= 15) {
                return [today.startOf('month').format('YYYY-MM-DD'), today.date(15).format('YYYY-MM-DD')]
            } else {
                return [today.date(16).format('YYYY-MM-DD'), today.endOf('month').format('YYYY-MM-DD')]
            }
        }
        case 'monthly':
            return [today.startOf('month').format('YYYY-MM-DD'), today.endOf('month').format('YYYY-MM-DD')]
        case 'custom': {
            const from = customRange[0]?.format('YYYY-MM-DD') ?? today.startOf('month').format('YYYY-MM-DD')
            const to = customRange[1]?.format('YYYY-MM-DD') ?? today.format('YYYY-MM-DD')
            return [from, to]
        }
    }
}

export function Workers() {
    const { t } = useTranslation()
    const {
        workers, entries, isLoadingWorkers, isLoadingEntries,
        loadWorkers, saveWorker, updateWorker, deleteWorker,
        loadEntries, saveEntry, updateEntry, deleteEntry
    } = useWorkersStore()
    const settings = useSettingsStore((s) => s.settings)

    // ── Workers tab state
    const [workerSearch, setWorkerSearch] = useState('')
    const [workerDrawerOpen, setWorkerDrawerOpen] = useState(false)
    const [editingWorker, setEditingWorker] = useState<Worker | null>(null)
    const [workerDrawerLoading, setWorkerDrawerLoading] = useState(false)
    const [workerForm] = Form.useForm()

    // ── Log tab state
    const [logWorkerFilter, setLogWorkerFilter] = useState<number | undefined>(undefined)
    const [logDateRange, setLogDateRange] = useState<[Dayjs | null, Dayjs | null]>([null, null])
    const [entryDrawerOpen, setEntryDrawerOpen] = useState(false)
    const [editingEntry, setEditingEntry] = useState<WorkEntry | null>(null)
    const [entryDrawerLoading, setEntryDrawerLoading] = useState(false)
    const [entryForm] = Form.useForm()

    // ── Payroll tab state
    const [periodTab, setPeriodTab] = useState<PeriodTab>('monthly')
    const [customRange, setCustomRange] = useState<[Dayjs | null, Dayjs | null]>([null, null])
    const [payrollEntries, setPayrollEntries] = useState<WorkEntry[]>([])
    const [payrollLoading, setPayrollLoading] = useState(false)
    const [exporting, setExporting] = useState(false)

    useEffect(() => { loadWorkers() }, [loadWorkers])

    useEffect(() => {
        loadEntries({
            workerId: logWorkerFilter,
            dateFrom: logDateRange[0]?.format('YYYY-MM-DD'),
            dateTo: logDateRange[1]?.format('YYYY-MM-DD')
        })
    }, [loadEntries, logWorkerFilter, logDateRange])

    // ── Worker CRUD ────────────────────────────────────────────────────────────
    const openAddWorker = () => {
        setEditingWorker(null)
        workerForm.resetFields()
        workerForm.setFieldsValue({ defaultPayMode: 'day', defaultPayRate: 0 })
        setWorkerDrawerOpen(true)
    }

    const openEditWorker = (w: Worker) => {
        setEditingWorker(w)
        workerForm.setFieldsValue({
            name: w.name,
            phone: w.phone,
            role: w.role,
            defaultPayRate: w.defaultPayRate,
            defaultPayMode: w.defaultPayMode,
            notes: w.notes
        })
        setWorkerDrawerOpen(true)
    }

    const handleWorkerSave = async () => {
        try {
            const values = await workerForm.validateFields()
            setWorkerDrawerLoading(true)
            if (editingWorker) {
                await updateWorker(editingWorker.id, values)
                notifySuccess(t('workers.updated'))
            } else {
                await saveWorker(values)
                notifySuccess(t('workers.saved'))
            }
            setWorkerDrawerOpen(false)
            workerForm.resetFields()
        } catch (err: unknown) {
            if (err && typeof err === 'object' && 'errorFields' in err) return
            notifyError(editingWorker ? t('workers.updateFailed') : t('workers.saveFailed'))
        } finally {
            setWorkerDrawerLoading(false)
        }
    }

    const handleDeleteWorker = (w: Worker) => {
        confirmDanger({
            title: t('workers.deleteConfirm'),
            content: w.name,
            onOk: async () => {
                try {
                    await deleteWorker(w.id)
                    notifySuccess(t('workers.deleted'))
                } catch {
                    notifyError(t('workers.deleteFailed'))
                }
            }
        })
    }

    // ── Entry CRUD ─────────────────────────────────────────────────────────────
    const openAddEntry = () => {
        setEditingEntry(null)
        entryForm.resetFields()
        entryForm.setFieldsValue({
            entryDate: dayjs(),
            payMode: 'day',
            quantity: 1,
            payRate: logWorkerFilter
                ? (workers.find((w) => w.id === logWorkerFilter)?.defaultPayRate ?? 0)
                : 0,
            workerId: logWorkerFilter
        })
        setEntryDrawerOpen(true)
    }

    const openEditEntry = (e: WorkEntry) => {
        setEditingEntry(e)
        entryForm.setFieldsValue({
            workerId: e.workerId,
            entryDate: dayjs(e.entryDate),
            description: e.description,
            payRate: e.payRate,
            payMode: e.payMode,
            quantity: e.quantity,
            estimateRef: e.estimateRef
        })
        setEntryDrawerOpen(true)
    }

    const handleEntrySave = async () => {
        try {
            const values = await entryForm.validateFields()
            setEntryDrawerLoading(true)
            const payload = {
                ...values,
                entryDate: (values.entryDate as Dayjs).format('YYYY-MM-DD')
            }
            if (editingEntry) {
                await updateEntry(editingEntry.id, payload)
                notifySuccess(t('workers.entrySaved'))
            } else {
                await saveEntry(payload)
                notifySuccess(t('workers.entrySaved'))
            }
            setEntryDrawerOpen(false)
            entryForm.resetFields()
        } catch (err: unknown) {
            if (err && typeof err === 'object' && 'errorFields' in err) return
            notifyError(t('workers.entrySaveFailed'))
        } finally {
            setEntryDrawerLoading(false)
        }
    }

    const handleDeleteEntry = (e: WorkEntry) => {
        confirmDanger({
            title: t('workers.deleteEntryConfirm'),
            content: `${e.workerName} — ${e.entryDate}`,
            onOk: async () => {
                try {
                    await deleteEntry(e.id)
                    notifySuccess(t('workers.entryDeleted'))
                } catch {
                    notifyError(t('workers.entryDeleteFailed'))
                }
            }
        })
    }

    // When worker selection changes in entry form, auto-fill default rate
    const handleWorkerSelectInEntry = (wid: number) => {
        const w = workers.find((x) => x.id === wid)
        if (w) {
            entryForm.setFieldsValue({ payRate: w.defaultPayRate, payMode: w.defaultPayMode })
        }
    }

    // ── Payroll ────────────────────────────────────────────────────────────────
    const loadPayroll = useCallback(async () => {
        const [from, to] = getPeriodRange(periodTab, customRange)
        setPayrollLoading(true)
        try {
            const rows = await window.electronAPI.workEntries.list({ dateFrom: from, dateTo: to })
            const mapped = (rows as unknown as import('../types/worker').WorkEntryRow[]).map((r) => {
                const payRate = r.pay_rate ?? 0
                const quantity = r.quantity ?? 1
                return {
                    id: r.id,
                    workerId: r.worker_id,
                    workerName: r.worker_name ?? '',
                    entryDate: r.entry_date,
                    description: r.description ?? '',
                    payRate,
                    payMode: r.pay_mode ?? 'day',
                    quantity,
                    estimateRef: r.estimate_ref ?? '',
                    entryTotal: payRate * quantity,
                    createdAt: r.created_at
                } as WorkEntry
            })
            setPayrollEntries(mapped)
        } catch {
            setPayrollEntries([])
        } finally {
            setPayrollLoading(false)
        }
    }, [periodTab, customRange])

    const handleExportPayrollPDF = async () => {
        const [from, to] = getPeriodRange(periodTab, customRange)
        if (payrollEntries.length === 0) { notifyError(t('workers.noPayrollData')); return }
        setExporting(true)
        try {
            const logoDataUrl = await window.electronAPI.system.readFileAsDataUrl(settings.company.logoPath).catch(() => undefined)
            const doc = PayrollPDF({ entries: payrollEntries, workers, settings, dateFrom: from, dateTo: to, logoDataUrl })
            const result = await savePdfFile(doc, `Payroll_${from}_${to}.pdf`)
            if (result.canceled) return
            if (!result.success) { notifyError(t('workers.exportFailed')); return }
            notifySuccess(t('pdf.saved'))
        } catch {
            notifyError(t('workers.exportFailed'))
        } finally {
            setExporting(false)
        }
    }

    const handleExportPayrollExcel = async () => {
        const [from, to] = getPeriodRange(periodTab, customRange)
        if (payrollEntries.length === 0) { notifyError(t('workers.noPayrollData')); return }
        setExporting(true)
        try {
            const buffer = await generatePayrollExcel(payrollEntries, workers, settings, from, to)
            const result = await saveExcelFile(buffer, `Payroll_${from}_${to}.xlsx`)
            if (result.canceled) return
            if (!result.success) { notifyError(t('workers.exportFailed')); return }
            notifySuccess(t('ledger.saved'))
        } catch {
            notifyError(t('workers.exportFailed'))
        } finally {
            setExporting(false)
        }
    }

    const fmt = (n: number) => formatMoney(n, settings.currency)

    // ── Columns ────────────────────────────────────────────────────────────────
    const filteredWorkers = workers.filter((w) =>
        w.name.toLowerCase().includes(workerSearch.toLowerCase())
    )

    const workerCols: ColumnsType<Worker> = [
        {
            title: t('workers.name'),
            dataIndex: 'name',
            key: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name)
        },
        {
            title: t('workers.phone'),
            dataIndex: 'phone',
            key: 'phone',
            render: (v: string) => v || '—'
        },
        {
            title: t('workers.role'),
            dataIndex: 'role',
            key: 'role',
            render: (v: string) => v || '—'
        },
        {
            title: t('workers.defaultRate'),
            key: 'rate',
            render: (_: unknown, r: Worker) =>
                `${fmt(r.defaultPayRate)} / ${r.defaultPayMode === 'day' ? t('workers.perDay') : t('workers.perHour')}`
        },
        {
            title: t('common.actions'),
            key: 'actions',
            width: 100,
            render: (_: unknown, record: Worker) => (
                <Space size={4}>
                    <Tooltip title={t('common.edit')}>
                        <Button size="small" icon={<EditOutlined />} onClick={() => openEditWorker(record)} />
                    </Tooltip>
                    <Tooltip title={t('common.delete')}>
                        <Button size="small" danger icon={<DeleteOutlined />} onClick={() => handleDeleteWorker(record)} />
                    </Tooltip>
                </Space>
            )
        }
    ]

    const entryCols: ColumnsType<WorkEntry> = [
        {
            title: t('workers.entryDate'),
            dataIndex: 'entryDate',
            key: 'date',
            width: 110,
            sorter: (a, b) => a.entryDate.localeCompare(b.entryDate)
        },
        {
            title: t('workers.entryWorker'),
            dataIndex: 'workerName',
            key: 'worker'
        },
        {
            title: t('workers.entryDescription'),
            dataIndex: 'description',
            key: 'desc',
            render: (v: string, r: WorkEntry) => v || (r.estimateRef ? `Ref: ${r.estimateRef}` : '—')
        },
        {
            title: t('workers.entryPayMode'),
            dataIndex: 'payMode',
            key: 'mode',
            width: 100,
            render: (v: string) => v === 'day' ? t('workers.perDay') : t('workers.perHour')
        },
        {
            title: t('workers.entryQty'),
            dataIndex: 'quantity',
            key: 'qty',
            width: 70,
            align: 'right'
        },
        {
            title: t('workers.entryTotal'),
            dataIndex: 'entryTotal',
            key: 'total',
            align: 'right',
            render: (v: number) => fmt(v)
        },
        {
            title: t('common.actions'),
            key: 'actions',
            width: 80,
            render: (_: unknown, record: WorkEntry) => (
                <Space size={4}>
                    <Tooltip title={t('common.edit')}>
                        <Button size="small" icon={<EditOutlined />} onClick={() => openEditEntry(record)} />
                    </Tooltip>
                    <Tooltip title={t('common.delete')}>
                        <Button size="small" danger icon={<DeleteOutlined />} onClick={() => handleDeleteEntry(record)} />
                    </Tooltip>
                </Space>
            )
        }
    ]

    // Payroll summary: group by worker
    const payrollByWorker = payrollEntries.reduce<Map<number, { workerName: string; entries: WorkEntry[]; total: number }>>(
        (map, e) => {
            if (!map.has(e.workerId)) map.set(e.workerId, { workerName: e.workerName, entries: [], total: 0 })
            const item = map.get(e.workerId)!
            item.entries.push(e)
            item.total += e.entryTotal
            return map
        },
        new Map()
    )
    const payrollRows = Array.from(payrollByWorker.values()).map((v, i) => ({ key: i, ...v }))
    const payrollTotal = payrollEntries.reduce((s, e) => s + e.entryTotal, 0)

    const payrollCols: ColumnsType<{ workerName: string; entries: WorkEntry[]; total: number }> = [
        {
            title: t('workers.entryWorker'),
            dataIndex: 'workerName',
            key: 'name'
        },
        {
            title: t('workers.tabLog'),
            dataIndex: 'entries',
            key: 'count',
            align: 'center',
            render: (entries: WorkEntry[]) => entries.length
        },
        {
            title: t('workers.workerSubtotal'),
            dataIndex: 'total',
            key: 'total',
            align: 'right',
            render: (v: number) => <strong style={{ color: C.brand }}>{fmt(v)}</strong>
        }
    ]

    const [periodFrom, periodTo] = getPeriodRange(periodTab, customRange)

    // ── Tabs content ───────────────────────────────────────────────────────────
    const tabItems = [
        {
            key: 'workers',
            label: (
                <span>
                    <TeamOutlined />
                    {' '}{t('workers.tabWorkers')}
                </span>
            ),
            children: (
                <div>
                    <Row justify="space-between" align="middle" style={{ marginBottom: 12 }}>
                        <Col>
                            <Input
                                prefix={<SearchOutlined />}
                                placeholder={t('workers.searchPlaceholder')}
                                allowClear
                                style={{ width: 300 }}
                                value={workerSearch}
                                onChange={(e) => setWorkerSearch(e.target.value)}
                            />
                        </Col>
                        <Col>
                            <Button type="primary" icon={<PlusOutlined />} onClick={openAddWorker}>
                                {t('workers.addWorker')}
                            </Button>
                        </Col>
                    </Row>
                    <Table<Worker>
                        rowKey="id"
                        columns={workerCols}
                        dataSource={filteredWorkers}
                        loading={isLoadingWorkers}
                        size="small"
                        pagination={{ pageSize: 20, showSizeChanger: false }}
                        locale={{ emptyText: <Empty description={t('workers.noWorkers')} /> }}
                    />
                </div>
            )
        },
        {
            key: 'log',
            label: t('workers.tabLog'),
            children: (
                <div>
                    <Row gutter={12} align="middle" style={{ marginBottom: 12 }}>
                        <Col>
                            <Select
                                allowClear
                                showSearch
                                placeholder={t('workers.filterByWorker')}
                                style={{ width: 220 }}
                                value={logWorkerFilter}
                                onChange={(v) => setLogWorkerFilter(v)}
                                options={[
                                    ...workers.map((w) => ({ value: w.id, label: w.name }))
                                ]}
                                filterOption={(input, option) =>
                                    String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                }
                            />
                        </Col>
                        <Col>
                            <RangePicker
                                value={logDateRange}
                                onChange={(dates) => setLogDateRange(dates as [Dayjs | null, Dayjs | null])}
                                format="YYYY-MM-DD"
                            />
                        </Col>
                        <Col flex="auto" />
                        <Col>
                            <Button type="primary" icon={<PlusOutlined />} onClick={openAddEntry}>
                                {t('workers.addEntry')}
                            </Button>
                        </Col>
                    </Row>
                    <Table<WorkEntry>
                        rowKey="id"
                        columns={entryCols}
                        dataSource={entries}
                        loading={isLoadingEntries}
                        size="small"
                        pagination={{ pageSize: 20, showSizeChanger: false }}
                        locale={{ emptyText: <Empty description={t('workers.noEntries')} /> }}
                        summary={(pageData) => {
                            const total = pageData.reduce((s, r) => s + r.entryTotal, 0)
                            if (!total) return null
                            return (
                                <Table.Summary.Row>
                                    <Table.Summary.Cell index={0} colSpan={5} align="right">
                                        <strong>{t('common.total')}</strong>
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={1} align="right">
                                        <strong style={{ color: C.brand }}>{fmt(total)}</strong>
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={2} />
                                </Table.Summary.Row>
                            )
                        }}
                    />
                </div>
            )
        },
        {
            key: 'payroll',
            label: t('workers.tabPayroll'),
            children: (
                <div>
                    <Row gutter={16} align="middle" style={{ marginBottom: 16 }}>
                        <Col>
                            <Text strong>{t('workers.payrollPeriod')}: </Text>
                            <Radio.Group
                                value={periodTab}
                                onChange={(e) => setPeriodTab(e.target.value as PeriodTab)}
                                size="middle"
                                buttonStyle="solid"
                                style={{ marginLeft: 8 }}
                            >
                                <Radio.Button value="weekly">{t('workers.periodWeekly')}</Radio.Button>
                                <Radio.Button value="biweekly">{t('workers.periodBiweekly')}</Radio.Button>
                                <Radio.Button value="monthly">{t('workers.periodMonthly')}</Radio.Button>
                                <Radio.Button value="custom">{t('workers.periodCustom')}</Radio.Button>
                            </Radio.Group>
                        </Col>
                        {periodTab === 'custom' && (
                            <Col>
                                <RangePicker
                                    value={customRange}
                                    onChange={(dates) => setCustomRange(dates as [Dayjs | null, Dayjs | null])}
                                    format="YYYY-MM-DD"
                                />
                            </Col>
                        )}
                        <Col>
                            <Button type="primary" onClick={loadPayroll} loading={payrollLoading}>
                                {t('workers.generatePayroll')}
                            </Button>
                        </Col>
                    </Row>

                    {payrollLoading ? (
                        <Spin style={{ display: 'block', marginTop: 40 }} />
                    ) : payrollRows.length > 0 ? (
                        <>
                            <Row gutter={16} style={{ marginBottom: 16 }}>
                                <Col>
                                    <Statistic
                                        title={t('workers.tabWorkers')}
                                        value={payrollByWorker.size}
                                    />
                                </Col>
                                <Col>
                                    <Statistic
                                        title={t('workers.tabLog')}
                                        value={payrollEntries.length}
                                    />
                                </Col>
                                <Col>
                                    <Statistic
                                        title={t('workers.payrollGrandTotal')}
                                        value={fmt(payrollTotal)}
                                        valueStyle={{ color: C.brand }}
                                    />
                                </Col>
                            </Row>
                            <Divider style={{ margin: '8px 0 16px' }} />
                            <Table
                                rowKey="key"
                                columns={payrollCols}
                                dataSource={payrollRows}
                                size="small"
                                pagination={false}
                                summary={() => (
                                    <Table.Summary.Row>
                                        <Table.Summary.Cell index={0} colSpan={2} align="right">
                                            <strong>{t('workers.payrollGrandTotal')}</strong>
                                        </Table.Summary.Cell>
                                        <Table.Summary.Cell index={1} align="right">
                                            <strong style={{ color: C.brand, fontSize: 16 }}>{fmt(payrollTotal)}</strong>
                                        </Table.Summary.Cell>
                                    </Table.Summary.Row>
                                )}
                            />
                            <Row justify="end" gutter={8} style={{ marginTop: 16 }}>
                                <Col>
                                    <Button
                                        icon={<FilePdfOutlined />}
                                        loading={exporting}
                                        onClick={handleExportPayrollPDF}
                                    >
                                        {t('workers.exportPayrollPDF')}
                                    </Button>
                                </Col>
                                <Col>
                                    <Button
                                        icon={<FileExcelOutlined />}
                                        loading={exporting}
                                        onClick={handleExportPayrollExcel}
                                    >
                                        {t('workers.exportPayrollExcel')}
                                    </Button>
                                </Col>
                            </Row>
                        </>
                    ) : (
                        <Empty description={t('workers.noPayrollData')} style={{ marginTop: 40 }} />
                    )}
                </div>
            )
        }
    ]

    return (
        <div style={{ padding: '24px 24px 0' }}>
            <Title level={3} style={{ marginBottom: 16 }}>{t('workers.title')}</Title>

            <Tabs defaultActiveKey="workers" items={tabItems} />

            {/* Worker Add/Edit Drawer */}
            <Drawer
                title={editingWorker ? t('workers.editWorker') : t('workers.addWorker')}
                open={workerDrawerOpen}
                onClose={() => { setWorkerDrawerOpen(false); workerForm.resetFields() }}
                width={440}
                footer={
                    <Space style={{ float: 'right' }}>
                        <Button onClick={() => { setWorkerDrawerOpen(false); workerForm.resetFields() }}>
                            {t('common.cancel')}
                        </Button>
                        <Button type="primary" loading={workerDrawerLoading} onClick={handleWorkerSave}>
                            {t('common.save')}
                        </Button>
                    </Space>
                }
            >
                <Form form={workerForm} layout="vertical" requiredMark={false}>
                    <Form.Item
                        name="name"
                        label={t('workers.name')}
                        rules={[{ required: true, whitespace: true, message: ' ' }]}
                    >
                        <Input placeholder={t('workers.namePlaceholder')} maxLength={120} onFocus={(e) => e.target.select()} />
                    </Form.Item>
                    <Form.Item name="phone" label={t('workers.phone')}>
                        <Input placeholder={t('workers.phonePlaceholder')} maxLength={30} onFocus={(e) => e.target.select()} />
                    </Form.Item>
                    <Form.Item name="role" label={t('workers.role')}>
                        <Input placeholder={t('workers.rolePlaceholder')} maxLength={60} onFocus={(e) => e.target.select()} />
                    </Form.Item>
                    <Row gutter={12}>
                        <Col span={14}>
                            <Form.Item name="defaultPayRate" label={t('workers.defaultRate')}>
                                <InputNumber
                                    min={0}
                                    style={{ width: '100%' }}
                                    prefix="$"
                                    precision={2}
                                    onFocus={(e) => e.target.select()}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={10}>
                            <Form.Item name="defaultPayMode" label={t('workers.defaultMode')}>
                                <Select>
                                    <Select.Option value="day">{t('workers.perDay')}</Select.Option>
                                    <Select.Option value="hour">{t('workers.perHour')}</Select.Option>
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item name="notes" label={t('workers.notes')}>
                        <Input.TextArea
                            placeholder={t('workers.notesPlaceholder')}
                            maxLength={500}
                            autoSize={{ minRows: 2, maxRows: 4 }}
                        />
                    </Form.Item>
                </Form>
            </Drawer>

            {/* Entry Add/Edit Drawer */}
            <Drawer
                title={editingEntry ? t('workers.editEntry') : t('workers.addEntry')}
                open={entryDrawerOpen}
                onClose={() => { setEntryDrawerOpen(false); entryForm.resetFields() }}
                width={440}
                footer={
                    <Space style={{ float: 'right' }}>
                        <Button onClick={() => { setEntryDrawerOpen(false); entryForm.resetFields() }}>
                            {t('common.cancel')}
                        </Button>
                        <Button type="primary" loading={entryDrawerLoading} onClick={handleEntrySave}>
                            {t('common.save')}
                        </Button>
                    </Space>
                }
            >
                <Form form={entryForm} layout="vertical" requiredMark={false}>
                    <Form.Item
                        name="workerId"
                        label={t('workers.entryWorker')}
                        rules={[{ required: true, message: ' ' }]}
                    >
                        <Select
                            showSearch
                            placeholder={t('workers.filterByWorker')}
                            onChange={handleWorkerSelectInEntry}
                            disabled={!!editingEntry}
                            options={workers.map((w) => ({ value: w.id, label: w.name }))}
                            filterOption={(input, option) =>
                                String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                            }
                        />
                    </Form.Item>
                    <Form.Item
                        name="entryDate"
                        label={t('workers.entryDate')}
                        rules={[{ required: true, message: ' ' }]}
                    >
                        <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                    </Form.Item>
                    <Form.Item name="description" label={t('workers.entryDescription')}>
                        <Input placeholder={t('workers.entryDescriptionPlaceholder')} maxLength={200} onFocus={(e) => e.target.select()} />
                    </Form.Item>
                    <Row gutter={12}>
                        <Col span={10}>
                            <Form.Item name="payMode" label={t('workers.entryPayMode')}>
                                <Select>
                                    <Select.Option value="day">{t('workers.perDay')}</Select.Option>
                                    <Select.Option value="hour">{t('workers.perHour')}</Select.Option>
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={7}>
                            <Form.Item name="quantity" label={t('workers.entryQty')}>
                                <InputNumber min={0} precision={2} style={{ width: '100%' }} onFocus={(e) => e.target.select()} />
                            </Form.Item>
                        </Col>
                        <Col span={7}>
                            <Form.Item name="payRate" label={t('workers.entryPayRate')}>
                                <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="$" onFocus={(e) => e.target.select()} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item name="estimateRef" label={t('workers.entryEstimateRef')}>
                        <Input placeholder={t('workers.entryEstimateRefPlaceholder')} maxLength={40} onFocus={(e) => e.target.select()} />
                    </Form.Item>
                </Form>
            </Drawer>
        </div>
    )
}
