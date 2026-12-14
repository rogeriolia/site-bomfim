/** Cabeçalhos legíveis das colunas nas tabelas de Dados. */
export const ANALYTICS_COLUMN_LABELS = {
  id: 'ID',
  created_at: 'Criado em',
  name: 'Nome',
  phone: 'Telefone',
  email: 'E-mail',
  company: 'Empresa',
  kind: 'Tipo',
  page_path: 'Formulário',
  page_url: 'URL com tags',
  referrer: 'Referrer',
  utm: 'UTMs (completo)',
  utm_resumo: 'Tags / campanha',
  utm_source: 'Origem (utm_source)',
  utm_campaign: 'Campanha (utm_campaign)',
  pipeline_status: 'Etapa',
  test_mode: 'Teste',
  session_id: 'Sessão',
  origin: 'Origem carga',
  destination: 'Destino',
  origin_cep: 'CEP origem',
  destination_cep: 'CEP destino',
  details: 'Detalhes',
  changed_at: 'Alterado em',
  status: 'Status',
  lead_id: 'Lead',
  event_type: 'Evento',
  path: 'Caminho',
  label: 'Rótulo',
  last_seen: 'Última vez',
}

export const ANALYTICS_ATTRIBUTION_COLUMNS = new Set([
  'page_url',
  'referrer',
  'utm',
  'utm_resumo',
  'page_path',
  'utm_source',
  'utm_campaign',
])

export function analyticsColumnLabel(column) {
  return ANALYTICS_COLUMN_LABELS[column] || column
}