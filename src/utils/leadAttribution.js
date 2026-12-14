const STORAGE_KEY = 'bomfim:lead-attribution:v1'

const TRACKED_QUERY_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'li_fat_id',
  'fbclid',
  'msclkid',
  'ttclid',
  'gbraid',
  'wbraid',
  'dclid',
])

function readStored() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null')
    return saved && typeof saved === 'object' ? saved : {}
  } catch {
    return {}
  }
}

function writeStored(utm) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(utm))
  } catch { /* sessionStorage may be unavailable */ }
}

function paramsFromSearch(search) {
  const utm = {}
  for (const [key, value] of new URLSearchParams(search)) {
    if (TRACKED_QUERY_KEYS.has(key) || key.startsWith('utm_')) {
      const trimmed = String(value).trim()
      if (trimmed) utm[key] = trimmed
    }
  }
  return utm
}

export function analyticsSessionId() {
  try {
    let id = sessionStorage.getItem('bomfim:analytics-session')
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem('bomfim:analytics-session', id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

function normalizedPath(pathname) {
  const p = pathname || '/'
  if (p.startsWith('/site-bomfim')) {
    return p.replace(/^\/site-bomfim/, '') || '/'
  }
  return p
}

let lastCampaignTouchKey = ''

function sendCampaignTouchIfTagged(utm) {
  if (typeof window === 'undefined' || !utm || Object.keys(utm).length === 0) return
  const path = normalizedPath(window.location.pathname)
  const key = `${path}|${JSON.stringify(utm)}`
  if (key === lastCampaignTouchKey) return
  lastCampaignTouchKey = key
  const body = JSON.stringify({
    sessionId: analyticsSessionId(),
    path,
    referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
    utm,
  })
  const url = `${import.meta.env.BASE_URL}api/campaign-touch.php`
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }))
      return
    }
  } catch { /* ignore */ }
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'same-origin' }).catch(() => {})
}

/** Call once on app load to keep first-touch campaign params for SPA navigations. */
export function captureLeadAttributionFromLocation() {
  if (typeof window === 'undefined') return
  const fromUrl = paramsFromSearch(window.location.search)
  const stored = readStored()
  const merged = { ...stored, ...fromUrl }
  if (Object.keys(fromUrl).length > 0) {
    writeStored(merged)
  }
  sendCampaignTouchIfTagged(Object.keys(merged).length ? merged : fromUrl)
}

function mergeUtm(...sources) {
  const out = {}
  for (const source of sources) {
    if (!source || typeof source !== 'object') continue
    for (const [key, value] of Object.entries(source)) {
      if (value == null || String(value).trim() === '') continue
      if (TRACKED_QUERY_KEYS.has(key) || key.startsWith('utm_')) {
        out[key] = String(value).trim()
      }
    }
  }
  return out
}

/** @param {Record<string, string>|undefined} extraFromForm hidden / GTM fields from FormData */
export function buildLeadAttribution(extraFromForm) {
  const fromUrl = paramsFromSearch(window.location.search)
  const stored = readStored()
  const fromForm = {}
  if (extraFromForm && typeof extraFromForm === 'object') {
    for (const [key, value] of Object.entries(extraFromForm)) {
      if (TRACKED_QUERY_KEYS.has(key) || key.startsWith('utm_')) {
        fromForm[key] = String(value).trim()
      }
    }
  }
  const utm = mergeUtm(stored, fromUrl, fromForm)
  sendCampaignTouchIfTagged(utm)
  return {
    pageUrl: window.location.href,
    referrer: typeof document !== 'undefined' ? (document.referrer || '').slice(0, 500) : '',
    utm,
  }
}