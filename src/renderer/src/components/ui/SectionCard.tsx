import React, { useState } from 'react'
import { Collapse, Badge, Typography } from 'antd'
import { CaretRightOutlined } from '@ant-design/icons'
import { MoneyDisplay } from './MoneyDisplay'

const { Text } = Typography

interface SectionCardProps {
    step: number
    title: string
    subtotal?: number
    defaultOpen?: boolean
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
    children,
    extra
}: SectionCardProps) {
    return (
        <Collapse
            defaultActiveKey={defaultOpen ? ['section'] : []}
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
                                color="#ef4444"
                                style={{ fontSize: 11, minWidth: 22, height: 22, lineHeight: '22px' }}
                            />
                            <Text strong className="flex-1">
                                {title}
                            </Text>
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
