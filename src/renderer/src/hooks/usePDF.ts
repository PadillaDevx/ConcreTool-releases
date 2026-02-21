import { useCallback } from 'react'
import { pdf } from '@react-pdf/renderer'
import { message } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../store/estimateStore'
import { useSettingsStore } from '../store/settingsStore'
import { EstimatePDF } from '../utils/pdfTemplate'
import { toSlug } from '../utils/constants'

export function usePDF() {
    const { t } = useTranslation()
    const estimate = useEstimateStore((s) => s.current)
    const settings = useSettingsStore((s) => s.settings)

    const generateAndSave = useCallback(async (): Promise<boolean> => {
        const hide = message.loading(t('pdf.saving'), 0)
        try {
            const doc = EstimatePDF({ estimate, settings })
            const blob = await pdf(doc).toBlob()
            const buffer = await blob.arrayBuffer()

            const clientSlug = toSlug(estimate.meta.clientName)
            const companySlug = toSlug(settings.company.name || 'Estimate', 20)

            const fileName = `${companySlug}_${estimate.estimateNumber || 'DRAFT'}_${clientSlug}.pdf`

            const result = await window.electronAPI.pdf.save(buffer, fileName)
            hide()

            if (result.canceled) return false
            if (!result.success) {
                message.error(result.error ?? t('pdf.saveFailed'))
                return false
            }

            message.success(`${t('pdf.saved')}: ${result.fileName}`)
            return true
        } catch (err) {
            hide()
            message.error(t('pdf.generateFailed'))
            return false
        }
    }, [estimate, settings, t])

    return { generateAndSave }
}
