import { Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import type { EstimateStatus } from '../../types/estimate'
import { C } from '../../utils/colors'

// H-27: `satisfies` ensures all EstimateStatus members are listed; if a new
// status is added to the type union, TS will complain here.
const colorMap = {
    draft: 'default',
    pending: C.statusPending,
    sent: C.statusSent,
    pending_response: C.statusPending,
    approved: C.statusApproved,
    rejected: C.statusRejected,
    expired: C.expired
} as const satisfies Record<EstimateStatus, string>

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
