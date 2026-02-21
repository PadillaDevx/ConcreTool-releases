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
