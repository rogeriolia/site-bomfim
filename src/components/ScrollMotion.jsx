import { useLayoutEffect } from 'react'

const ROOT_MARGIN_BOTTOM = 40
const SECTION_SELECTOR = '#main-content main > section:not(:first-child), #main-content .section-banner, #main-content .institutional-reading__sections > section, #main-content .service-detail__body-content > section, #main-content .article-prose > section'
const REVEAL_SELECTOR = '#main-content [data-scroll-reveal]'

function revealImmediately(el) {
  el.classList.remove('scroll-reveal-pending')
  el.classList.add('scroll-reveal-entered')
}

function isAboveFold(el) {
  return el.getBoundingClientRect().top < window.innerHeight + ROOT_MARGIN_BOTTOM
}

function revealForHashAndFocus(revealTargets) {
  const { hash } = window.location
  if (hash) {
    const target = document.querySelector(hash)
    if (target) {
      revealTargets.forEach(el => {
        if (target === el || target.contains(el) || el.contains(target)) revealImmediately(el)
      })
    }
  }
  const focused = document.activeElement
  if (focused && focused !== document.body) {
    revealTargets.forEach(el => {
      if (el === focused || el.contains(focused)) revealImmediately(el)
    })
  }
}

export default function ScrollMotion({ pathname }) {
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return

    const isHome = document.querySelector('#main-content.page-surface--home')
    const revealTargets = Array.from(document.querySelectorAll(REVEAL_SELECTOR))
    const sections = Array.from(document.querySelectorAll(SECTION_SELECTOR))

    const onIntersect = (entry, observer) => {
      if (!entry.isIntersecting) return
      const el = entry.target
      if (el.hasAttribute('data-scroll-reveal')) {
        revealImmediately(el)
      } else {
        el.classList.remove('scroll-pending')
        el.classList.add('scroll-entered')
      }
      observer.unobserve(el)
    }

    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) onIntersect(entry, observer)
      },
      { threshold: 0, rootMargin: `0px 0px ${ROOT_MARGIN_BOTTOM}px 0px` },
    )

    revealTargets.forEach(el => {
      if (isAboveFold(el)) return
      el.classList.add('scroll-reveal-pending')
      observer.observe(el)
    })

    sections.forEach(section => {
      if (isHome && section.closest('main.home-discovery') && section.querySelector('[data-scroll-reveal]')) return
      if (isAboveFold(section)) return
      section.classList.add('scroll-pending')
      observer.observe(section)
    })

    revealForHashAndFocus(revealTargets)

    return () => {
      observer.disconnect()
      revealTargets.forEach(el => el.classList.remove('scroll-reveal-pending', 'scroll-reveal-entered'))
      sections.forEach(section => section.classList.remove('scroll-pending', 'scroll-entered'))
    }
  }, [pathname])

  return null
}