import { analyticsSessionId } from './leadAttribution.js'

function normalizedPath(pathname) {
  const p = pathname || '/'
  if (p.startsWith('/site-bomfim')) {
    return p.replace(/^\/site-bomfim/, '') || '/'
  }
  return p
}

function readStoredUtm() {
  try {
    const saved = JSON.parse(sessionStorage.getItem('bomfim:lead-attribution:v1') || 'null')
    return saved && typeof saved === 'object' ? saved : {}
  } catch {
    return {}
  }
}

let lastSent = ''

/** Grava page_view no MySQL (agregável no admin). Não depende de cookie de medição. */
export function recordPageView(pathname, search = '') {
  if (typeof window === 'undefined') return
  const path = normalizedPath(pathname)
  if (!path || path.startsWith('/admin')) return

  const routeKey = `${path}${search || ''}`
  if (routeKey === lastSent) return
  lastSent = routeKey

  let referrerHost = ''
  try {
    referrerHost = new URL(document.referrer).hostname
  } catch {
    referrerHost = ''
  }

  const body = JSON.stringify({
    sessionId: analyticsSessionId(),
    path,
    utm: readStoredUtm(),
    referrerHost,
  })
  const url = `${import.meta.env.BASE_URL}api/page-view.php`
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }))
      return
    }
  } catch { /* ignore */ }
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
    credentials: 'same-origin',
  }).catch(() => {})
}