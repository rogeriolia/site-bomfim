import { useMemo, useState } from 'react'
import {
  PIPELINE_COLUMNS,
  KIND_LABEL,
  formatContractPotentialBrl,
  coerceAdminLeadsList,
} from '../../data/leadPipeline.js'
import { leadSourceLabel, formatLeadAge } from '../../data/leadSources.js'
import { updateLead } from '../../utils/adminApi.js'
import { useAdminLeadDetail } from '../../hooks/useAdminLeadDetail.js'
import LeadDetailPanel from './LeadDetailPanel.jsx'

export default function LeadKanban({ leads, units = [], onLeadsChange, onRefresh, onError, onStatus }) {
  const [dragLeadId, setDragLeadId] = useState(null)

  const detail = useAdminLeadDetail({
    onRefresh,
    onLeadsChange,
    onError,
    onStatus,
  })

  const boardLeads = useMemo(() => coerceAdminLeadsList(leads), [leads])

  const byStatus = useMemo(() => {
    const map = Object.fromEntries(PIPELINE_COLUMNS.map(c => [c.id, []]))
    const placed = new Set()
    for (const lead of boardLeads) {
      if (placed.has(lead.id)) continue
      placed.add(lead.id)
      const col = map[lead.pipelineStatus] ? lead.pipelineStatus : 'novo'
      map[col].push(lead)
    }
    return map
  }, [boardLeads])

  async function moveLead(leadId, pipelineStatus) {
    const id = Number(leadId)
    if (Number.isNaN(id)) return

    onStatus('')
    try {
      const data = await updateLead(id, { pipelineStatus })
      await detail.applyLeadUpdate(id, data, 'Status atualizado.')
    } catch (err) {
      onError(err.message)
    }
  }

  function onDropColumn(event, status) {
    event.preventDefault()
    event.stopPropagation()
    const id = Number(event.dataTransfer.getData('text/lead-id') || dragLeadId)
    setDragLeadId(null)
    if (!id) return
    const lead = boardLeads.find(l => l.id === id)
    if (!lead || lead.pipelineStatus === status) return
    moveLead(id, status)
  }

  const colClass = id => {
    if (id === 'nao_qualificado') return ' site-admin__kanban-col--negative'
    if (id === 'enviado_comercial') return ' site-admin__kanban-col--positive'
    return ''
  }

  return (
    <div className="site-admin__kanban-layout">
      <div className="site-admin__kanban" role="region" aria-label="Pipeline de leads">
        {PIPELINE_COLUMNS.map(col => (
          <section
            key={col.id}
            className={`site-admin__kanban-col${colClass(col.id)}`}
            onDragOver={e => e.preventDefault()}
            onDrop={e => onDropColumn(e, col.id)}
          >
            <header className="site-admin__kanban-col-head">
              <h2 className="site-admin__kanban-col-title">{col.label}</h2>
              <span className="site-admin__kanban-count">{byStatus[col.id].length}</span>
            </header>
            <ul className="site-admin__kanban-cards">
              {byStatus[col.id].map(lead => (
                <li
                  key={lead.id}
                  draggable
                  onDragStart={e => {
                    setDragLeadId(lead.id)
                    e.dataTransfer.setData('text/lead-id', String(lead.id))
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragEnd={() => setDragLeadId(null)}
                >
                  <button
                    type="button"
                    className={`site-admin__kanban-card${detail.selectedId === lead.id ? ' is-selected' : ''}`}
                    onClick={() => detail.openDetail(lead)}
                  >
                    <span className="site-admin__kanban-card-company">
                      {lead.company}
                      <span className="site-admin__kanban-card-id"> · #{lead.id}</span>
                    </span>
                    <span className="site-admin__kanban-card-name">{lead.name}</span>
                    <span className="site-admin__kanban-card-meta">
                      <span className="site-admin__kanban-card-source">{leadSourceLabel(lead.pagePath)}</span>
                      {lead.hasAttribution && (
                        <span className="site-admin__kanban-card-campaign">
                          {' · '}
                          {lead.utmCampaign || lead.utmSource || 'tag'}
                        </span>
                      )}
                      {lead.testMode ? ' · teste' : ''}
                    </span>
                    <span className="site-admin__kanban-card-foot">
                      <span className="site-admin__kanban-card-date">{formatLeadAge(lead.dataInclusao)}</span>
                      {lead.contractPotentialBrl != null && lead.contractPotentialBrl > 0 && (
                        <span className="site-admin__kanban-card-potential">
                          {formatContractPotentialBrl(lead.contractPotentialBrl)}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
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