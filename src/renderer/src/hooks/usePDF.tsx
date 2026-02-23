import { useCallback } from 'react'
import { pdf } from '@react-pdf/renderer'
import { message, Modal } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../store/estimateStore'
import { useSettingsStore } from '../store/settingsStore'
import { EstimatePDF } from '../utils/pdfTemplate'
import { toSlug } from '../utils/constants'

export function usePDF() {
    const { t } = useTranslation()
    const estimate = useEstimateStore((s) => s.current)
    const settings = useSettingsStore((s) => s.settings)

    const validate = useCallback((): string[] => {
        const errors: string[] = []

        if (!estimate.meta.clientName.trim()) {
            errors.push(t('pdf.missingClient'))
        }

        const hasArea = estimate.serviceAreas.some(
            (a) => a.concrete.length > 0 && a.concrete.width > 0
        )
        if (!hasArea) {
            errors.push(t('pdf.missingDimensions'))
        }

        const hasPrice = estimate.serviceAreas.some(
            (a) => a.concrete.pricePerSqFt > 0
        )
        if (!hasPrice) {
            errors.push(t('pdf.missingPrice'))
        }

        return errors
    }, [estimate, t])

    const generateAndSave = useCallback(async (): Promise<boolean> => {
        // Validate before generating
        const errors = validate()
        if (errors.length > 0) {
            Modal.warning({
                title: t('pdf.validationTitle'),
                content: (
                    <ul style={{ margin: 0, paddingLeft: 20 }}>
                        {errors.map((err, i) => (
                            <li key={i}>{err}</li>
                        ))}
                    </ul>
                )
            })
            return false
        }

        const hide = message.loading(t('pdf.saving'), 0)
        try {
            const doc = EstimatePDF({ estimate, settings })
            const blob = await pdf(doc).toBlob()
            const arrayBuf = await blob.arrayBuffer()
            // Convert to Uint8Array for reliable IPC serialization on Windows
            const buffer = new Uint8Array(arrayBuf)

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
    }, [estimate, settings, t, validate])

    return { generateAndSave }
}
