import { clearUnitsCache } from './unitsApi.js'

const adminApi = path => `${import.meta.env.BASE_URL}api/admin/${path}`

const jsonOpts = {
  credentials: 'include',
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
}

async function readJson(response) {
  const data = await response.json().catch(() => ({}))
  const fail = !response.ok || data.success === false
  if (fail) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map(item => item.msg || item).join(' ')
      : data.detail
    throw new Error(data.message || detail || 'Falha na operação.')
  }
  return data
}

export async function adminSession() {
  const response = await fetch(adminApi('session.php'), { credentials: 'include', headers: { Accept: 'application/json' } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || data.detail || 'Sessão indisponível.')
  }
  return data
}

export async function adminLogin(password) {
  const response = await fetch(adminApi('login.php'), {
    method: 'POST',
    ...jsonOpts,
    body: JSON.stringify({ password }),
  })
  return readJson(response)
}

export async function adminLogout() {
  const response = await fetch(adminApi('logout.php'), { method: 'POST', credentials: 'include' })
  return readJson(response)
}

export async function fetchAdminManagers() {
  const response = await fetch(adminApi('gerentes.php'), { credentials: 'include', headers: { Accept: 'application/json' } })
  return readJson(response)
}

export async function fetchAdminUnits() {
  const response = await fetch(adminApi('unidades.php'), { credentials: 'include', headers: { Accept: 'application/json' } })
  return readJson(response)
}

export async function saveManager(payload) {
  const response = await fetch(adminApi('gerentes.php'), {
    method: 'PUT',
    ...jsonOpts,
    body: JSON.stringify(payload),
  })
  const data = await readJson(response)
  clearUnitsCache()
  return data
}

export async function createManager(payload) {
  const response = await fetch(adminApi('gerentes.php'), {
    method: 'POST',
    ...jsonOpts,
    body: JSON.stringify(payload),
  })
  const data = await readJson(response)
  clearUnitsCache()
  return data
}

export async function saveUnit(payload) {
  const response = await fetch(adminApi('unidades.php'), {
    method: 'PUT',
    ...jsonOpts,
    body: JSON.stringify(payload),
  })
  const data = await readJson(response)
  clearUnitsCache()
  return data
}

export async function fetchAdminAnalyticsTable(table, { limit = 100 } = {}) {
  const qs = new URLSearchParams({ table, limit: String(limit) })
  const response = await fetch(adminApi(`analytics.php?${qs}`), {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return readJson(response)
}

export async function fetchAdminStatus() {
  const response = await fetch(adminApi('status.php'), {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return readJson(response)
}

export async function fetchAdminFormCoverage() {
  const response = await fetch(adminApi('form-coverage.php'), {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return readJson(response)
}

export async function fetchAdminPageViews({ since, until, all } = {}) {
  const params = new URLSearchParams()
  if (all) params.set('all', '1')
  else {
    if (since) params.set('since', since)
    if (until) params.set('until', until)
  }
  const qs = params.toString()
  const response = await fetch(adminApi(`page-views.php${qs ? `?${qs}` : ''}`), {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return readJson(response)
}

export async function fetchAdminCampaignAccess({ hasUtm = true, limit = 100, offset = 0 } = {}) {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
    hasUtm: hasUtm ? '1' : '0',
  })
  const response = await fetch(adminApi(`campaign-access.php?${params}`), {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return readJson(response)
}

export async function fetchAdminLeads({
  includeTest = false,
  status,
  kind,
  pagePath,
  hasAttribution,
  q,
  since,
  until,
  limit,
  offset,
} = {}) {
  const params = new URLSearchParams()
  if (includeTest) params.set('includeTest', '1')
  if (status) params.set('status', status)
  if (kind) params.set('kind', kind)
  if (pagePath) params.set('pagePath', pagePath)
  if (hasAttribution === true) params.set('hasAttribution', '1')
  if (hasAttribution === false) params.set('hasAttribution', '0')
  if (q) params.set('q', q)
  if (since) params.set('since', since)
  if (until) params.set('until', until)
  if (limit != null) params.set('limit', String(limit))
  if (offset != null) params.set('offset', String(offset))
  const qs = params.toString()
  const response = await fetch(adminApi(`leads.php${qs ? `?${qs}` : ''}`), {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return readJson(response)
}

export async function fetchAdminLead(id) {
  const response = await fetch(adminApi(`leads.php?id=${encodeURIComponent(id)}`), {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return readJson(response)
}

export async function updateLead(id, patch) {
  const response = await fetch(adminApi('leads.php'), {
    method: 'PATCH',
    ...jsonOpts,
    body: JSON.stringify({ id, ...patch }),
  })
  return readJson(response)
}

/** @deprecated use updateLead */
export async function updateLeadStatus(id, pipelineStatus) {
  return updateLead(id, { pipelineStatus })
}