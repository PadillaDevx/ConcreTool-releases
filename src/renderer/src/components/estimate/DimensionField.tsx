import React from 'react'
import { Select } from 'antd'
import type { MeasureUnit, DimensionInput } from '../../types/estimate'
import { CalcInput } from '../ui/CalcInput'

const ALL_UNITS: MeasureUnit[] = ['ft', 'in', 'm', 'cm']

interface DimensionFieldProps {
    label: string
    dimension: DimensionInput
    onChange: (d: Partial<DimensionInput>) => void
    allowedUnits?: MeasureUnit[]
}

export function DimensionField({ label, dimension, onChange, allowedUnits }: DimensionFieldProps) {
    const units = allowedUnits ?? ALL_UNITS

    return (
        <div>
            <div className="text-xs text-gray-400 mb-1">{label}</div>
            <div style={{ display: 'flex', gap: 4 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <CalcInput
                        value={dimension.value}
                        onChange={(v) => onChange({ value: (v as number) ?? 0 })}
                        min={0}
                        step={0.5}
                        precision={2}
                    />
                </div>
                <Select
                    value={dimension.unit}
                    onChange={(u: MeasureUnit) => onChange({ unit: u })}
                    style={{ width: 64, flexShrink: 0 }}
                    options={units.map((u) => ({ value: u, label: u }))}
                    size="middle"
                />
            </div>
        </div>
    )
}
