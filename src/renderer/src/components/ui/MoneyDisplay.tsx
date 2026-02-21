import React, { useEffect, useRef, useState } from 'react'
import { useCurrency } from '../../hooks/useCurrency'

interface MoneyDisplayProps {
    amountUSD: number
    className?: string
    size?: 'sm' | 'md' | 'lg' | 'xl'
    muted?: boolean
}

/**
 * Formatted money display that animates when the value changes.
 */
export function MoneyDisplay({
    amountUSD,
    className = '',
    size = 'md',
    muted = false
}: MoneyDisplayProps) {
    const { format } = useCurrency()
    const [displayValue, setDisplayValue] = useState(amountUSD)
    const rafRef = useRef<number | null>(null)
    const startRef = useRef<number>(amountUSD)
    const targetRef = useRef<number>(amountUSD)
    const startTimeRef = useRef<number | null>(null)
    const DURATION = 300 // ms

    useEffect(() => {
        startRef.current = displayValue
        targetRef.current = amountUSD
        startTimeRef.current = null

        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)

        const animate = (timestamp: number) => {
            if (!startTimeRef.current) startTimeRef.current = timestamp
            const elapsed = timestamp - startTimeRef.current
            const progress = Math.min(elapsed / DURATION, 1)
            // ease-out cubic
            const eased = 1 - Math.pow(1 - progress, 3)
            const current = startRef.current + (targetRef.current - startRef.current) * eased
            setDisplayValue(Math.round(current * 100) / 100)
            if (progress < 1) {
                rafRef.current = requestAnimationFrame(animate)
            }
        }

        rafRef.current = requestAnimationFrame(animate)
        return () => {
            if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
        }
    }, [amountUSD])

    const sizeClass = {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg font-semibold',
        xl: 'text-2xl font-bold'
    }[size]

    const colorClass = muted
        ? 'text-gray-500 dark:text-gray-400'
        : 'text-gray-900 dark:text-gray-100'

    return (
        <span className={`font-mono tabular-nums ${sizeClass} ${colorClass} ${className}`}>
            {format(displayValue)}
        </span>
    )
}
