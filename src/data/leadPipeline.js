export const PIPELINE_COLUMNS = [
  { id: 'novo', label: 'Novo' },
  { id: 'tentativa_contato', label: 'Tentativa de contato' },
  { id: 'enviado_comercial', label: 'Enviado para comercial' },
  { id: 'nao_qualificado', label: 'Não qualificado' },
]

export const PIPELINE_LABEL = Object.fromEntries(
  PIPELINE_COLUMNS.map(col => [col.id, col.label]),
)

export const KIND_LABEL = {
  cotacao: 'Cotação',
  'embarques-frequentes': 'Embarques frequentes',
  comercial: 'Falar com comercial',
}

const LEGACY_PIPELINE_MAP = {
  contato_feito: 'tentativa_contato',
  reuniao_marcada: 'enviado_comercial',
  cliente: 'enviado_comercial',
}

const PIPELINE_IDS = new Set(PIPELINE_COLUMNS.map(c => c.id))

/** Um lead por id; status sempre na forma usada pelo Kanban (camelCase). */
export function normalizeAdminLead(lead) {
  if (!lead || lead.id == null) return lead
  const id = Number(lead.id)
  if (Number.isNaN(id)) return lead
  let raw = lead.pipelineStatus ?? lead.pipeline_status ?? 'novo'
  if (LEGACY_PIPELINE_MAP[raw]) raw = LEGACY_PIPELINE_MAP[raw]
  const pipelineStatus = PIPELINE_IDS.has(raw) ? raw : 'novo'
  return {
    ...lead,
    id,
    pipelineStatus,
    hasDemand: lead.hasDemand ?? lead.has_demand ?? null,
    indicatedUnitCode: lead.indicatedUnitCode ?? lead.indicated_unit_code ?? null,
    contractPotentialBrl: lead.contractPotentialBrl ?? lead.contract_potential_brl ?? null,
    utmSummary: lead.utmSummary ?? lead.utm_summary ?? null,
    utmSource: lead.utmSource ?? lead.utm_source ?? null,
    utmCampaign: lead.utmCampaign ?? lead.utm_campaign ?? null,
    hasAttribution: lead.hasAttribution ?? lead.has_attribution ?? false,
  }
}

export function coerceAdminLeadsList(leads) {
  const byId = new Map()
  for (const item of leads ?? []) {
    const n = normalizeAdminLead(item)
    if (n?.id != null && !Number.isNaN(n.id)) {
      byId.set(n.id, n)
    }
  }
  return Array.from(byId.values())
}

export function formatAdminDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatContractPotentialBrl(value) {
  if (value == null || value === '') return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return '—'
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
}

export const CONTRACT_POTENTIAL_MAX_BRL = 200_000