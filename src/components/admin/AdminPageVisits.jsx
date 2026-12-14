import { useCallback, useEffect, useState } from 'react'
import { getPageMetadata } from '../../data/pageMetadata.js'
import { fetchAdminPageViews } from '../../utils/adminApi.js'

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function daysAgoIso(days) {
  const d = new Date()
  d.setDate(d.getDate() - (days - 1))
  return d.toISOString().slice(0, 10)
}

function pageLabel(path) {
  if (!path || path === '—') return '—'
  try {
    const meta = getPageMetadata(path.split('?')[0])
    return meta?.heading || meta?.title || path
  } catch {
    return path
  }
}

function formatPeriodLabel(data) {
  if (!data) return ''
  if (data.period === 'all' || (!data.since && !data.until)) return 'Todo o período'
  return `${data.since} a ${data.until}`
}

export default function AdminPageVisits({ onSummary }) {
  const [preset, setPreset] = useState('7d')
  const [since, setSince] = useState(() => daysAgoIso(7))
  const [until, setUntil] = useState(todayIso)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const opts =
        preset === 'all'
          ? { all: true }
          : { since, until }
      const res = await fetchAdminPageViews(opts)
      setData(res)
      onSummary?.({
        totalViews: res.totalViews,
        periodLabel: formatPeriodLabel(res),
      })
    } catch (err) {
      setError(err.message || 'Falha ao carregar')
      setData(null)
      onSummary?.(null)
    } finally {
      setLoading(false)
    }
  }, [preset, since, until, onSummary])

  useEffect(() => {
    load()
  }, [load])

  function applyPreset(id) {
    setPreset(id)
    if (id === 'all') return
    const days = id === '30d' ? 30 : 7
    setSince(daysAgoIso(days))
    setUntil(todayIso())
  }

  const totalViews = data?.totalViews ?? 0

  return (
    <div className="site-admin__page-visits">
      <p className="site-admin__analytics-intro">
        Contagem de visitas por URL do site público — uma linha por página, ordenada da mais visitada para a menos.
      </p>

      <div className="site-admin__page-visits-presets" role="group" aria-label="Período">
        {[
          { id: '7d', label: 'Últimos 7 dias' },
          { id: '30d', label: '30 dias' },
          { id: 'all', label: 'Todo o período' },
        ].map(p => (
          <button
            key={p.id}
            type="button"
            className={preset === p.id ? 'site-admin__preset is-active' : 'site-admin__preset'}
            onClick={() => applyPreset(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {preset !== 'all' && (
        <div className="site-admin__inbox-filters site-admin__campaign-filters">
          <label className="site-admin__inbox-filter">
            <span className="site-admin__qual-label">Desde</span>
            <input
              type="date"
              className="site-admin__qual-select"
              value={since}
              onChange={e => {
                setPreset('custom')
                setSince(e.target.value)
              }}
            />
          </label>
          <label className="site-admin__inbox-filter">
            <span className="site-admin__qual-label">Até</span>
            <input
              type="date"
              className="site-admin__qual-select"
              value={until}
              onChange={e => {
                setPreset('custom')
                setUntil(e.target.value)
              }}
            />
          </label>
        </div>
      )}

      <div className="site-admin__page-visits-actions">
        <button type="button" className="site-admin__ghost" onClick={load} disabled={loading}>
          Atualizar
        </button>
        {data && (
          <span className="site-admin__muted">{formatPeriodLabel(data)}</span>
        )}
      </div>

      {error && <p className="site-admin__error" role="alert">{error}</p>}

      {loading && !data && <p className="site-admin__muted">Carregando visitas…</p>}

      {data && (
        <>
          <div className="site-admin__stat-cards">
            <div className="site-admin__stat-card">
              <p className="site-admin__stat-label">Total de visitas</p>
              <p className="site-admin__stat-value">{data.totalViews}</p>
            </div>
            <div className="site-admin__stat-card">
              <p className="site-admin__stat-label">Páginas com tráfego</p>
              <p className="site-admin__stat-value">{data.pageCount ?? data.pages?.length ?? 0}</p>
            </div>
            <div className="site-admin__stat-card">
              <p className="site-admin__stat-label">Sessões únicas</p>
              <p className="site-admin__stat-value">{data.totalUniqueSessions}</p>
            </div>
          </div>

          <section className="site-admin__table-wrap site-admin__table-wrap--compact" aria-label="Visitas por página">
            <table className="site-admin__table site-admin__table--page-visits">
              <thead>
                <tr>
                  <th scope="col" className="site-admin__th--rank">#</th>
                  <th scope="col">Página</th>
                  <th scope="col" className="site-admin__th--num">Visitas</th>
                  <th scope="col">% do total</th>
                  <th scope="col" className="site-admin__th--num">Sessões</th>
                </tr>
              </thead>
              <tbody>
                {(data.pages || []).map((row, index) => {
                  const pct = totalViews > 0 ? (row.views / totalViews) * 100 : 0
                  const title = pageLabel(row.pagePath)
                  return (
                    <tr key={row.pagePath}>
                      <td className="site-admin__td--rank">{index + 1}</td>
                      <td>
                        <strong className="site-admin__page-title">{title}</strong>
                        <code className="site-admin__code-inline site-admin__path-muted">{row.pagePath}</code>
                      </td>
                      <td className="site-admin__td--num site-admin__visit-count">{row.views}</td>
                      <td>
                        <div className="site-admin__visit-bar-wrap">
                          <span className="site-admin__visit-pct">{pct.toFixed(1)}%</span>
                          <span className="site-admin__visit-bar" aria-hidden="true">
                            <span className="site-admin__visit-bar-fill" style={{ width: `${Math.min(100, pct)}%` }} />
                          </span>
                        </div>
                      </td>
                      <td className="site-admin__td--num">{row.uniqueSessions}</td>
                    </tr>
                  )
                })}
              </tbody>
              {(data.pages?.length ?? 0) > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={2}><strong>Total</strong></td>
                    <td className="site-admin__td--num site-admin__visit-count">{data.totalViews}</td>
                    <td>100%</td>
                    <td className="site-admin__td--num">{data.totalUniqueSessions}</td>
                  </tr>
                </tfoot>
              )}
            </table>
            {!data.pages?.length && (
              <p className="site-admin__muted site-admin__empty">
                Nenhuma visita no período. Abra páginas no site público (bomfim-v2) e clique em Atualizar.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  )
}