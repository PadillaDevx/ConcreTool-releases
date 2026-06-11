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

let _msg: MessageInstance | undefined
let _notification: NotificationInstance | undefined
let _modal: ModalType | undefined

function ensureHolder(): { mounted: boolean } {
    return { mounted: Boolean(_msg && _notification && _modal) }
}

export function getMsg(): MessageInstance {
    if (!_msg) throw new Error('[appHolder] getMsg() called before <AppHolder> mounted')
    return _msg
}

export function getNotification(): NotificationInstance {
    if (!_notification) throw new Error('[appHolder] getNotification() called before <AppHolder> mounted')
    return _notification
}

export function getModal(): ModalType {
    if (!_modal) throw new Error('[appHolder] getModal() called before <AppHolder> mounted')
    return _modal
}

/**
 * Safe variants that no-op if the holder isn't mounted yet.
 * Use these in flows that may run before React mounts (intervals, async callbacks).
 */
export function tryGetMsg(): MessageInstance | undefined { return _msg }
export function tryGetNotification(): NotificationInstance | undefined { return _notification }
export function tryGetModal(): ModalType | undefined { return _modal }

export function isAppHolderMounted(): boolean {
    return ensureHolder().mounted
}

export function AppHolder() {
    const { message, notification, modal } = App.useApp()
    useEffect(() => {
        _msg = message
        _notification = notification
        _modal = modal
        return () => {
            _msg = undefined
            _notification = undefined
            _modal = undefined
        }
    }, [message, notification, modal])
    return null
}
