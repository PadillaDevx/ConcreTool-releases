import React, { useState, useRef } from 'react'
import { Tabs, Button, Input, InputRef } from 'antd'
import { confirmDanger } from '../../utils/appModals'
import { PlusOutlined, CloseOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../../store/estimateStore'
import { ConcreteSection } from './ConcreteSection'
import { DemolitionSection } from './DemolitionSection'
import { MaterialsSection } from './MaterialsSection'
import { RebarSection } from './RebarSection'
import { GravelSection } from './GravelSection'
import { HelpersSection } from './HelpersSection'
import { ConcretePriceSection } from './ConcretePriceSection'

export function ServiceAreaTabs() {
    const { t } = useTranslation()
    const serviceAreas = useEstimateStore((s) => s.current.serviceAreas)
    const addServiceArea = useEstimateStore((s) => s.addServiceArea)
    const removeServiceArea = useEstimateStore((s) => s.removeServiceArea)
    const renameServiceArea = useEstimateStore((s) => s.renameServiceArea)

    const [activeKey, setActiveKey] = useState<string>(serviceAreas[0]?.id ?? '')
    const [editingId, setEditingId] = useState<string | null>(null)
    const inputRef = useRef<InputRef>(null)

    // Keep activeKey valid when areas change
    const validActiveKey = serviceAreas.find((a) => a.id === activeKey)
        ? activeKey
        : serviceAreas[0]?.id ?? ''

    const startEditing = (id: string) => {
        setEditingId(id)
        // Focus and select all after render
        setTimeout(() => {
            inputRef.current?.focus()
            inputRef.current?.select()
        }, 30)
    }

    const stopEditing = () => setEditingId(null)

    const tabItems = serviceAreas.map((area) => ({
        key: area.id,
        label: (
            <div
                className="flex items-center gap-1 group"
                style={{ userSelect: 'none' }}
            >
                {editingId === area.id ? (
                    <Input
                        ref={inputRef}
                        value={area.label}
                        onChange={(e) => renameServiceArea(area.id, e.target.value)}
                        onBlur={stopEditing}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'Escape') {
                                e.preventDefault()
                                stopEditing()
                            }
                        }}
                        onClick={(e) => e.stopPropagation()}
                        variant="borderless"
                        size="small"
                        style={{ minWidth: 60, maxWidth: 120, width: `${Math.max(60, area.label.length * 7.5)}px`, padding: 0, height: 20, fontSize: 13 }}
                    />
                ) : (
                    <span
                        style={{ fontSize: 13, lineHeight: '20px', minWidth: 40, display: 'inline-block' }}
                        onDoubleClick={(e) => {
                            e.stopPropagation()
                            startEditing(area.id)
                        }}
                    >
                        {area.label}
                    </span>
                )}
                {serviceAreas.length > 1 && editingId !== area.id && (
                    <CloseOutlined
                        className="text-gray-400 hover:text-red-500 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ fontSize: 10, marginLeft: 2 }}
                        onClick={(e) => {
                            e.stopPropagation()
                            confirmDanger({
                                title: t('estimate.removeArea', { name: area.label }),
                                okText: t('common.yes'),
                                cancelText: t('common.no'),
                                onOk: () => removeServiceArea(area.id)
                            })
                        }}
                    />
                )}
            </div>
        ),
        children: (
            <div className="space-y-1">
                <ConcreteSection areaId={area.id} />
                <DemolitionSection areaId={area.id} />
                <MaterialsSection areaId={area.id} />
                <RebarSection areaId={area.id} />
                <GravelSection areaId={area.id} />
                <HelpersSection areaId={area.id} />
                <ConcretePriceSection areaId={area.id} />
            </div>
        )
    }))

    return (
        <Tabs
            type="card"
            size="small"
            activeKey={validActiveKey}
            onChange={setActiveKey}
            items={tabItems}
            tabBarExtraContent={
                <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    size="small"
                    onClick={() => {
                        addServiceArea()
                        // Switch to new area after it's added
                        setTimeout(() => {
                            const areas = useEstimateStore.getState().current.serviceAreas
                            const last = areas[areas.length - 1]
                            if (last) setActiveKey(last.id)
                        }, 50)
                    }}
                >
                    {t('estimate.addArea')}
                </Button>
            }
        />
    )
}
