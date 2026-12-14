import { useEffect, useState } from 'react'
import { LEAD_FORM_COVERAGE, publicTestUrl } from '../../data/leadFormCoverage.js'
import { fetchAdminFormCoverage } from '../../utils/adminApi.js'

function StatusBadge({ ok, labelOk, labelNo }) {
  return (
    <span className={`site-admin__tag${ok ? ' site-admin__tag--ok' : ' site-admin__tag--warn'}`}>
      {ok ? labelOk : labelNo}
    </span>
  )
}

export default function AdminFormCoverage() {
  const [server, setServer] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAdminFormCoverage()
      .then(setServer)
      .catch(err => setError(err.message || 'Falha ao carregar'))
  }, [])

  const drift = server?.pathDrift || []

  return (
    <div className="site-admin__coverage-wrap">
      <p className="site-admin__analytics-intro">
        Auditoria de quais páginas enviam lead para o banco com URL e parâmetros de campanha (UTM).
        Use o link de teste em cada linha e confira em <strong>Inbox</strong> ou <strong>Acessos com campanha</strong>.
      </p>
      {error && <p className="site-admin__error" role="alert">{error}</p>}
      {drift.length > 0 && (
        <p className="site-admin__analytics-hint" role="alert">
          Divergência entre manifesto e <code>ALLOWED_PATHS</code> na API: {drift.join(', ')}
        </p>
      )}
      <section className="site-admin__table-wrap site-admin__table-wrap--compact" aria-label="Formulários e tags">
        <table className="site-admin__table site-admin__table--analytics">
          <thead>
            <tr>
              <th scope="col">Página</th>
              <th scope="col">Formulário</th>
              <th scope="col">Envia lead</th>
              <th scope="col">Atribuição</th>
              <th scope="col">Teste com UTM</th>
            </tr>
          </thead>
          <tbody>
            {LEAD_FORM_COVERAGE.map(row => (
              <tr key={`${row.path}-${row.label}`}>
                <td><code className="site-admin__code-inline">{row.path}</code></td>
                <td>
                  {row.label}
                  {row.note && (
                    <p className="site-admin__muted site-admin__coverage-note">{row.note}</p>
                  )}
                </td>
                <td>
                  <StatusBadge ok={row.submitsLead} labelOk="Sim" labelNo="Não" />
                </td>
                <td>
                  <StatusBadge ok={row.hasAttribution} labelOk="Sim" labelNo="Não" />
                </td>
                <td>
                  {row.submitsLead ? (
                    <a href={publicTestUrl(row.path)} target="_blank" rel="noreferrer" className="site-admin__link">
                      Abrir com tags
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {server?.allowedPaths?.length > 0 && (
        <p className="site-admin__muted site-admin__coverage-foot">
          Paths aceitos na API: {server.allowedPaths.join(', ')}
        </p>
      )}
    </div>
  )
}