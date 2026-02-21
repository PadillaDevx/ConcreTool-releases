import React from 'react'
import { Form, Select, Button, Table } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { SectionCard } from '../ui/SectionCard'
import { CalcInput } from '../ui/CalcInput'
import { usePriceInput } from '../../hooks/usePriceInput'

interface MaterialsSectionProps {
    areaId: string
}

const PRESET_ITEMS = [
    'boguie', 'block', 'sealer', 'reline', 'color', 'stamps', 'wood', 'wireMesh', 'expansionJoint', 'custom'
]

export function MaterialsSection({ areaId }: MaterialsSectionProps) {
    const { t } = useTranslation()
    const area = useEstimateStore((s) => s.current.serviceAreas.find((a) => a.id === areaId))
    const addItem = useEstimateStore((s) => s.addMaterialItem)
    const updateItem = useEstimateStore((s) => s.updateMaterialItem)
    const removeItem = useEstimateStore((s) => s.removeMaterialItem)
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    if (!area) return null
    const { materials } = area

    const handleAdd = () => {
        addItem(areaId, {
            id: crypto.randomUUID(),
            name: t('materials.items.custom'),
            qty: 1,
            unitPrice: 0
        })
    }

    const columns = [
        {
            title: t('materials.item'),
            dataIndex: 'name',
            key: 'name',
            width: '35%',
            render: (val: string, record: { id: string }) => (
                <Select
                    value={val}
                    onChange={(v) => {
                        const label = PRESET_ITEMS.includes(v) ? t(`materials.items.${v}`) : v
                        updateItem(areaId, record.id, { name: label })
                    }}
                    options={PRESET_ITEMS.map((k) => ({ value: k, label: t(`materials.items.${k}`) }))}
                    style={{ width: '100%' }}
                    showSearch
                    placeholder={t('materials.selectItem')}
                />
            )
        },
        {
            title: t('materials.qty'),
            dataIndex: 'qty',
            key: 'qty',
            width: '18%',
            render: (val: number, record: { id: string }) => (
                <CalcInput
                    value={val}
                    min={0}
                    step={1}
                    precision={2}
                    onChange={(v) => updateItem(areaId, record.id, { qty: (v as number) ?? 0 })}
                />
            )
        },
        {
            title: t('materials.unitPrice'),
            dataIndex: 'unitPrice',
            key: 'unitPrice',
            width: '22%',
            render: (val: number, record: { id: string }) => (
                <CalcInput
                    value={priceDisplay(val)}
                    min={0}
                    step={0.5}
                    precision={2}
                    prefix={currSymbol}
                    onChange={(v) => updateItem(areaId, record.id, { unitPrice: priceStore((v as number) ?? 0) })}
                />
            )
        },
        {
            title: t('materials.lineTotal'),
            dataIndex: 'lineTotal',
            key: 'lineTotal',
            width: '18%',
            render: (val: number) => (
                <CalcInput value={priceDisplay(val)} readOnly prefix={currSymbol} precision={2} />
            )
        },
        {
            title: '',
            key: 'actions',
            width: '7%',
            render: (_: unknown, record: { id: string }) => (
                <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => removeItem(areaId, record.id)}
                    size="small"
                />
            )
        }
    ]

    return (
        <SectionCard step={4} title={t('estimate.step4')} subtotal={materials.materialsTotal}>
            <Table
                rowKey="id"
                dataSource={materials.items}
                columns={columns}
                pagination={false}
                size="small"
                locale={{ emptyText: t('materials.emptyText') }}
                footer={() => (
                    <div className="flex items-center justify-between">
                        <Button
                            type="dashed"
                            icon={<PlusOutlined />}
                            onClick={handleAdd}
                            size="small"
                        >
                            {t('materials.addItem')}
                        </Button>
                        <span className="text-sm text-gray-500">
                            {t('materials.total')}:{' '}
                            <strong>{currSymbol}{priceDisplay(materials.materialsTotal).toFixed(2)}</strong>
                        </span>
                    </div>
                )}
            />
        </SectionCard>
    )
}
