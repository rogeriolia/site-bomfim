/** ids de seção do admin → tabela em bomfim_analytics */
export const ANALYTICS_TABLE_SECTIONS = [
  { id: 'analytics-bomfim_leads', table: 'bomfim_leads', label: 'bomfim_leads' },
  { id: 'analytics-bomfim_lead_status_history', table: 'bomfim_lead_status_history', label: 'bomfim_lead_status_history' },
  { id: 'analytics-bomfim_sessions', table: 'bomfim_sessions', label: 'bomfim_sessions' },
  { id: 'analytics-bomfim_events', table: 'bomfim_events', label: 'bomfim_events' },
  { id: 'analytics-bomfim_coverage_checks', table: 'bomfim_coverage_checks', label: 'bomfim_coverage_checks' },
  { id: 'analytics-bomfim_coverage_base', table: 'bomfim_coverage_base', label: 'bomfim_coverage_base' },
]

export function analyticsSectionTable(sectionId) {
  return ANALYTICS_TABLE_SECTIONS.find(s => s.id === sectionId)?.table ?? null
}