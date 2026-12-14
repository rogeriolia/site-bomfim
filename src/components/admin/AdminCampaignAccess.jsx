import { useCallback, useEffect, useState } from 'react'
import { formatAdminDate } from '../../data/leadPipeline.js'
import { fetchAdminCampaignAccess } from '../../utils/adminApi.js'

export default function AdminCampaignAccess() {
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [onlyTagged, setOnlyTagged] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminCampaignAccess({ hasUtm: onlyTagged, limit: 100 })
      setRows(data.sessions || [])
      setTotal(data.totalRows ?? 0)
    } catch (err) {
      setError(err.message || 'Falha ao carregar')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [onlyTagged])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="site-admin__campaign-access">
      <p className="site-admin__analytics-intro">
        Sessões gravadas no banco quando o visitante chega com parâmetros de campanha na URL
        (beacon <code>campaign-touch</code>). Não substitui o Google Tag Manager — espelha o que fica no MySQL.
      </p>
      <div className="site-admin__inbox-filters site-admin__campaign-filters">
        <label className="site-admin__inbox-filter">
          <span className="site-admin__qual-label">Filtro</span>
          <select
            className="site-admin__qual-select"
            value={onlyTagged ? '1' : '0'}
            onChange={e => setOnlyTagged(e.target.value === '1')}
          >
            <option value="1">Só com tag / UTM</option>
            <option value="0">Todas as sessões</option>
          </select>
        </label>
        <button type="button" className="site-admin__ghost" onClick={load} disabled={loading}>
          Atualizar
        </button>
      </div>
      {error && <p className="site-admin__error" role="alert">{error}</p>}
      {loading ? (
        <p className="site-admin__muted">Carregando acessos…</p>
      ) : (
        <>
          <p className="site-admin__muted">
            {rows.length} de {total} sessões (limite 100)
          </p>
          <section className="site-admin__table-wrap site-admin__table-wrap--compact" aria-label="Acessos com campanha">
            <table className="site-admin__table site-admin__table--analytics">
              <thead>
                <tr>
                  <th scope="col">Última vez</th>
                  <th scope="col">Primeira página</th>
                  <th scope="col">Última página</th>
                  <th scope="col">Referrer</th>
                  <th scope="col">Tags / campanha</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => (
                  <tr key={row.sessionId}>
                    <td>{formatAdminDate(row.lastSeen)}</td>
                    <td><code className="site-admin__code-inline">{row.firstPath || '—'}</code></td>
                    <td><code className="site-admin__code-inline">{row.lastPath || '—'}</code></td>
                    <td>{row.referrerHost || '—'}</td>
                    <td className="site-admin__td--attribution">{row.utmSummary || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && (
              <p className="site-admin__muted site-admin__empty">
                Nenhuma sessão com UTM ainda. Abra um formulário com ?utm_source=teste na URL.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  )
}