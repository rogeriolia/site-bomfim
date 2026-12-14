/** Seções principais do menu Dados (relatórios) */
export const ANALYTICS_PRIMARY_SECTIONS = [
  { id: 'page-visits', table: null, label: 'Visitas por página' },
  { id: 'campaign-access', table: null, label: 'Acessos com campanha' },
]

/** Tabelas SQL — submenu Avançado (recolhido) */
export const ANALYTICS_ADVANCED_SECTIONS = [
  { id: 'analytics-bomfim_lead_status_history', table: 'bomfim_lead_status_history', label: 'Histórico do pipeline' },
  { id: 'analytics-bomfim_sessions', table: 'bomfim_sessions', label: 'Sessões' },
  { id: 'analytics-bomfim_events', table: 'bomfim_events', label: 'Eventos' },
  { id: 'analytics-bomfim_coverage_checks', table: 'bomfim_coverage_checks', label: 'Consultas de cobertura' },
  { id: 'analytics-bomfim_coverage_base', table: 'bomfim_coverage_base', label: 'Base de CEPs' },
]

export const ANALYTICS_TABLE_SECTIONS = [
  ...ANALYTICS_PRIMARY_SECTIONS,
  ...ANALYTICS_ADVANCED_SECTIONS,
]

export function analyticsSectionTable(sectionId) {
  return ANALYTICS_TABLE_SECTIONS.find(s => s.id === sectionId)?.table ?? null
}

export function isAdvancedAnalyticsSection(sectionId) {
  return ANALYTICS_ADVANCED_SECTIONS.some(s => s.id === sectionId)
}