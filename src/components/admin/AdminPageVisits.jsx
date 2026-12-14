import { useCallback, useEffect, useState } from 'react'
import { fetchAdminPageViews } from '../../utils/adminApi.js'

function defaultSince() {
  const d = new Date()
  d.setDate(d.getDate() - 6)
  return d.toISOString().slice(0, 10)
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export default function AdminPageVisits() {
  const [since, setSince] = useState(defaultSince)
  const [until, setUntil] = useState(todayIso)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchAdminPageViews({ since, until })
      setData(res)
    } catch (err) {
      setError(err.message || 'Falha ao carregar')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [since, until])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="site-admin__page-visits">
      <p className="site-admin__analytics-intro">
        Visualizações registradas no banco a cada navegação no site (evento <code>page_view</code>).
        Isso é <strong>visita por página</strong>, não envio de formulário — use <strong>Leads (tags e UTMs)</strong> só para conversões.
      </p>

      <div className="site-admin__inbox-filters site-admin__campaign-filters">
        <label className="site-admin__inbox-filter">
          <span className="site-admin__qual-label">Desde</span>
          <input
            type="date"
            className="site-admin__qual-select"
            value={since}
            onChange={e => setSince(e.target.value)}
          />
        </label>
        <label className="site-admin__inbox-filter">
          <span className="site-admin__qual-label">Até</span>
          <input
            type="date"
            className="site-admin__qual-select"
            value={until}
            onChange={e => setUntil(e.target.value)}
          />
        </label>
        <button type="button" className="site-admin__ghost" onClick={load} disabled={loading}>
          Atualizar
        </button>
      </div>

      {error && <p className="site-admin__error" role="alert">{error}</p>}

      {loading && !data && <p className="site-admin__muted">Carregando visitas…</p>}

      {data && (
        <>
          <p className="site-admin__muted">
            Período {data.since} a {data.until}:{' '}
            <strong>{data.totalViews}</strong> visualizações,{' '}
            <strong>{data.totalUniqueSessions}</strong> sessões distintas (com ID no navegador).
          </p>
          <section className="site-admin__table-wrap site-admin__table-wrap--compact" aria-label="Visitas por página">
            <table className="site-admin__table site-admin__table--analytics">
              <thead>
                <tr>
                  <th scope="col">Página</th>
                  <th scope="col">Visualizações</th>
                  <th scope="col">Sessões únicas</th>
                </tr>
              </thead>
              <tbody>
                {(data.pages || []).map(row => (
                  <tr key={row.pagePath}>
                    <td><code className="site-admin__code-inline">{row.pagePath}</code></td>
                    <td>{row.views}</td>
                    <td>{row.uniqueSessions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.pages?.length && (
              <p className="site-admin__muted site-admin__empty">
                Nenhuma visita no período. Navegue no site público (bomfim-v2) e atualize — os dados passam a valer a partir deste deploy.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  )
}