/** Rótulos legíveis para page_path gravado em bomfim_leads (espelha rotas de conversão). */
export const PAGE_PATH_LABELS = {
  '/lp/cotacao': 'LP · Cotação',
  '/lp/cotacao-completa': 'LP · Cotação completa',
  '/lp/embarques-frequentes': 'LP · Embarques frequentes',
  '/lp/falar-comercial': 'LP · Falar com comercial',
  '/cotacao': 'Site · Solicitar cotação',
  '/comercial': 'Site · Falar com comercial',
  '/contato': 'Site · Contato geral',
  '/coleta': 'Site · Solicitar coleta',
}

export const INBOX_SOURCE_OPTIONS = [
  { value: '', label: 'Todas as origens' },
  ...Object.entries(PAGE_PATH_LABELS).map(([value, label]) => ({ value, label })),
]

export const DETAIL_FIELD_LABELS = {
  segment: 'Perfil da carga',
  frequency: 'Frequência',
  volume: 'Volume médio',
  message: 'Mensagem / detalhes',
}

const UTM_LABELS = {
  utm_source: 'Origem',
  utm_medium: 'Meio',
  utm_campaign: 'Campanha',
  utm_term: 'Termo',
  utm_content: 'Conteúdo',
  gclid: 'Google (gclid)',
  li_fat_id: 'LinkedIn',
  fbclid: 'Meta (fbclid)',
  msclkid: 'Microsoft (msclkid)',
  ttclid: 'TikTok (ttclid)',
  gbraid: 'Google (gbraid)',
  wbraid: 'Google (wbraid)',
  dclid: 'Google Display (dclid)',
}

export function leadSourceLabel(pagePath) {
  if (!pagePath) return '—'
  return PAGE_PATH_LABELS[pagePath] || pagePath
}

export function leadDetailEntries(details) {
  if (!details || typeof details !== 'object') return []
  return Object.entries(details)
    .filter(([, value]) => value != null && String(value).trim() !== '')
    .map(([key, value]) => ({
      key,
      label: DETAIL_FIELD_LABELS[key] || key,
      value: String(value),
    }))
}

/** Uma linha legível para grids (admin → Dados → Leads). */
export function formatUtmSummary(utm) {
  const entries = leadUtmEntries(utm)
  if (!entries.length) return null
  return entries.map(row => `${row.label}: ${row.value}`).join(' · ')
}

export function leadUtmEntries(utm) {
  if (!utm || typeof utm !== 'object') return []
  const order = Object.keys(UTM_LABELS)
  const entries = []
  for (const key of order) {
    const value = utm[key]
    if (value != null && String(value).trim() !== '') {
      entries.push({ key, label: UTM_LABELS[key], value: String(value) })
    }
  }
  for (const [key, value] of Object.entries(utm)) {
    if (order.includes(key)) continue
    if (value != null && String(value).trim() !== '') {
      entries.push({ key, label: key, value: String(value) })
    }
  }
  return entries
}

export function formatLeadAge(iso) {
  if (!iso) return ''
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return ''
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfThen = new Date(then.getFullYear(), then.getMonth(), then.getDate())
  const diffDays = Math.round((startOfToday - startOfThen) / 86_400_000)
  if (diffDays <= 0) return 'hoje'
  if (diffDays === 1) return 'há 1 dia'
  if (diffDays < 7) return `há ${diffDays} dias`
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7)
    return weeks === 1 ? 'há 1 semana' : `há ${weeks} semanas`
  }
  const months = Math.floor(diffDays / 30)
  return months === 1 ? 'há 1 mês' : `há ${months} meses`
}