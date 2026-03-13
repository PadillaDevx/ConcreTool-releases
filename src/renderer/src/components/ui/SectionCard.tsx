import React, { useState } from 'react'
import { Collapse, Badge, Typography } from 'antd'
import { CaretRightOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { MoneyDisplay } from './MoneyDisplay'
import { C } from '../../utils/colors'

const { Text } = Typography

interface SectionCardProps {
    step: number
    title: string
    subtotal?: number
    defaultOpen?: boolean
    /** When provided, the section becomes controlled (ignores defaultOpen). */
    isOpen?: boolean
    /** Called when the user manually toggles the collapse. */
    onToggle?: (open: boolean) => void
    /** Visual completion indicator shown in the header. */
    status?: 'complete' | 'error' | 'idle'
    children: React.ReactNode
    extra?: React.ReactNode
}

/**
 * Collapsible section card with step number + title + subtotal in header.
 */
export function SectionCard({
    step,
    title,
    subtotal,
    defaultOpen = true,
    isOpen,
    onToggle,
    status,
    children,
    extra
}: SectionCardProps) {
    // Controlled mode when isOpen is provided
    const controlled = isOpen !== undefined
    const activeKey = controlled
        ? (isOpen ? ['section'] : [])
        : undefined
    const defaultActiveKey = controlled
        ? undefined
        : (defaultOpen ? ['section'] : [])

    return (
        <Collapse
            activeKey={activeKey}
            defaultActiveKey={defaultActiveKey}
            onChange={(keys) => {
                if (onToggle) {
                    onToggle((keys as string[]).includes('section'))
                }
            }}
            expandIcon={({ isActive }) => (
                <CaretRightOutlined rotate={isActive ? 90 : 0} />
            )}
            className="mb-3"
            items={[
                {
                    key: 'section',
                    label: (
                        <div className="flex items-center gap-3 w-full">
                            <Badge
                                count={step}
                                color={C.brand}
                                style={{ fontSize: 11, minWidth: 22, height: 22, lineHeight: '22px' }}
                            />
                            <Text strong className="flex-1">
                                {title}
                            </Text>
                            {status === 'complete' && (
                                <CheckCircleOutlined style={{ color: C.success, fontSize: 15 }} />
                            )}
                            {status === 'error' && (
                                <span style={{ display: 'inline-block', width: 8, height: 8, background: C.brand, borderRadius: '50%' }} />
                            )}
                            {extra}
                            {subtotal !== undefined && (
                                <MoneyDisplay amountUSD={subtotal} size="sm" muted />
                            )}
                        </div>
                    ),
                    children
                }
            ]}
        />
    )
}
