import type { ProjectType, EstimateStatus, ShapeType } from '../types/estimate'

/** All available project types (for selects and filters) */
export const PROJECT_TYPES: ProjectType[] = [
    'regular', 'stamped', 'demolition', 'driveway', 'patio', 'sidewalk', 'steps', 'custom'
]

/** All statuses available for filtering */
export const STATUS_OPTIONS: EstimateStatus[] = ['draft', 'sent', 'pending', 'approved', 'rejected', 'expired', 'pending_response']

/** Statuses a user can manually change to */
export const STATUS_CHANGE_OPTIONS: EstimateStatus[] = ['draft', 'pending', 'sent', 'approved', 'rejected', 'expired', 'pending_response']

/** An estimate is considered expired after this many days in 'sent' or 'pending' state. */
const EXPIRY_DAYS = 30
const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Derive the effective status for display and filtering.
 *
 * Estimates that have been sitting in 'sent' or 'pending' for more than
 * `EXPIRY_DAYS` are treated as 'expired' so the dashboard count is
 * meaningful and the UI can prompt the contractor to follow up.
 */
export function getEffectiveStatus(row: { status: string; created_at: string }): EstimateStatus {
    if (row.status === 'sent' || row.status === 'pending') {
        const created = new Date(row.created_at).getTime()
        if (!Number.isNaN(created) && Date.now() - created > EXPIRY_DAYS * MS_PER_DAY) {
            return 'expired'
        }
    }
    return row.status as EstimateStatus
}

/** Color map for project type tags — hex colors for consistency across all views */
export const TYPE_COLOR_MAP: Record<string, string> = {
    stamped: '#7c3aed',
    regular: '#16a34a',
    driveway: '#2563eb',
    demolition: '#dc2626',
    patio: '#ca8a04',
    sidewalk: '#0891b2',
    steps: '#d97706',
    custom: '#6b7280'
}

/** Slugify a string for safe filenames */
export function toSlug(str: string, maxLength = 30): string {
    return str
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/gi, '')
        .substring(0, maxLength)
}

/** US states */
export const US_STATES = [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
    'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
    'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
    'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
    'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
    'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
    'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
    'Wisconsin', 'Wyoming'
]

/** Mexican states */
export const MX_STATES = [
    'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas',
    'Chihuahua', 'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Guanajuato',
    'Guerrero', 'Hidalgo', 'Jalisco', 'México', 'Michoacán', 'Morelos', 'Nayarit',
    'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí',
    'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas'
]

/** Countries */
export const COUNTRIES = [
    { value: 'US', label: 'United States' },
    { value: 'MX', label: 'México' }
]

/** Display labels for each concrete shape type */
export const SHAPE_LABELS: Record<ShapeType, string> = {
    rectangular: 'Rectangular',
    circular: 'Circular',
    tube: 'Tube / Pier',
    stairs: 'Stairs',
    curb: 'Curb & Gutter',
}

/** Display labels for each input field per shape type */
export const SHAPE_FIELD_LABELS: Record<ShapeType, Record<string, string>> = {
    rectangular: { length: 'Length', width: 'Width', thickness: 'Thickness' },
    circular: { diameter: 'Diameter', height: 'Height / Depth' },
    tube: { outerDiameter: 'Outer Ø', innerDiameter: 'Inner Ø', height: 'Height' },
    stairs: { numberOfSteps: 'Steps', run: 'Run', rise: 'Rise', width: 'Width', platformDepth: 'Platform Depth' },
    curb: { length: 'Length', curbDepth: 'Curb Depth', curbHeight: 'Curb Height', gutterWidth: 'Gutter Width', flagThickness: 'Flag Thickness' },
}
