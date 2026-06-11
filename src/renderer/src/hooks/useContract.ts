import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '../store/settingsStore'
import { ContractPDF } from '../utils/contractTemplate'
import { getMsg } from '../utils/appHolder'
import { toSlug } from '../utils/constants'
import { savePdfFile } from '../utils/exportFile'
import { resolveLogoDataUrl } from './useLogoDataUrl'
import type { Estimate } from '../types/estimate'

export function useContract() {
    const { t, i18n } = useTranslation()
    const settings = useSettingsStore((s) => s.settings)

    const generateAndSaveContract = useCallback(
        async (estimate: Estimate): Promise<boolean> => {
            const msg = getMsg()
            const hide = msg.loading(t('contract.saving'), 0)
            try {
                const logoDataUrl = await resolveLogoDataUrl(settings.company.logoPath)
                const doc = ContractPDF({ estimate, settings, lang: i18n.language, logoDataUrl })
                const clientSlug = toSlug(estimate.meta.clientName)
                const fileName = `Contract_${estimate.estimateNumber || 'DRAFT'}_${clientSlug}.pdf`

                const result = await savePdfFile(doc, fileName)
                hide()

                if (result.canceled) return false
                if (!result.success) {
                    msg.error(result.error ?? t('contract.saveFailed'))
                    return false
                }

                msg.success(`${t('contract.saved')}: ${result.fileName}`)
                return true
            } catch (err) {
                hide()
                getMsg().error(t('contract.generateFailed'))
                return false
            }
        },
        [settings, t, i18n.language]
    )

    return { generateAndSaveContract }
}
