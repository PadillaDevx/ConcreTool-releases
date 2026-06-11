import type { ReactNode } from 'react'
import { InputNumber } from 'antd'
import type { InputNumberProps } from 'antd'

interface CalcInputProps extends Omit<InputNumberProps, 'readOnly'> {
    readOnly?: boolean
    suffix?: ReactNode
}

/**
 * Numeric input con fondo rojo suave para valores de solo lectura (calculados).
 * Dark:  fondo rgba(239,68,68,0.12), borde #ef4444, texto #ef4444
 * Light: fondo rgba(239,68,68,0.08), borde #ef4444, texto #ef4444
 */
export function CalcInput({ readOnly = false, suffix, style, className, precision = 2, ...rest }: CalcInputProps) {
    return (
        <InputNumber
            {...rest}
            precision={precision}
            readOnly={readOnly}
            suffix={suffix}
            className={`w-full ${readOnly ? 'calc-readonly' : ''} ${className ?? ''}`}
            style={{
                width: '100%',
                ...style
            }}
            onFocus={(e) => {
                requestAnimationFrame(() => (e.target as HTMLInputElement).select())
            }}
            formatter={(val) =>
                val !== undefined && val !== null && val !== ''
                    ? `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
                    : ''
            }
            parser={(val) => (val ? parseFloat(val.replace(/,/g, '')) : 0) as unknown as string}
        />
    )
}
