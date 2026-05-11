import React from 'react'
import { Row, Col, Input, Select, InputNumber, Button } from 'antd'
import { DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ConcreteSubSection, AnyShapeInputs, DimensionInput, ShapeType } from '../../types/estimate'
import { useEstimateStore } from '../../store/estimateStore'
import { useUnits } from '../../hooks/useUnits'
import { SHAPE_LABELS, SHAPE_FIELD_LABELS } from '../../utils/constants'
import { DimensionField } from './DimensionField'
import { CalcInput } from '../ui/CalcInput'
import { UnitLabel } from '../ui/UnitLabel'

interface ShapeInputRowProps {
    areaId: string
    sub: ConcreteSubSection
    index: number
    canRemove: boolean
}

const isDimensionInput = (val: unknown): val is DimensionInput =>
    typeof val === 'object' && val !== null && 'value' in val && 'unit' in val

const shapeOptions = Object.entries(SHAPE_LABELS).map(([value, label]) => ({ value, label }))

export function ShapeInputRow({ areaId, sub, index, canRemove }: ShapeInputRowProps) {
    const { t } = useTranslation()
    const updateConcreteSubSection = useEstimateStore((s) => s.updateConcreteSubSection)
    const removeConcreteSubSection = useEstimateStore((s) => s.removeConcreteSubSection)
    const { displayVolume } = useUnits()

    const fieldLabels = SHAPE_FIELD_LABELS[sub.shapeType]
    const fieldEntries = Object.entries(fieldLabels)

    const getColSpan = (fieldKey: string, fieldIndex: number): number => {
        const n = fieldEntries.length
        if (n <= 2) return 12
        if (n === 3) return 8
        if (n === 4) return 6
        // 5 fields (stairs or curb)
        if (fieldKey === 'numberOfSteps') return 4
        const hasStepsField = fieldEntries.some(([k]) => k === 'numberOfSteps')
        if (hasStepsField) return 5  // stairs: 4 + 4×5 = 24
        // All DimensionFields (curb): 4×5 + 4 = 24
        return fieldIndex < 4 ? 5 : 4
    }

    const handleShapeChange = (newType: ShapeType) => {
        updateConcreteSubSection(areaId, sub.id, { shapeType: newType })
    }

    const handleDimensionChange = (field: string, partial: Partial<DimensionInput>) => {
        const currentVal = (sub.inputs as Record<string, unknown>)[field]
        const newInputs = {
            ...sub.inputs,
            [field]: { ...(currentVal as DimensionInput), ...partial }
        } as AnyShapeInputs
        updateConcreteSubSection(areaId, sub.id, { inputs: newInputs })
    }

    const handleStepsChange = (val: number | null) => {
        const newInputs = {
            ...sub.inputs,
            numberOfSteps: val ?? 1
        } as AnyShapeInputs
        updateConcreteSubSection(areaId, sub.id, { inputs: newInputs })
    }

    return (
        <div className="border border-gray-200 dark:border-gray-700 rounded-md p-3 mb-2">
            {/* Row 1: label, shape type, quantity, yards, delete */}
            <Row gutter={[8, 8]} align="bottom" className="mb-3">
                <Col span={7}>
                    <div className="text-xs text-gray-400 mb-1">Section {index + 1}</div>
                    <Input
                        value={sub.label}
                        onChange={(e) =>
                            updateConcreteSubSection(areaId, sub.id, { label: e.target.value })
                        }
                        size="middle"
                        placeholder={`Section ${index + 1}`}
                    />
                </Col>
                <Col span={7}>
                    <div className="text-xs text-gray-400 mb-1">{t('concrete.shapeType')}</div>
                    <Select
                        value={sub.shapeType}
                        onChange={handleShapeChange}
                        options={shapeOptions}
                        style={{ width: '100%' }}
                        size="middle"
                    />
                </Col>
                <Col span={3}>
                    <div className="text-xs text-gray-400 mb-1">{t('concrete.quantity')}</div>
                    <InputNumber
                        value={sub.quantity}
                        min={1}
                        step={1}
                        precision={0}
                        onChange={(v) =>
                            updateConcreteSubSection(areaId, sub.id, { quantity: (v as number) ?? 1 })
                        }
                        style={{ width: '100%' }}
                        size="middle"
                    />
                </Col>
                <Col span={5}>
                    <div className="text-xs text-gray-400 mb-1">{t('concrete.volumeYd3')}</div>
                    <CalcInput
                        value={displayVolume(sub.yards)}
                        readOnly
                        precision={3}
                        suffix={<UnitLabel type="volume" />}
                    />
                </Col>
                <Col span={2} className="flex items-end justify-center">
                    {canRemove && (
                        <Button
                            icon={<DeleteOutlined />}
                            type="text"
                            danger
                            onClick={() => removeConcreteSubSection(areaId, sub.id)}
                            style={{ marginBottom: 1 }}
                        />
                    )}
                </Col>
            </Row>

            {/* Row 2: dynamic dimension fields */}
            <Row gutter={[8, 8]}>
                {fieldEntries.map(([fieldKey, fieldLabel], fieldIndex) => {
                    const val = (sub.inputs as Record<string, unknown>)[fieldKey]
                    const span = getColSpan(fieldKey, fieldIndex)

                    if (fieldKey === 'numberOfSteps') {
                        return (
                            <Col key={fieldKey} span={span}>
                                <div className="text-xs text-gray-400 mb-1">{fieldLabel}</div>
                                <InputNumber
                                    value={val as number}
                                    min={1}
                                    step={1}
                                    precision={0}
                                    onChange={(v) => handleStepsChange(v as number | null)}
                                    style={{ width: '100%' }}
                                    size="middle"
                                />
                            </Col>
                        )
                    }

                    if (isDimensionInput(val)) {
                        return (
                            <Col key={fieldKey} span={span}>
                                <DimensionField
                                    label={fieldLabel}
                                    dimension={val}
                                    onChange={(d) => handleDimensionChange(fieldKey, d)}
                                />
                            </Col>
                        )
                    }

                    return null
                })}
            </Row>
        </div>
    )
}
