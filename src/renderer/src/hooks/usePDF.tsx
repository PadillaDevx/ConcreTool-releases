import { useCallback, type CSSProperties } from 'react'
import { App } from 'antd'
import { FileTextOutlined, TeamOutlined, CopyOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../store/estimateStore'
import { useSettingsStore } from '../store/settingsStore'
import { EstimatePDF } from '../utils/pdfTemplate'
import type { PdfMode } from '../utils/pdfTemplate'
import { toSlug } from '../utils/constants'
import { C } from '../utils/colors'
import { getModal } from '../utils/appHolder'
import { savePdfFile } from '../utils/exportFile'
import { resolveLogoDataUrl } from '../hooks/useLogoDataUrl'

export function usePDF() {
    const { t } = useTranslation()
    const { message } = App.useApp()
    const estimate = useEstimateStore((s) => s.current)
    const settings = useSettingsStore((s) => s.settings)

    const validate = useCallback((): string[] => {
        const errors: string[] = []

        if (!estimate.meta.clientName.trim()) {
            errors.push(t('pdf.missingClient'))
        }

        const hasArea = estimate.serviceAreas.some(
            (a) => a.concrete.subSections?.some((s) => s.volumeFt3 > 0)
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

    /** Generate and save a single PDF with the given mode */
    const savePdf = useCallback(async (mode: PdfMode): Promise<boolean> => {
        const hide = message.loading(t('pdf.saving'), 0)
        try {
            const logoDataUrl = await resolveLogoDataUrl(settings.company.logoPath)
            const doc = EstimatePDF({ estimate, settings, mode, logoDataUrl })
            const clientSlug = toSlug(estimate.meta.clientName)
            const companySlug = toSlug(settings.company.name || 'Estimate', 20)
            const suffix = mode === 'client' ? '_client' : '_contractor'
            const fileName = `${companySlug}_${estimate.estimateNumber || 'DRAFT'}_${clientSlug}${suffix}.pdf`

            const result = await savePdfFile(doc, fileName)
            hide()

            if (result.canceled) return false
            if (!result.success) {
                message.error(result.error ?? t('pdf.saveFailed'))
                return false
            }

            message.success(`${t('pdf.saved')}: ${result.fileName}`)
            return true
        } catch {
            hide()
            message.error(t('pdf.generateFailed'))
            return false
        }
    }, [estimate, settings, t, message])

    /** Show mode picker, then generate */
    const generateAndSave = useCallback((): Promise<boolean> => {
        const errors = validate()
        if (errors.length > 0) {
            getModal().warning({
                title: t('pdf.validationTitle'),
                content: (
                    <ul style={{ margin: 0, paddingLeft: 20 }}>
                        {errors.map((err, i) => (
                            <li key={i}>{err}</li>
                        ))}
                    </ul>
                )
            })
            return Promise.resolve(false)
        }

        return new Promise<boolean>((resolve) => {
            const handleChoice = async (choice: 'client' | 'contractor' | 'both') => {
                instance.destroy()
                if (choice === 'both') {
                    await savePdf('client')
                    await savePdf('contractor')
                } else {
                    await savePdf(choice)
                }
                resolve(true)
            }

            const instance = getModal().confirm({
                title: t('pdf.chooseCopy'),
                icon: <FileTextOutlined style={{ color: C.info, fontSize: 20 }} />,
                width: 460,
                centered: true,
                content: (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12 }}>
                        <button onClick={() => handleChoice('client')} style={btnStyle(C.info)}>
                            <TeamOutlined style={{ marginRight: 8 }} />
                            {t('pdf.clientCopy')}
                        </button>
                        <button onClick={() => handleChoice('contractor')} style={btnStyle(C.brand)}>
                            <FileTextOutlined style={{ marginRight: 8 }} />
                            {t('pdf.contractorCopy')}
                        </button>
                        <button onClick={() => handleChoice('both')} style={btnStyle(C.purple)}>
                            <CopyOutlined style={{ marginRight: 8 }} />
                            {t('pdf.bothCopies')}
                        </button>
                    </div>
                ),
                okButtonProps: { style: { display: 'none' } },
                cancelText: t('common.cancel'),
                onCancel: () => resolve(false),
            })
        })
    }, [validate, savePdf, t])

    return { generateAndSave }
}

function btnStyle(color: string): CSSProperties {
    return {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        padding: '10px 16px',
        borderRadius: 6,
        border: `1.5px solid ${color}`,
        background: 'transparent',
        color,
        fontWeight: 600,
        fontSize: 14,
        cursor: 'pointer'
    }
}
