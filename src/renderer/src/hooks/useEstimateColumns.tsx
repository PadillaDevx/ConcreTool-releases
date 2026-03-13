import React from 'react'
import { Button, Space, Tag, Tooltip } from 'antd'
import { EditOutlined, CopyOutlined, DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useCurrency } from './useCurrency'
import { formatDate } from '../utils/dates'
import { TYPE_COLOR_MAP, getEffectiveStatus } from '../utils/constants'
import { C } from '../utils/colors'
import { confirmDanger } from '../utils/appModals'
import type { EstimateRow } from '../types/estimate'
import type { ColumnsType } from 'antd/es/table'

interface UseEstimateColumnsOptions {
    /** Render project type as a colored Tag (default: true) */
    showTypeTag?: boolean
    /** Called when duplicate is clicked */
    onDuplicate: (id: number) => void
    /** Called when delete is confirmed */
    onDelete: (id: number) => Promise<void>
    /** Extra column entries injected before the actions column */
    extraColumns?: ColumnsType<EstimateRow>
    /** Override the actions column entirely */
    actionsColumn?: ColumnsType<EstimateRow>[number]
}

/**
 * Returns the reusable base columns shared by Dashboard and History tables.
 * Override the status / actions columns when needed.
 */
export function useEstimateColumns({
    showTypeTag = true,
    onDuplicate,
    onDelete,
    extraColumns = [],
    actionsColumn
}: UseEstimateColumnsOptions): ColumnsType<EstimateRow> {
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()
    const { format } = useCurrency()

    const baseColumns: ColumnsType<EstimateRow> = [
        {
            title: t('dashboard.estimateNumber'),
            dataIndex: 'estimate_number',
            key: 'num',
            width: 140
        },
        {
            title: t('dashboard.client'),
            dataIndex: 'client_name',
            key: 'client',
            ellipsis: true
        },
        {
            title: t('dashboard.type'),
            dataIndex: 'project_type',
            key: 'type',
            width: showTypeTag ? 160 : 140,
            render: (v: string) =>
                showTypeTag ? (
                    <Tag color={TYPE_COLOR_MAP[v] || C.grayFallback} style={{ borderRadius: 12, color: C.white, border: 'none' }}>
                        {t(`projectTypes.${v}`)}
                    </Tag>
                ) : (
                    t(`projectTypes.${v}`)
                )
        },
        {
            title: t('dashboard.amount'),
            dataIndex: 'total_amount',
            key: 'amount',
            width: 130,
            render: (v: number) => <span className="font-mono font-semibold">{format(v)}</span>
        }
    ]

    const dateColumn: ColumnsType<EstimateRow>[number] = {
        title: t('common.date'),
        dataIndex: 'created_at',
        key: 'date',
        width: 110,
        render: (v: string) => formatDate(v, i18n.language)
    }

    const defaultActions: ColumnsType<EstimateRow>[number] = {
        title: t('common.actions'),
        key: 'actions',
        width: 120,
        render: (_: unknown, record: EstimateRow) => (
            <Space size="small">
                <Tooltip title={t('common.edit')}>
                    <Button type="text" icon={<EditOutlined />} size="small" aria-label={t('common.edit')} onClick={() => navigate(`/estimate/${record.id}`)} />
                </Tooltip>
                <Tooltip title={t('common.duplicate')}>
                    <Button type="text" icon={<CopyOutlined />} size="small" aria-label={t('common.duplicate')} onClick={() => onDuplicate(record.id)} />
                </Tooltip>
                <Tooltip title={t('common.delete')}>
                    <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        size="small"
                        aria-label={t('common.delete')}
                        onClick={() => confirmDanger({
                            title: t('history.deleteConfirm'),
                            okText: t('common.yes'),
                            cancelText: t('common.no'),
                            onOk: async () => { await onDelete(record.id) }
                        })}
                    />
                </Tooltip>
            </Space>
        )
    }

    return [
        ...baseColumns,
        ...extraColumns,
        dateColumn,
        actionsColumn ?? defaultActions
    ]
}
