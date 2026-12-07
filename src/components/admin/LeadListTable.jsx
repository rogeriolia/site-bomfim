import { PIPELINE_LABEL, KIND_LABEL, formatAdminDate } from '../../data/leadPipeline.js'

export default function LeadListTable({ leads }) {
  return (
    <section className="site-admin__table-wrap" aria-label="Lista de leads">
      <table className="site-admin__table">
        <thead>
          <tr>
            <th>Empresa</th>
            <th>Contato</th>
            <th>Status</th>
            <th>Tipo</th>
            <th>Inclusão</th>
          </tr>
        </thead>
        <tbody>
          {leads.map(row => (
            <tr key={row.id}>
              <td>{row.company}</td>
              <td>
                {row.name}
                <br />
                <span className="site-admin__muted">{row.phone}</span>
              </td>
              <td>{PIPELINE_LABEL[row.pipelineStatus] || row.pipelineStatus}</td>
              <td>{KIND_LABEL[row.kind] || row.kind}{row.testMode ? ' (teste)' : ''}</td>
              <td>{formatAdminDate(row.dataInclusao)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {leads.length === 0 && <p className="site-admin__muted site-admin__empty">Nenhum lead encontrado.</p>}
    </section>
  )
}