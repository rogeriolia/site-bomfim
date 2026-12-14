import { useCallback, useEffect, useState } from 'react'
import {
  PIPELINE_COLUMNS,
  PIPELINE_LABEL,
  KIND_LABEL,
  formatAdminDate,
  formatContractPotentialBrl,
  coerceAdminLeadsList,
} from '../../data/leadPipeline.js'
import { INBOX_SOURCE_OPTIONS, leadSourceLabel } from '../../data/leadSources.js'
import { fetchAdminLeads } from '../../utils/adminApi.js'
import { useAdminLeadDetail } from '../../hooks/useAdminLeadDetail.js'
import LeadDetailPanel from './LeadDetailPanel.jsx'

const PAGE_SIZE = 50

const KIND_OPTIONS = [
  { value: '', label: 'Todos os tipos' },
  { value: 'cotacao', label: KIND_LABEL.cotacao },
  { value: 'embarques-frequentes', label: KIND_LABEL['embarques-frequentes'] },
  { value: 'comercial', label: KIND_LABEL.comercial },
]

const emptyFilters = {
  q: '',
  status: '',
  kind: '',
  pagePath: '',
  since: '',
  until: '',
  includeTest: false,
  hasAttribution: '',
}

export default function LeadInbox({ units = [], onError, onStatus }) {
  const [draftQ, setDraftQ] = useState('')
  const [filters, setFilters] = useState(emptyFilters)
  const [leads, setLeads] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (activeFilters, offset = 0, append = false) => {
    setLoading(true)
    try {
      const data = await fetchAdminLeads({
        ...activeFilters,
        q: activeFilters.q || undefined,
        status: activeFilters.status || undefined,
        kind: activeFilters.kind || undefined,
        pagePath: activeFilters.pagePath || undefined,
        since: activeFilters.since || undefined,
        until: activeFilters.until || undefined,
        includeTest: activeFilters.includeTest,
        hasAttribution:
          activeFilters.hasAttribution === '1'
            ? true
            : activeFilters.hasAttribution === '0'
              ? false
              : undefined,
        limit: PAGE_SIZE,
        offset,
      })
      const batch = coerceAdminLeadsList(data.leads)
      setLeads(prev => (append ? coerceAdminLeadsList([...prev, ...batch]) : batch))
      setTotal(data.total ?? batch.length)
    } catch (err) {
      onError(err.message)
      if (!append) setLeads([])
    } finally {
      setLoading(false)
    }
  }, [onError])

  useEffect(() => {
    load(filters, 0, false)
  }, [filters, load])

  const detail = useAdminLeadDetail({
    onRefresh: () => load(filters, 0, false),
    onError,
    onStatus,
  })

  function applySearch(event) {
    event.preventDefault()
    setFilters(f => ({ ...f, q: draftQ.trim() }))
  }

  function updateFilter(key, value) {
    setFilters(f => ({ ...f, [key]: value }))
  }

  const canLoadMore = leads.length < total

  return (
    <div className={`site-admin__inbox-layout${detail.panelOpen ? ' has-panel' : ''}`}>
      <div className="site-admin__inbox-main">
        <form className="site-admin__inbox-filters" onSubmit={applySearch}>
          <label className="site-admin__inbox-filter site-admin__inbox-filter--grow">
            <span className="site-admin__qual-label">Buscar</span>
            <input
              type="search"
              className="site-admin__qual-select"
              placeholder="Empresa, nome, telefone ou e-mail"
              value={draftQ}
              onChange={e => setDraftQ(e.target.value)}
            />
          </label>
          <button type="submit" className="site-admin__ghost site-admin__inbox-search-btn">
            Buscar
          </button>
          <label className="site-admin__inbox-filter">
            <span className="site-admin__qual-label">Status</span>
            <select
              className="site-admin__qual-select"
              value={filters.status}
              onChange={e => updateFilter('status', e.target.value)}
            >
              <option value="">Todos</option>
              {PIPELINE_COLUMNS.map(col => (
                <option key={col.id} value={col.id}>{col.label}</option>
              ))}
            </select>
          </label>
          <label className="site-admin__inbox-filter">
            <span className="site-admin__qual-label">Tipo</span>
            <select
              className="site-admin__qual-select"
              value={filters.kind}
              onChange={e => updateFilter('kind', e.target.value)}
            >
              {KIND_OPTIONS.map(opt => (
                <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>
          <label className="site-admin__inbox-filter">
            <span className="site-admin__qual-label">Formulário</span>
            <select
              className="site-admin__qual-select"
              value={filters.pagePath}
              onChange={e => updateFilter('pagePath', e.target.value)}
            >
              {INBOX_SOURCE_OPTIONS.map(opt => (
                <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>
          <label className="site-admin__inbox-filter">
            <span className="site-admin__qual-label">Tags</span>
            <select
              className="site-admin__qual-select"
              value={filters.hasAttribution}
              onChange={e => updateFilter('hasAttribution', e.target.value)}
            >
              <option value="">Todas</option>
              <option value="1">Com tag / UTM</option>
              <option value="0">Sem tag</option>
            </select>
          </label>
          <label className="site-admin__inbox-filter">
            <span className="site-admin__qual-label">Desde</span>
            <input
              type="date"
              className="site-admin__qual-select"
              value={filters.since}
              onChange={e => updateFilter('since', e.target.value)}
            />
          </label>
          <label className="site-admin__inbox-filter">
            <span className="site-admin__qual-label">Até</span>
            <input
              type="date"
              className="site-admin__qual-select"
              value={filters.until}
              onChange={e => updateFilter('until', e.target.value)}
            />
          </label>
          <label className="site-admin__check site-admin__inbox-check">
            <input
              type="checkbox"
              checked={filters.includeTest}
              onChange={e => updateFilter('includeTest', e.target.checked)}
            />
            Incluir testes
          </label>
        </form>

        <p className="site-admin__inbox-meta site-admin__muted">
          {loading && leads.length === 0
            ? 'Carregando…'
            : `${total} lead${total === 1 ? '' : 's'} · exibindo ${leads.length}`}
        </p>

        <section className="site-admin__table-wrap" aria-label="Inbox de leads">
          <table className="site-admin__table site-admin__table--inbox">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Contato</th>
                <th>Origem</th>
                <th>Campanha / tags</th>
                <th>Status</th>
                <th>Potencial</th>
                <th>Inclusão</th>
              </tr>
            </thead>
            <tbody>
              {leads.map(row => (
                <tr
                  key={row.id}
                  className={detail.selectedId === row.id ? 'is-selected' : ''}
                >
                  <td>
                    <button
                      type="button"
                      className="site-admin__inbox-row-btn"
                      onClick={() => detail.openDetail(row)}
                    >
                      {row.company}
                      {row.testMode ? <span className="site-admin__tag">teste</span> : null}
                    </button>
                  </td>
                  <td>
                    {row.name}
                    <br />
                    <span className="site-admin__muted">{row.phone}</span>
                  </td>
                  <td>
                    <span className="site-admin__inbox-source">{leadSourceLabel(row.pagePath)}</span>
                    <br />
                    <span className="site-admin__muted">{KIND_LABEL[row.kind] || row.kind}</span>
                  </td>
                  <td className="site-admin__td--attribution">
                    {row.hasAttribution ? (
                      row.utmCampaign || row.utmSummary || row.utmSource || 'Com tag'
                    ) : (
                      <span className="site-admin__muted">Sem tag</span>
                    )}
                  </td>
                  <td>{PIPELINE_LABEL[row.pipelineStatus] || row.pipelineStatus}</td>
                  <td>{formatContractPotentialBrl(row.contractPotentialBrl)}</td>
                  <td>{formatAdminDate(row.dataInclusao)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && leads.length === 0 && (
            <p className="site-admin__muted site-admin__empty">Nenhum lead corresponde aos filtros.</p>
          )}
        </section>

        {canLoadMore && (
          <button
            type="button"
            className="site-admin__ghost site-admin__inbox-more"
            disabled={loading}
            onClick={() => load(filters, leads.length, true)}
          >
            {loading ? 'Carregando…' : 'Carregar mais'}
          </button>
        )}
      </div>

      {detail.panelOpen && (
        <LeadDetailPanel
          lead={detail.detailLead}
          loading={detail.detailLoading}
          patching={detail.patching}
          units={units}
          onClose={detail.closeDetail}
          onPatch={detail.patchLead}
        />
      )}
    </div>
  )
}