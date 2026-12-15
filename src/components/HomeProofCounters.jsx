import { useEffect, useRef, useState } from 'react'

const DURATION_MS = 4000
const ROOT_MARGIN_BOTTOM = 40

const operationStats = [
  { end: 21, label: 'entregas realizadas por mês', format: n => `${Math.round(n)} mil+` },
  {
    end: 5400,
    label: 'transportadas por mês',
    format: n => `${Math.round(n).toLocaleString('pt-BR')} t`,
  },
  { end: 400, label: 'colaboradores diretos', format: n => `${Math.round(n)}+` },
  { end: 8, label: 'unidades no Nordeste', format: n => `${Math.round(n)}` },
]

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function HomeProofCounters() {
  const containerRef = useRef(null)
  const startedRef = useRef(false)
  const [displayValues, setDisplayValues] = useState(() => operationStats.map(stat => stat.format(0)))

  useEffect(() => {
    const el = containerRef.current
    if (!el) return undefined

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      setDisplayValues(operationStats.map(stat => stat.format(stat.end)))
      return undefined
    }

    const runCountUp = () => {
      if (startedRef.current) return
      startedRef.current = true

      const startTime = performance.now()

      const tick = now => {
        const progress = Math.min((now - startTime) / DURATION_MS, 1)
        const eased = easeOutCubic(progress)
        setDisplayValues(operationStats.map(stat => stat.format(stat.end * eased)))
        if (progress < 1) requestAnimationFrame(tick)
      }

      requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        runCountUp()
        observer.disconnect()
      },
      { threshold: 0, rootMargin: `0px 0px ${ROOT_MARGIN_BOTTOM}px 0px` },
    )

    observer.observe(el)

    return () => observer.disconnect()
  }, [])

  return (
    <div ref={containerRef} className="home-proof__stats">
      {operationStats.map((stat, index) => (
        <div key={stat.label}>
          <strong>{displayValues[index]}</strong>
          <span>{stat.label}</span>
        </div>
      ))}
    </div>
  )
}