/** ids de seção do admin → tabelas de dados (leads e telemetria) */
export const ANALYTICS_TABLE_SECTIONS = [
  { id: 'page-visits', table: null, label: 'Visitas por página' },
  { id: 'campaign-access', table: null, label: 'Acessos com campanha' },
  { id: 'analytics-bomfim_leads', table: 'bomfim_leads', label: 'Leads (tags e UTMs)' },
  { id: 'analytics-bomfim_lead_status_history', table: 'bomfim_lead_status_history', label: 'Histórico do pipeline' },
  { id: 'analytics-bomfim_sessions', table: 'bomfim_sessions', label: 'Sessões' },
  { id: 'analytics-bomfim_events', table: 'bomfim_events', label: 'Eventos' },
  { id: 'analytics-bomfim_coverage_checks', table: 'bomfim_coverage_checks', label: 'Consultas de cobertura' },
  { id: 'analytics-bomfim_coverage_base', table: 'bomfim_coverage_base', label: 'Base de CEPs' },
]

export function analyticsSectionTable(sectionId) {
  return ANALYTICS_TABLE_SECTIONS.find(s => s.id === sectionId)?.table ?? null
}