import React from 'react'
import { Modal, notification } from 'antd'
import { DeleteOutlined, ExclamationCircleOutlined, FileTextOutlined } from '@ant-design/icons'

interface ConfirmOptions {
    title: string
    content?: string
    okText?: string
    cancelText?: string
    onOk: () => void | Promise<void>
}

/** Large centered danger confirm — for destructive actions (delete, remove) */
export function confirmDanger({ title, content, okText = 'Delete', cancelText = 'Cancel', onOk }: ConfirmOptions) {
    Modal.confirm({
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
    Modal.confirm({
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
    Modal.confirm({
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
    notification.success({
        message,
        description,
        placement: 'topRight',
        duration: 3
    })
}

/** Prominent error notification (top-right, stays 5s) */
export function notifyError(message: string, description?: string) {
    notification.error({
        message,
        description,
        placement: 'topRight',
        duration: 5
    })
}
