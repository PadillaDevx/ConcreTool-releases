import React, { useCallback } from 'react'
import { pdf } from '@react-pdf/renderer'
import { App } from 'antd'
import { FileTextOutlined, TeamOutlined, CopyOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../store/estimateStore'
import { useSettingsStore } from '../store/settingsStore'
import { EstimatePDF } from '../utils/pdfTemplate'
import type { PdfMode } from '../utils/pdfTemplate'
import { toSlug } from '../utils/constants'
import { getModal } from '../utils/appHolder'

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

    /** Generate and save a single PDF with the given mode */
    const savePdf = useCallback(async (mode: PdfMode): Promise<boolean> => {
        const hide = message.loading(t('pdf.saving'), 0)
        try {
            const doc = EstimatePDF({ estimate, settings, mode })
            const blob = await pdf(doc).toBlob()
            const buffer = new Uint8Array(await blob.arrayBuffer())

            const clientSlug = toSlug(estimate.meta.clientName)
            const companySlug = toSlug(settings.company.name || 'Estimate', 20)
            const suffix = mode === 'client' ? '_client' : '_contractor'

            const fileName = `${companySlug}_${estimate.estimateNumber || 'DRAFT'}_${clientSlug}${suffix}.pdf`

            const result = await window.electronAPI.pdf.save(buffer, fileName)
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
                icon: <FileTextOutlined style={{ color: '#3b82f6', fontSize: 20 }} />,
                width: 460,
                centered: true,
                content: (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12 }}>
                        <button onClick={() => handleChoice('client')} style={btnStyle('#3b82f6')}>
                            <TeamOutlined style={{ marginRight: 8 }} />
                            {t('pdf.clientCopy')}
                        </button>
                        <button onClick={() => handleChoice('contractor')} style={btnStyle('#ef4444')}>
                            <FileTextOutlined style={{ marginRight: 8 }} />
                            {t('pdf.contractorCopy')}
                        </button>
                        <button onClick={() => handleChoice('both')} style={btnStyle('#7c3aed')}>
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

function btnStyle(color: string): React.CSSProperties {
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
