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

/** Call once on app load to keep first-touch campaign params for SPA navigations. */
export function captureLeadAttributionFromLocation() {
  if (typeof window === 'undefined') return
  const fromUrl = paramsFromSearch(window.location.search)
  if (Object.keys(fromUrl).length === 0) return
  const stored = readStored()
  writeStored({ ...stored, ...fromUrl })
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
  return {
    pageUrl: window.location.href,
    referrer: typeof document !== 'undefined' ? (document.referrer || '').slice(0, 500) : '',
    utm: mergeUtm(stored, fromUrl, fromForm),
  }
}