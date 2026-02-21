import React from 'react'
import { Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import type { EstimateStatus } from '../../types/estimate'

// Colores de estado — dark mode (tema default). En light modo Ant Design
// ajusta el contraste automáticamente con el algoritmo de color.
const colorMap: Record<EstimateStatus, string> = {
    draft: 'default',
    pending: '#c2793a',           // mismo que pending_response (legacy)
    sent: '#a5b4fc',              // Índigo   — enviado
    pending_response: '#c2793a',  // Naranja oscuro — en espera de respuesta
    approved: '#3a8a5a',          // Verde oscuro   — aprobado
    rejected: '#c45252'           // Rojo oscuro    — rechazado
}

interface StatusBadgeProps {
    status: EstimateStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
    const { t } = useTranslation()
    return (
        <Tag color={colorMap[status]} style={{ borderRadius: 12, fontSize: 12 }}>
            {t(`status.${status}`)}
        </Tag>
    )
}
