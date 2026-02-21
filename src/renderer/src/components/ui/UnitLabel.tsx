import React from 'react'
import { useUnits } from '../../hooks/useUnits'

type UnitType = 'area' | 'volume' | 'length' | 'thickness'

interface UnitLabelProps {
    type: UnitType
    className?: string
}

/**
 * Renders the correct unit label (ft², m², yd³, m³, etc.)
 * based on the active unit system from settings.
 */
export function UnitLabel({ type, className = '' }: UnitLabelProps) {
    const { getLabel } = useUnits()
    return (
        <span className={`text-gray-400 text-xs select-none ${className}`}>
            {getLabel(type)}
        </span>
    )
}
