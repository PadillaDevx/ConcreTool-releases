import { ReactElement } from 'react'
import { pdf } from '@react-pdf/renderer'

interface SaveResult {
    success: boolean
    filePath?: string
    fileName?: string
    canceled?: boolean
    error?: string
}

/**
 * Render a react-pdf document to buffer and save via native dialog.
 * Returns the SaveResult from the main process.
 */
export async function savePdfFile(doc: ReactElement, fileName: string): Promise<SaveResult> {
    const blob = await pdf(doc).toBlob()
    const buffer = new Uint8Array(await blob.arrayBuffer())
    return window.electronAPI.pdf.save(buffer, fileName)
}

/**
 * Save an Excel buffer (Uint8Array) via native dialog.
 * Returns the SaveResult from the main process.
 */
export async function saveExcelFile(buffer: Uint8Array, fileName: string): Promise<SaveResult> {
    return window.electronAPI.xlsx.save(buffer, fileName)
}
