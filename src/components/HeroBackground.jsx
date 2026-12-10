import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

const ROTATION_MS = 3000
const WIPE_MS = 500

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return reduced
}

function preloadSrc(src) {
  if (!src) return
  const img = new Image()
  img.src = src
}

export default function HeroBackground({
  images,
  className = '',
  objectPositions,
  showPlaybackControl = false,
  wipeTransition = false,
  rotationMs = ROTATION_MS,
  wipeMs = WIPE_MS,
}) {
  const reducedMotion = useReducedMotion()
  const [baseIndex, setBaseIndex] = useState(0)
  const [overlayIndex, setOverlayIndex] = useState(null)
  const [paused, setPaused] = useState(false)
  const readyImages = useRef(new Set([images[0]]))
  const intervalRef = useRef(undefined)
  const wipeTimeoutRef = useRef(undefined)
  const transitioningRef = useRef(false)

  const motionOk = !reducedMotion && images.length > 1
  const useWipe = wipeTransition && motionOk

  const markReady = useCallback((src, element) => {
    void (async () => {
      try {
        await element.decode()
      } catch {
        /* decode optional */
      }
      if (element.naturalWidth > 0) readyImages.current.add(src)
    })()
  }, [])

  const advance = useCallback(() => {
    if (transitioningRef.current || images.length < 2) return
    const next = (baseIndex + 1) % images.length
    if (!readyImages.current.has(images[next])) {
      preloadSrc(images[next])
      return
    }

    transitioningRef.current = true
    preloadSrc(images[(next + 1) % images.length])

    if (useWipe) {
      setOverlayIndex(next)
      window.clearTimeout(wipeTimeoutRef.current)
      wipeTimeoutRef.current = window.setTimeout(() => {
        setBaseIndex(next)
        setOverlayIndex(null)
        transitioningRef.current = false
      }, wipeMs)
    } else {
      setBaseIndex(next)
      transitioningRef.current = false
    }
  }, [baseIndex, images, useWipe, wipeMs])

  useEffect(() => {
    preloadSrc(images[1])
  }, [images])

  useEffect(() => {
    if (!motionOk || paused) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = undefined
      return undefined
    }

    const start = () => {
      if (intervalRef.current) return
      intervalRef.current = window.setInterval(() => {
        if (!document.hidden) advance()
      }, rotationMs)
    }
    const stop = () => {
      window.clearInterval(intervalRef.current)
      intervalRef.current = undefined
    }
    const sync = () => {
      stop()
      if (!document.hidden) start()
    }

    start()
    document.addEventListener('visibilitychange', sync)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [advance, motionOk, paused, rotationMs])

  useEffect(
    () => () => {
      window.clearTimeout(wipeTimeoutRef.current)
      window.clearInterval(intervalRef.current)
    },
    [],
  )

  const positionFor = index => objectPositions?.[index] ?? 'center'

  return (
    <div
      className={`hero-background ${useWipe ? 'hero-background--wipe' : ''} ${className}`}
      aria-hidden="true"
    >
      {images.map((src, index) => {
        const isBase = index === baseIndex && overlayIndex === null
        const isBaseUnderWipe = index === baseIndex && overlayIndex !== null
        const isOverlay = index === overlayIndex
        const visible = isBase || isBaseUnderWipe || isOverlay || (!useWipe && index === baseIndex)

        let layerClass = 'hero-background__image'
        if (isOverlay) layerClass += ' hero-background__image--wipe-in'
        else if (visible) layerClass += ' is-active'

        return (
          <img
            key={src}
            src={src}
            alt=""
            aria-hidden="true"
            onLoad={event => markReady(src, event.currentTarget)}
            style={{
              objectPosition: positionFor(index),
              visibility: visible || readyImages.current.has(src) ? 'visible' : 'hidden',
            }}
            className={layerClass}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            loading={index === 0 ? 'eager' : 'lazy'}
          />
        )
      })}
      {showPlaybackControl && motionOk && (
        <button
          type="button"
          className="hero-background__playback"
          aria-pressed={paused}
          aria-label={paused ? 'Retomar rotação das imagens do hero' : 'Pausar rotação das imagens do hero'}
          onClick={() => setPaused(current => !current)}
        >
          {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
          <span>{paused ? 'Retomar' : 'Pausar'}</span>
        </button>
      )}
    </div>
  )
}