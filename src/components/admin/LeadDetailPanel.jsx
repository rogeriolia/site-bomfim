import { useEffect, useRef, useState } from 'react'
import {
  PIPELINE_COLUMNS,
  PIPELINE_LABEL,
  KIND_LABEL,
  formatAdminDate,
  CONTRACT_POTENTIAL_MAX_BRL,
  formatContractPotentialBrl,
} from '../../data/leadPipeline.js'
import {
  leadSourceLabel,
  leadDetailEntries,
  leadUtmEntries,
  formatLeadAge,
} from '../../data/leadSources.js'

function DetailRow({ label, children }) {
  if (children == null || children === '') return null
  return (
    <div className="site-admin__detail-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export default function LeadDetailPanel({ lead, loading, patching = false, units = [], onClose, onPatch }) {
  const [potentialDraft, setPotentialDraft] = useState(0)
  const debounceRef = useRef(null)

  useEffect(() => {
    if (!lead) return
    setPotentialDraft(lead.contractPotentialBrl ?? 0)
  }, [lead?.id, lead?.contractPotentialBrl])

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
  }, [])

  function schedulePotentialSave(value) {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const n = Math.min(CONTRACT_POTENTIAL_MAX_BRL, Math.max(0, Math.round(Number(value) || 0)))
      onPatch({ contractPotentialBrl: n })
    }, 450)
  }

  function onPotentialChange(raw) {
    const n = Math.min(CONTRACT_POTENTIAL_MAX_BRL, Math.max(0, Math.round(Number(raw) || 0)))
    setPotentialDraft(n)
    schedulePotentialSave(n)
  }

  function flushPotential() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
      debounceRef.current = null
    }
    const n = Math.min(CONTRACT_POTENTIAL_MAX_BRL, Math.max(0, Math.round(Number(potentialDraft) || 0)))
    return onPatch({ contractPotentialBrl: n })
  }

  if (!lead && !loading) return null

  const activeUnits = units.filter(u => u.active !== false)
  const detailRows = lead ? leadDetailEntries(lead.details) : []
  const utmRows = lead ? leadUtmEntries(lead.utm) : []
  const hasRequest =
    lead &&
    (lead.origin ||
      lead.destination ||
      lead.originCep ||
      lead.destinationCep ||
      detailRows.length > 0)

  return (
    <aside className="site-admin__lead-panel" aria-label="Ficha do lead">
      <div className="site-admin__lead-panel-head">
        <h2 className="heading text-lg">Ficha do lead</h2>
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
            {lead.email && <p className="site-admin__muted">{lead.email}</p>}
            <p className="site-admin__lead-panel-badge">
              {PIPELINE_LABEL[lead.pipelineStatus] || lead.pipelineStatus}
              {' · '}
              {formatLeadAge(lead.dataInclusao)}
            </p>
          </div>

          <div className="site-admin__lead-panel-block site-admin__lead-panel-card">
            <h3 className="site-admin__lead-panel-sub">Origem</h3>
            <dl className="site-admin__detail-list">
              <DetailRow label="Formulário">{leadSourceLabel(lead.pagePath)}</DetailRow>
              <DetailRow label="Tipo solicitado">{KIND_LABEL[lead.kind] || lead.kind}</DetailRow>
              <DetailRow label="Caminho no site"><code className="site-admin__code-inline">{lead.pagePath}</code></DetailRow>
              <DetailRow label="URL completa">
                {lead.pageUrl ? (
                  <a href={lead.pageUrl} target="_blank" rel="noreferrer" className="site-admin__code-inline">
                    {lead.pageUrl}
                  </a>
                ) : (
                  '—'
                )}
              </DetailRow>
              <DetailRow label="Referrer">{lead.referrer || '—'}</DetailRow>
              <DetailRow label="Inclusão">{formatAdminDate(lead.dataInclusao)}</DetailRow>
              {lead.testMode && <DetailRow label="Ambiente">Teste</DetailRow>}
            </dl>
            {utmRows.length > 0 && (
              <dl className="site-admin__detail-list site-admin__detail-list--tight">
                {utmRows.map(row => (
                  <DetailRow key={row.key} label={row.label}>{row.value}</DetailRow>
                ))}
              </dl>
            )}
          </div>

          {hasRequest && (
            <div className="site-admin__lead-panel-block site-admin__lead-panel-card">
              <h3 className="site-admin__lead-panel-sub">Solicitação</h3>
              <dl className="site-admin__detail-list">
                <DetailRow label="Origem da carga">{lead.origin}</DetailRow>
                <DetailRow label="CEP origem">{lead.originCep}</DetailRow>
                <DetailRow label="Destino">{lead.destination}</DetailRow>
                <DetailRow label="CEP destino">{lead.destinationCep}</DetailRow>
                {detailRows.map(row => (
                  <DetailRow key={row.key} label={row.label}>
                    {row.value}
                  </DetailRow>
                ))}
              </dl>
            </div>
          )}

          <div className="site-admin__lead-panel-block site-admin__qual-form">
            <h3 className="site-admin__lead-panel-sub">Status</h3>
            <label className="site-admin__qual-field">
              <span className="site-admin__qual-label">Etapa do funil</span>
              <select
                className="site-admin__qual-select"
                value={lead.pipelineStatus}
                disabled={patching}
                onChange={e => onPatch({ pipelineStatus: e.target.value })}
              >
                {PIPELINE_COLUMNS.map(col => (
                  <option key={col.id} value={col.id}>{col.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="site-admin__lead-panel-block site-admin__qual-form">
            <h3 className="site-admin__lead-panel-sub">Qualificação</h3>
            {patching && <p className="site-admin__qual-saving" aria-live="polite">Salvando…</p>}

            <fieldset className="site-admin__qual-field">
              <legend className="site-admin__qual-label">Cliente com demanda</legend>
              <div className="site-admin__qual-inline">
                <label className="site-admin__qual-choice">
                  <input
                    type="radio"
                    name={`demand-${lead.id}`}
                    checked={lead.hasDemand === true}
                    disabled={patching}
                    onChange={() => onPatch({ hasDemand: true })}
                  />
                  Sim
                </label>
                <label className="site-admin__qual-choice">
                  <input
                    type="radio"
                    name={`demand-${lead.id}`}
                    checked={lead.hasDemand === false}
                    disabled={patching}
                    onChange={() => onPatch({ hasDemand: false })}
                  />
                  Não
                </label>
              </div>
            </fieldset>

            <label className="site-admin__qual-field">
              <span className="site-admin__qual-label">Indicado para unidade</span>
              <select
                className="site-admin__qual-select"
                value={lead.indicatedUnitCode ?? ''}
                disabled={patching}
                onChange={e => {
                  const v = e.target.value
                  onPatch({ indicatedUnitCode: v === '' ? null : v })
                }}
              >
                <option value="">Selecione…</option>
                <option value="na">Não se aplica</option>
                {activeUnits.map(unit => (
                  <option key={unit.id ?? unit.code} value={unit.code}>
                    {unit.name} ({unit.uf})
                  </option>
                ))}
              </select>
            </label>

            <div className="site-admin__qual-field">
              <span className="site-admin__qual-label">Potencial de contratação</span>
              <p className="site-admin__qual-hint">0 a {formatContractPotentialBrl(CONTRACT_POTENTIAL_MAX_BRL)}</p>
              <input
                type="range"
                className="site-admin__qual-range"
                min={0}
                max={CONTRACT_POTENTIAL_MAX_BRL}
                step={1000}
                value={potentialDraft}
                disabled={patching}
                aria-valuetext={formatContractPotentialBrl(potentialDraft)}
                onChange={e => onPotentialChange(e.target.value)}
                onMouseUp={flushPotential}
                onTouchEnd={flushPotential}
              />
              <label className="site-admin__qual-potential-input">
                <span className="sr-only">Valor em reais</span>
                <span aria-hidden="true">R$</span>
                <input
                  type="number"
                  min={0}
                  max={CONTRACT_POTENTIAL_MAX_BRL}
                  step={1000}
                  value={potentialDraft}
                  disabled={patching}
                  onChange={e => onPotentialChange(e.target.value)}
                  onBlur={flushPotential}
                />
              </label>
              <p className="site-admin__qual-output">{formatContractPotentialBrl(potentialDraft)}</p>
            </div>
          </div>

          <div className="site-admin__lead-panel-block">
            <h3 className="site-admin__lead-panel-sub">Linha do tempo</h3>
            <ol className="site-admin__timeline">
              {(lead.statusHistory || []).map(entry => (
                <li key={entry.id}>
                  <span className="site-admin__timeline-status">
                    {PIPELINE_LABEL[entry.status] || entry.status}
                  </span>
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