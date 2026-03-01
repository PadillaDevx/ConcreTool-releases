import type { ProjectType, EstimateStatus } from '../types/estimate'

/** All available project types (for selects and filters) */
export const PROJECT_TYPES: ProjectType[] = [
    'regular', 'stamped', 'demolition', 'driveway', 'patio', 'sidewalk', 'steps', 'custom'
]

/** All statuses available for filtering */
export const STATUS_OPTIONS: EstimateStatus[] = ['draft', 'sent', 'pending', 'approved', 'rejected']

/** Statuses a user can manually change to */
export const STATUS_CHANGE_OPTIONS: EstimateStatus[] = ['draft', 'pending', 'approved', 'rejected']

/** Color map for project type tags */
export const TYPE_COLOR_MAP: Record<string, string> = {
    stamped: 'purple',
    regular: 'green',
    driveway: 'blue',
    demolition: 'volcano',
    patio: 'gold',
    sidewalk: 'cyan',
    steps: 'geekblue',
    custom: 'default'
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
