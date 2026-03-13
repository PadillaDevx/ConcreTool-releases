import React from 'react'
import { Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import type { EstimateStatus } from '../../types/estimate'
import { C } from '../../utils/colors'

const colorMap: Record<EstimateStatus, string> = {
    draft: 'default',
    pending: C.statusPending,
    sent: C.statusSent,
    pending_response: C.statusPending,
    approved: C.statusApproved,
    rejected: C.statusRejected,
    expired: C.expired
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
