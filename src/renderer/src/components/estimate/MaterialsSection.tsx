import React, { useState } from 'react'
import { Form, Select, Button, Table, Modal, Input, Checkbox } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { useSettingsStore } from '../../store/settingsStore'
import { useArea } from '../../hooks/useArea'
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
    const area = useArea(areaId)
    const addItem = useEstimateStore((s) => s.addMaterialItem)
    const updateItem = useEstimateStore((s) => s.updateMaterialItem)
    const removeItem = useEstimateStore((s) => s.removeMaterialItem)
    const customMaterialItems = useSettingsStore((s) => s.settings.customMaterialItems)
    const addCustomMaterialItem = useSettingsStore((s) => s.addCustomMaterialItem)
    const { toDisplay: priceDisplay, toStore: priceStore, symbol: currSymbol } = usePriceInput()

    // Custom item modal state
    const [modalOpen, setModalOpen] = useState(false)
    const [customName, setCustomName] = useState('')
    const [saveToDropdown, setSaveToDropdown] = useState(false)
    const [pendingItemId, setPendingItemId] = useState<string | null>(null)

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

    const openCustomModal = (itemId: string) => {
        setPendingItemId(itemId)
        setCustomName('')
        setSaveToDropdown(false)
        setModalOpen(true)
    }

    const handleCustomModalOk = () => {
        const name = customName.trim()
        if (!name) return
        if (pendingItemId) {
            updateItem(areaId, pendingItemId, { name })
        }
        if (saveToDropdown) {
            addCustomMaterialItem(name)
        }
        setModalOpen(false)
        setPendingItemId(null)
    }

    // Build dropdown options: presets + saved custom items
    const selectOptions = [
        ...PRESET_ITEMS.map((k) => ({ value: k, label: t(`materials.items.${k}`) })),
        ...customMaterialItems.map((name) => ({ value: `saved:${name}`, label: name }))
    ]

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
                        if (v === 'custom') {
                            openCustomModal(record.id)
                            return
                        }
                        if (v.startsWith('saved:')) {
                            updateItem(areaId, record.id, { name: v.replace('saved:', '') })
                            return
                        }
                        const label = PRESET_ITEMS.includes(v) ? t(`materials.items.${v}`) : v
                        updateItem(areaId, record.id, { name: label })
                    }}
                    options={selectOptions}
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
        <SectionCard step={4} title={t('estimate.step4')} subtotal={materials.materialsTotal} defaultOpen={false}>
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

            {/* Custom Item Modal */}
            <Modal
                title={t('materials.customItemTitle')}
                open={modalOpen}
                onOk={handleCustomModalOk}
                onCancel={() => { setModalOpen(false); setPendingItemId(null) }}
                okText={t('common.save')}
                cancelText={t('common.cancel')}
                okButtonProps={{ disabled: !customName.trim() }}
                destroyOnHidden
            >
                <Form layout="vertical" style={{ marginTop: 16 }}>
                    <Form.Item
                        label={t('materials.customItemName')}
                        required
                        help={!customName.trim() ? t('materials.customItemNameRequired') : undefined}
                        validateStatus={!customName.trim() ? 'error' : undefined}
                    >
                        <Input
                            value={customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            placeholder={t('materials.customItemNamePlaceholder')}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && customName.trim()) handleCustomModalOk()
                            }}
                            autoFocus
                        />
                    </Form.Item>
                    <Checkbox
                        checked={saveToDropdown}
                        onChange={(e) => setSaveToDropdown(e.target.checked)}
                    >
                        {t('materials.customItemSave')}
                    </Checkbox>
                </Form>
            </Modal>
        </SectionCard>
    )
}
