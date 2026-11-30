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