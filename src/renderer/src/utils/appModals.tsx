import React from 'react'
import { Input } from 'antd'
import { DeleteOutlined, ExclamationCircleOutlined, FileTextOutlined, CopyOutlined, AppstoreAddOutlined } from '@ant-design/icons'
import { getModal, getNotification } from './appHolder'

interface ConfirmOptions {
    title: string
    content?: string
    okText?: string
    cancelText?: string
    onOk: () => void | Promise<void>
}

/** Large centered danger confirm — for destructive actions (delete, remove) */
export function confirmDanger({ title, content, okText = 'Delete', cancelText = 'Cancel', onOk }: ConfirmOptions) {
    getModal().confirm({
        title,
        content,
        width: 440,
        centered: true,
        icon: <DeleteOutlined style={{ color: '#ef4444', fontSize: 20 }} />,
        okText,
        cancelText,
        okButtonProps: { danger: true, size: 'large' },
        cancelButtonProps: { size: 'large' },
        onOk
    })
}

/** Large centered warning confirm — for risky/irreversible actions (clear, discard changes) */
export function confirmWarning({ title, content, okText = 'Continue', cancelText = 'Cancel', onOk }: ConfirmOptions) {
    getModal().confirm({
        title,
        content,
        width: 440,
        centered: true,
        icon: <ExclamationCircleOutlined style={{ color: '#f59e0b', fontSize: 20 }} />,
        okText,
        cancelText,
        okButtonProps: { danger: true, size: 'large' },
        cancelButtonProps: { size: 'large' },
        onOk
    })
}

/** Large centered info confirm — for neutral actions (generate contract, send, etc.) */
export function confirmAction({ title, content, okText = 'Yes', cancelText = 'No', onOk }: ConfirmOptions) {
    getModal().confirm({
        title,
        content,
        width: 440,
        centered: true,
        icon: <FileTextOutlined style={{ color: '#3b82f6', fontSize: 20 }} />,
        okText,
        cancelText,
        okButtonProps: { size: 'large' },
        cancelButtonProps: { size: 'large' },
        onOk
    })
}

/** Prominent success notification (top-right, stays 3s) */
export function notifySuccess(message: string, description?: string) {
    getNotification().success({
        message,
        description,
        placement: 'topRight',
        duration: 3
    })
}

/** Prominent error notification (top-right, stays 5s) */
export function notifyError(message: string, description?: string) {
    getNotification().error({
        message,
        description,
        placement: 'topRight',
        duration: 5
    })
}

/** Modal to name a new template when saving from current estimate */
export function confirmSaveTemplate({ onOk }: { onOk: (name: string) => void }) {
    let name = ''
    getModal().confirm({
        title: 'Save as Template',
        width: 440,
        centered: true,
        icon: <AppstoreAddOutlined style={{ color: '#7c3aed', fontSize: 20 }} />,
        content: (
            <div style={{ paddingTop: 8 }}>
                <p style={{ marginBottom: 8, opacity: 0.7, fontSize: 13 }}>Enter a name for this template:</p>
                <Input
                    allowClear
                    placeholder="e.g. Stamped Patio w/ Rebar"
                    onChange={(e) => { name = e.target.value }}
                />
            </div>
        ),
        okText: 'Save Template',
        cancelText: 'Cancel',
        okButtonProps: { size: 'large' },
        cancelButtonProps: { size: 'large' },
        onOk: () => onOk(name)
    })
}

export function confirmDuplicate({
    initialName,
    onOk
}: {
    initialName: string
    onOk: (clientName: string) => void
}) {
    // Use a ref-like mutable closure so the input value is captured on OK
    let clientName = initialName

    getModal().confirm({
        title: 'Duplicate Estimate',
        width: 440,
        centered: true,
        icon: <CopyOutlined style={{ color: '#3b82f6', fontSize: 20 }} />,
        content: (
            <div style={{ paddingTop: 8 }}>
                <p style={{ marginBottom: 8, opacity: 0.7, fontSize: 13 }}>Edit client name for the copy:</p>
                <Input
                    defaultValue={initialName}
                    allowClear
                    onChange={(e) => { clientName = e.target.value }}
                    placeholder="Client name"
                />
            </div>
        ),
        okText: 'Duplicate',
        cancelText: 'Cancel',
        okButtonProps: { size: 'large' },
        cancelButtonProps: { size: 'large' },
        onOk: () => onOk(clientName)
    })
}
