import React, { useState, useRef } from 'react'
import { Input, App } from 'antd'
import { DeleteOutlined, ExclamationCircleOutlined, FileTextOutlined, CopyOutlined, AppstoreAddOutlined } from '@ant-design/icons'
import { getModal, getNotification } from './appHolder'
import { C } from './colors'
import { t } from '../i18n'

interface ConfirmOptions {
    title: string
    content?: string
    okText?: string
    cancelText?: string
    onOk: () => void | Promise<void>
}

const BASE_MODAL = { width: 440, centered: true, okButtonProps: { size: 'large' as const }, cancelButtonProps: { size: 'large' as const } }

/** Large centered danger confirm — for destructive actions (delete, remove) */
export function confirmDanger({ title, content, okText = t('common.delete'), cancelText = t('common.cancel'), onOk }: ConfirmOptions) {
    getModal().confirm({
        ...BASE_MODAL,
        title,
        content,
        icon: <DeleteOutlined style={{ color: C.brand, fontSize: 20 }} />,
        okText,
        cancelText,
        okButtonProps: { ...BASE_MODAL.okButtonProps, danger: true },
        onOk
    })
}

/** Large centered warning confirm — for risky/irreversible actions (clear, discard changes) */
export function confirmWarning({ title, content, okText = t('common.continue'), cancelText = t('common.cancel'), onOk }: ConfirmOptions) {
    getModal().confirm({
        ...BASE_MODAL,
        title,
        content,
        icon: <ExclamationCircleOutlined style={{ color: C.warning, fontSize: 20 }} />,
        okText,
        cancelText,
        okButtonProps: { ...BASE_MODAL.okButtonProps, danger: true },
        onOk
    })
}

/** Large centered info confirm — for neutral actions (generate contract, send, etc.) */
export function confirmAction({ title, content, okText = t('common.yes'), cancelText = t('common.no'), onOk }: ConfirmOptions) {
    getModal().confirm({
        ...BASE_MODAL,
        title,
        content,
        icon: <FileTextOutlined style={{ color: C.info, fontSize: 20 }} />,
        okText,
        cancelText,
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
    // H-24: a small live component keeps the typed value in component state
    // and exposes the most-recent value to a ref read by the modal's onOk.
    const latestName = { current: '' }
    getModal().confirm({
        ...BASE_MODAL,
        title: t('common.saveAsTemplate'),
        icon: <AppstoreAddOutlined style={{ color: C.purple, fontSize: 20 }} />,
        content: (
            <SaveTemplateForm
                onChange={(n) => { latestName.current = n }}
                onSubmit={() => onOk(latestName.current)}
            />
        ),
        okText: t('common.saveTemplate'),
        cancelText: t('common.cancel'),
        onOk: () => { onOk(latestName.current) }
    })
}

function SaveTemplateForm({
    onChange,
    onSubmit
}: {
    onChange: (name: string) => void
    onSubmit: () => void
}) {
    const [name, setName] = useState('')
    return (
        <div style={{ paddingTop: 8 }}>
            <p style={{ marginBottom: 8, opacity: 0.7, fontSize: 13 }}>{t('common.enterTemplateName')}</p>
            <Input
                allowClear
                autoFocus
                placeholder={t('common.templatePlaceholder')}
                value={name}
                onChange={(e) => {
                    setName(e.target.value)
                    onChange(e.target.value)
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && name.trim()) onSubmit()
                }}
            />
        </div>
    )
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
        ...BASE_MODAL,
        title: t('common.duplicateEstimate'),
        icon: <CopyOutlined style={{ color: C.info, fontSize: 20 }} />,
        content: (
            <div style={{ paddingTop: 8 }}>
                <p style={{ marginBottom: 8, opacity: 0.7, fontSize: 13 }}>{t('common.editClientName')}</p>
                <Input
                    defaultValue={initialName}
                    allowClear
                    onChange={(e) => { clientName = e.target.value }}
                    placeholder={t('common.clientNamePlaceholder')}
                />
            </div>
        ),
        okText: t('common.duplicate'),
        cancelText: t('common.cancel'),
        onOk: () => onOk(clientName)
    })
}
