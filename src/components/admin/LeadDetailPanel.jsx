import { PIPELINE_LABEL, KIND_LABEL, formatAdminDate } from '../../data/leadPipeline.js'

function DetailRow({ label, children }) {
  if (children == null || children === '') return null
  return (
    <div className="site-admin__detail-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export default function LeadDetailPanel({ lead, loading, onClose }) {
  if (!lead && !loading) return null

  return (
    <aside className="site-admin__lead-panel" aria-label="Detalhe do lead">
      <div className="site-admin__lead-panel-head">
        <h2 className="heading text-lg">Detalhe do lead</h2>
        <button type="button" className="site-admin__ghost" onClick={onClose}>
          Fechar
        </button>
      </div>

      {loading && <p className="site-admin__muted">Carregando…</p>}

      {lead && !loading && (
        <>
          <div className="site-admin__lead-panel-hero">
            <p className="site-admin__lead-panel-company">{lead.company}</p>
            <p className="site-admin__muted">{lead.name} · {lead.phone}</p>
            <p className="site-admin__lead-panel-badge">{PIPELINE_LABEL[lead.pipelineStatus] || lead.pipelineStatus}</p>
          </div>

          <dl className="site-admin__detail-list">
            <DetailRow label="Inclusão">{formatAdminDate(lead.dataInclusao)}</DetailRow>
            <DetailRow label="Tipo">{KIND_LABEL[lead.kind] || lead.kind}</DetailRow>
            <DetailRow label="E-mail">{lead.email}</DetailRow>
            <DetailRow label="Origem">{lead.origin}</DetailRow>
            <DetailRow label="Destino">{lead.destination}</DetailRow>
            <DetailRow label="Página">{lead.pagePath}</DetailRow>
            {lead.testMode && <DetailRow label="Modo">Teste</DetailRow>}
          </dl>

          {lead.details && Object.keys(lead.details).length > 0 && (
            <div className="site-admin__lead-panel-block">
              <h3 className="site-admin__lead-panel-sub">Informações do formulário</h3>
              <pre className="site-admin__lead-panel-json">{JSON.stringify(lead.details, null, 2)}</pre>
            </div>
          )}

          <div className="site-admin__lead-panel-block">
            <h3 className="site-admin__lead-panel-sub">Histórico de status</h3>
            <ol className="site-admin__timeline">
              {(lead.statusHistory || []).map(entry => (
                <li key={entry.id}>
                  <span className="site-admin__timeline-status">{PIPELINE_LABEL[entry.status] || entry.status}</span>
                  <time dateTime={entry.changedAt}>{formatAdminDate(entry.changedAt)}</time>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </aside>
  )
}