import { useCallback } from 'react'
import { pdf } from '@react-pdf/renderer'
import { message } from 'antd'
import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '../store/settingsStore'
import { LedgerPDF } from '../utils/ledgerTemplate'
import { generateLedgerExcel } from '../utils/ledgerExcel'
import { toSlug } from '../utils/constants'
import type { EstimateRow } from '../types/estimate'

export type LedgerFormat = 'pdf' | 'excel'

export function useLedgerExport() {
    const { t } = useTranslation()
    const settings = useSettingsStore((s) => s.settings)

    const exportLedger = useCallback(
        async (
            rows: EstimateRow[],
            dateFrom: string,
            dateTo: string,
            format: LedgerFormat
        ): Promise<boolean> => {
            if (rows.length === 0) {
                message.warning(t('ledger.noData'))
                return false
            }

            const hide = message.loading(t('ledger.generating'), 0)

            try {
                const companySlug = toSlug(settings.company.name || 'Ledger', 20)
                const fromSlug = dateFrom.replace(/-/g, '')
                const toSlug_ = dateTo.replace(/-/g, '')

                if (format === 'pdf') {
                    const doc = LedgerPDF({ rows, settings, dateFrom, dateTo })
                    const blob = await pdf(doc).toBlob()
                    // Convert to Uint8Array for reliable IPC serialization on Windows
                    const buffer = new Uint8Array(await blob.arrayBuffer())
                    const fileName = `${companySlug}_Ledger_${fromSlug}_${toSlug_}.pdf`

                    const result = await window.electronAPI.pdf.save(buffer, fileName)
                    hide()

                    if (result.canceled) return false
                    if (!result.success) {
                        message.error(result.error ?? t('ledger.saveFailed'))
                        return false
                    }

                    message.success(`${t('ledger.saved')}: ${result.fileName}`)
                    return true
                } else {
                    // Excel
                    const buffer = await generateLedgerExcel({ rows, settings, dateFrom, dateTo })
                    const fileName = `${companySlug}_Ledger_${fromSlug}_${toSlug_}.xlsx`

                    const result = await window.electronAPI.xlsx.save(buffer, fileName)
                    hide()

                    if (result.canceled) return false
                    if (!result.success) {
                        message.error(result.error ?? t('ledger.saveFailed'))
                        return false
                    }

                    message.success(`${t('ledger.saved')}: ${result.fileName}`)
                    return true
                }
            } catch (err) {
                hide()
                console.error('Ledger export error:', err)
                message.error(t('ledger.exportFailed'))
                return false
            }
        },
        [settings, t]
    )

    return { exportLedger }
}
