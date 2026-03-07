/**
 * AppHolder — bridges Ant Design's App context (theme-aware message/notification/modal)
 * to non-hook utilities like appModals.tsx.
 *
 * Usage: render <AppHolder /> once inside <App> (done in App.tsx),
 * then call getMsg() / getNotification() / getModal() anywhere.
 */
import { useEffect } from 'react'
import { App } from 'antd'
import type { MessageInstance } from 'antd/es/message/interface'
import type { NotificationInstance } from 'antd/es/notification/interface'
import type { ModalStaticFunctions } from 'antd/es/modal/confirm'

type ModalType = Omit<ModalStaticFunctions, 'warn'>

let _msg: MessageInstance
let _notification: NotificationInstance
let _modal: ModalType

export function getMsg(): MessageInstance { return _msg }
export function getNotification(): NotificationInstance { return _notification }
export function getModal(): ModalType { return _modal }

export function AppHolder() {
    const { message, notification, modal } = App.useApp()
    useEffect(() => {
        _msg = message
        _notification = notification
        _modal = modal
    })
    return null
}
