import React from 'react'
import { Form, Button, Input, Table, Select, Tag, Space } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useArea } from '../../hooks/useArea'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { usePriceInput } from '../../hooks/usePriceInput'
import type { Helper } from '../../types/estimate'

interface HelpersSectionProps {
    areaId: string
}

export function HelpersSection({ areaId }: HelpersSectionProps) {
    const { t } = useTranslation()
    const area = useArea(areaId)
    const setHelpers = useEstimateStore((s) => s.setHelpers)
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    if (!area) return null
    const { helpers } = area

    const updateHelper = (id: string, field: keyof Helper, value: string | number) => {
        setHelpers(areaId, {
            helpers: helpers.helpers.map((h) => (h.id === id ? { ...h, [field]: value } : h))
        })
    }

    const addHelper = () => {
        setHelpers(areaId, {
            helpers: [
                ...helpers.helpers,
                { id: crypto.randomUUID(), name: '', pay: 0, days: 1, hours: 8, payMode: 'day' }
            ]
        })
    }

    const removeHelper = (id: string) => {
        setHelpers(areaId, {
            helpers: helpers.helpers.filter((h) => h.id !== id)
        })
    }

    const columns = [
        {
            title: t('helpers.workerName'),
            dataIndex: 'name',
            key: 'name',
            render: (val: string, record: Helper) => (
                <Input
                    value={val}
                    onChange={(e) => updateHelper(record.id, 'name', e.target.value)}
                    placeholder={t('helpers.workerNamePlaceholder')}
                    size="small"
                />
            )
        },
        {
            title: t('helpers.mode'),
            dataIndex: 'payMode',
            key: 'payMode',
            width: 120,
            render: (val: string, record: Helper) => (
                <Select
                    value={val ?? 'day'}
                    size="small"
                    style={{ width: '100%' }}
                    onChange={(v) => updateHelper(record.id, 'payMode', v)}
                    options={[
                        { value: 'day', label: <Tag color="blue" style={{ margin: 0 }}>{t('helpers.perDay')}</Tag> },
                        { value: 'hour', label: <Tag color="purple" style={{ margin: 0 }}>{t('helpers.perHour')}</Tag> }
                    ]}
                />
            )
        },
        {
            title: t('helpers.pay'),
            dataIndex: 'pay',
            key: 'pay',
            width: 130,
            render: (val: number, record: Helper) => (
                <CalcInput
                    value={priceDisplay(val)}
                    min={0}
                    step={10}
                    precision={2}
                    prefix={currSymbol}
                    onChange={(v) => updateHelper(record.id, 'pay', priceStore((v as number) ?? 0))}
                />
            )
        },
        {
            title: t('helpers.qty'),
            key: 'qty',
            width: 100,
            render: (_: unknown, record: Helper) => {
                const isHour = (record.payMode ?? 'day') === 'hour'
                return (
                    <Space.Compact style={{ width: '100%' }}>
                        <CalcInput
                            value={isHour ? (record.hours ?? 8) : record.days}
                            min={isHour ? 0.5 : 1}
                            step={isHour ? 0.5 : 1}
                            precision={isHour ? 1 : 0}
                            onChange={(v) =>
                                isHour
                                    ? updateHelper(record.id, 'hours', (v as number) ?? 1)
                                    : updateHelper(record.id, 'days', (v as number) ?? 1)
                            }
                        />
                        <Input
                            readOnly
                            value={isHour ? t('helpers.hrShort') : t('helpers.dayShort')}
                            style={{ width: 36, textAlign: 'center', cursor: 'default' }}
                        />
                    </Space.Compact>
                )
            }
        },
        {
            title: '',
            key: 'del',
            width: 40,
            render: (_: unknown, record: Helper) => (
                <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    size="small"
                    onClick={() => removeHelper(record.id)}
                />
            )
        }
    ]

    return (
        <SectionCard step={7} title={t('estimate.step7')} subtotal={helpers.helpersTotal} defaultOpen={false}>
            <Table
                rowKey="id"
                dataSource={helpers.helpers}
                columns={columns}
                pagination={false}
                size="small"
                locale={{ emptyText: t('helpers.emptyText') }}
                footer={() => (
                    <div className="flex items-center justify-between">
                        <Button type="dashed" icon={<PlusOutlined />} size="small" onClick={addHelper}>
                            {t('helpers.addHelper')}
                        </Button>
                    </div>
                )}
            />
            <Form layout="inline" className="mt-3">
                <Form.Item label={t('helpers.gas')}>
                    <CalcInput
                        value={priceDisplay(helpers.gas)}
                        min={0}
                        step={5}
                        precision={2}
                        prefix={currSymbol}
                        onChange={(v) => setHelpers(areaId, { gas: priceStore((v as number) ?? 0) })}
                        style={{ width: 140 }}
                    />
                </Form.Item>
                <Form.Item label={t('helpers.total')}>
                    <CalcInput value={priceDisplay(helpers.helpersTotal)} readOnly prefix={currSymbol} precision={2} style={{ width: 140 }} />
                </Form.Item>
            </Form>
        </SectionCard>
    )
}
