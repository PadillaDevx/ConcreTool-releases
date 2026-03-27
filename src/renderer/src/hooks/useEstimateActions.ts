import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { App } from 'antd'
import { useTranslation } from 'react-i18next'
import { useEstimateStore } from '../store/estimateStore'
import { useSettingsStore } from '../store/settingsStore'
import { confirmDuplicate } from '../utils/appModals'


import type { Estimate, EstimateRow } from '../types/estimate'
import { defaultEstimate } from '../types/estimate'

export function rowToEstimate(row: EstimateRow): Estimate {
    const data = JSON.parse(row.data_json || '{}') as Partial<Estimate>
    return {
        id: row.id,
        estimateNumber: row.estimate_number,
        meta: data.meta ?? {
            clientName: row.client_name,
            clientAddress: row.client_address,
            projectType: row.project_type as Estimate['meta']['projectType'],
            date: row.created_at.split('T')[0],
            notes: row.notes
        },
        serviceAreas: data.serviceAreas ?? [],
        status: row.status as Estimate['status'],
        currency: row.currency as Estimate['currency'],
        unitSystem: row.unit_system as Estimate['unitSystem'],
        taxPercent: data.taxPercent ?? 0,
        grandTotal: row.total_amount,
        createdAt: row.created_at,
        updatedAt: row.updated_at
    }
}

export function useEstimateActions() {
    const { t } = useTranslation()
    const { message } = App.useApp()
    const [isLoading, setIsLoading] = useState(false)
    const navigate = useNavigate()
    const setEstimate = useEstimateStore((s) => s.setEstimate)
    const resetEstimate = useEstimateStore((s) => s.resetEstimate)
    const setSaving = useEstimateStore((s) => s.setSaving)
    const settings = useSettingsStore((s) => s.settings)

    const startNew = useCallback(() => {
        const fresh = defaultEstimate()
        fresh.currency = settings.currency
        fresh.unitSystem = settings.unitSystem

        // Pre-fill global default prices into every service area
        const { rebarCostPerPiece, gravelPricePerTrailer, helperDailyRate } = settings.globalDefaults
        fresh.serviceAreas.forEach((area) => {
            if (rebarCostPerPiece > 0) area.rebar.costPerPiece = rebarCostPerPiece
            if (gravelPricePerTrailer > 0) area.gravel.pricePerTrailer = gravelPricePerTrailer
            // helpers.gas is not a rate, daily rate lives in individual helper entries — skip for now
        })

        setEstimate(fresh)
        navigate('/estimate/new')
    }, [setEstimate, navigate, settings])

    const loadEstimate = useCallback(
        async (id: number) => {
            setIsLoading(true)
            try {
                const row = (await window.electronAPI.estimates.get(id)) as unknown as EstimateRow | null
                if (!row) {
                    message.error(t('estimate.notFound'))
                    resetEstimate()
                    navigate(-1)
                    return
                }
                setEstimate(rowToEstimate(row))
            } finally {
                setIsLoading(false)
            }
        },
        [setEstimate, resetEstimate, navigate, t]
    )

    /** Core save — persists to DB, returns saved estimate id or null on failure */
    const persistEstimate = useCallback(async (statusOverride?: string): Promise<number | null> => {
        const { current } = useEstimateStore.getState()
        setSaving(true)
        try {
            const payload = {
                clientName: current.meta.clientName,
                clientAddress: current.meta.clientAddress,
                projectType: current.meta.projectType,
                status: statusOverride ?? current.status,
                currency: current.currency,
                unitSystem: current.unitSystem,
                totalAmount: current.grandTotal,
                notes: current.meta.notes,
                data: current
            }

            let row: EstimateRow
            if (current.id) {
                row = (await window.electronAPI.estimates.update(current.id, payload)) as unknown as EstimateRow
            } else {
                row = (await window.electronAPI.estimates.create(payload)) as unknown as EstimateRow
            }
            setEstimate(rowToEstimate(row))
            return row.id
        } catch {
            message.error(t('estimate.saveFailed'))
            return null
        } finally {
            setSaving(false)
        }
    }, [setEstimate, setSaving, t])

    /** Public save — saves, resets form, and navigates to history */
    const saveEstimate = useCallback(async (statusOverride?: string): Promise<boolean> => {
        const id = await persistEstimate(statusOverride)
        if (id == null) return false
        message.success(t('estimate.saved'))
        resetEstimate()
        navigate('/history')
        return true
    }, [persistEstimate, resetEstimate, navigate, t])

    const duplicateEstimate = useCallback(
        async (id: number) => {
            const row = (await window.electronAPI.estimates.get(id)) as unknown as EstimateRow | null
            if (!row) return
            const original = rowToEstimate(row)

            confirmDuplicate({
                initialName: original.meta.clientName,
                onOk: (clientName: string) => {
                    const dupe: Estimate = {
                        ...original,
                        id: undefined,
                        estimateNumber: '',
                        status: 'draft',
                        meta: {
                            ...original.meta,
                            clientName: clientName || `${original.meta.clientName} (copy)`,
                            date: new Date().toISOString().split('T')[0]
                        }
                    }
                    setEstimate(dupe)
                    navigate('/estimate/new')
                }
            })
        },
        [setEstimate, navigate]
    )

    const deleteEstimate = useCallback(async (id: number): Promise<boolean> => {
        try {
            await window.electronAPI.estimates.delete(id)
            message.success(t('estimate.deleted'))
            return true
        } catch {
            message.error(t('estimate.deleteFailed'))
            return false
        }
    }, [t])

    const updateStatus = useCallback(async (id: number, status: string): Promise<boolean> => {
        try {
            await window.electronAPI.estimates.updateStatus(id, status)
            message.success(t('estimate.statusUpdated'))
            return true
        } catch {
            message.error(t('estimate.saveFailed'))
            return false
        }
    }, [t])

    const markSent = useCallback(async (): Promise<boolean> => {
        const savedId = await persistEstimate()
        if (savedId == null) return false
        try {
            await window.electronAPI.estimates.updateStatus(savedId, 'pending')
            message.success(t('estimate.markedSent'))

            // Reset form and navigate to history
            resetEstimate()
            navigate('/history')

            return true
        } catch {
            return false
        }
    }, [persistEstimate, resetEstimate, navigate, t])

    /** Silent auto-save — persists without navigating or showing a success toast */
    const autoSave = useCallback(async (): Promise<boolean> => {
        const id = await persistEstimate()
        return id != null
    }, [persistEstimate])

    return {
        isLoading,
        startNew,
        loadEstimate,
        saveEstimate,
        autoSave,
        duplicateEstimate,
        deleteEstimate,
        updateStatus,
        markSent
    }
}
