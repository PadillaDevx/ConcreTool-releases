import { useCallback } from 'react'
import { pdf } from '@react-pdf/renderer'
import { message } from 'antd'
import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '../store/settingsStore'
import { ContractPDF } from '../utils/contractTemplate'
import { toSlug } from '../utils/constants'
import type { Estimate } from '../types/estimate'

export function useContract() {
    const { t, i18n } = useTranslation()
    const settings = useSettingsStore((s) => s.settings)

    const generateAndSaveContract = useCallback(
        async (estimate: Estimate): Promise<boolean> => {
            const hide = message.loading(t('contract.saving'), 0)
            try {
                const doc = ContractPDF({ estimate, settings, lang: i18n.language })
                const blob = await pdf(doc).toBlob()
                // Convert to Uint8Array for reliable IPC serialization on Windows
                const buffer = new Uint8Array(await blob.arrayBuffer())

                const clientSlug = toSlug(estimate.meta.clientName)

                const fileName = `Contract_${estimate.estimateNumber || 'DRAFT'}_${clientSlug}.pdf`

                const result = await window.electronAPI.pdf.save(buffer, fileName)
                hide()

                if (result.canceled) return false
                if (!result.success) {
                    message.error(result.error ?? t('contract.saveFailed'))
                    return false
                }

                message.success(`${t('contract.saved')}: ${result.fileName}`)
                return true
            } catch (err) {
                hide()
                message.error(t('contract.generateFailed'))
                return false
            }
        },
        [settings, t, i18n.language]
    )

    return { generateAndSaveContract }
}
