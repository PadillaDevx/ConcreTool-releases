import React from 'react'
import { Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import type { EstimateStatus } from '../../types/estimate'

const colorMap: Record<EstimateStatus, string> = {
    draft:            'default',
    pending:          '#c2793a',
    sent:             '#a5b4fc',
    pending_response: '#c2793a',
    approved:         '#3a8a5a',
    rejected:         '#c45252',
    expired:          '#ea580c'
}

interface StatusBadgeProps {
    status: EstimateStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
    const { t } = useTranslation()
    return (
        <Tag color={colorMap[status] ?? 'default'} style={{ borderRadius: 12, fontSize: 12 }}>
            {t(`status.${status}`)}
        </Tag>
    )
}
