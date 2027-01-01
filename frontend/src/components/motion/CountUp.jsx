import { useEffect, useState } from 'react'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function CountUp({ value, currency = false }) {
  const numericValue = Number(value)
  const [displayValue, setDisplayValue] = useState(numericValue)

  useEffect(() => {
    if (!Number.isFinite(numericValue) || reduceMotion()) {
      setDisplayValue(numericValue)
      return undefined
    }
    let frame
    const started = performance.now()
    const initial = 0
    const duration = 520
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / duration)
      const eased = 1 - (1 - progress) ** 3
      setDisplayValue(initial + (numericValue - initial) * eased)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [numericValue])

  if (!Number.isFinite(numericValue)) return value
  const formatted = currency
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Math.round(displayValue))
    : Math.round(displayValue).toLocaleString('en-IN')
  const finalValue = currency
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(numericValue)
    : Math.round(numericValue).toLocaleString('en-IN')

  return <><span aria-hidden="true">{formatted}</span><span className="visually-hidden">{finalValue}</span></>
}
