import { useMemo, useState } from 'react'
import { PIPELINE_COLUMNS, KIND_LABEL, formatAdminDate } from '../../data/leadPipeline.js'
import { fetchAdminLead, updateLeadStatus } from '../../utils/adminApi.js'
import LeadDetailPanel from './LeadDetailPanel.jsx'

export default function LeadKanban({ leads, onLeadsChange, onError, onStatus }) {
  const [dragLeadId, setDragLeadId] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [detailLead, setDetailLead] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const byStatus = useMemo(() => {
    const map = Object.fromEntries(PIPELINE_COLUMNS.map(c => [c.id, []]))
    for (const lead of leads) {
      const key = map[lead.pipelineStatus] ? lead.pipelineStatus : 'novo'
      map[key].push(lead)
    }
    return map
  }, [leads])

  async function openDetail(lead) {
    setSelectedId(lead.id)
    setDetailLoading(true)
    setDetailLead(null)
    try {
      const data = await fetchAdminLead(lead.id)
      setDetailLead(data.lead)
    } catch (err) {
      onError(err.message)
      setSelectedId(null)
    } finally {
      setDetailLoading(false)
    }
  }

  function closeDetail() {
    setSelectedId(null)
    setDetailLead(null)
  }

  async function moveLead(leadId, pipelineStatus) {
    const prev = leads
    onLeadsChange(
      leads.map(l => (l.id === leadId ? { ...l, pipelineStatus } : l)),
    )
    onStatus('')
    try {
      const data = await updateLeadStatus(leadId, pipelineStatus)
      onLeadsChange(prev.map(l => (l.id === leadId ? data.lead : l)))
      if (selectedId === leadId) {
        setDetailLead(data.lead)
      }
      if (!data.unchanged) {
        onStatus('Status atualizado.')
      }
    } catch (err) {
      onLeadsChange(prev)
      onError(err.message)
    }
  }

  function onDropColumn(event, status) {
    event.preventDefault()
    const id = Number(event.dataTransfer.getData('text/lead-id') || dragLeadId)
    setDragLeadId(null)
    if (!id) return
    const lead = leads.find(l => l.id === id)
    if (!lead || lead.pipelineStatus === status) return
    moveLead(id, status)
  }

  return (
    <div className="site-admin__kanban-layout">
      <div className="site-admin__kanban" role="region" aria-label="Acompanhamento de leads">
        {PIPELINE_COLUMNS.map(col => (
          <section
            key={col.id}
            className="site-admin__kanban-col"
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
                    className={`site-admin__kanban-card${selectedId === lead.id ? ' is-selected' : ''}`}
                    onClick={() => openDetail(lead)}
                  >
                    <span className="site-admin__kanban-card-company">{lead.company}</span>
                    <span className="site-admin__kanban-card-name">{lead.name}</span>
                    <span className="site-admin__kanban-card-meta">
                      {KIND_LABEL[lead.kind] || lead.kind}
                      {lead.testMode ? ' · teste' : ''}
                    </span>
                    <span className="site-admin__kanban-card-date">{formatAdminDate(lead.dataInclusao)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {(selectedId || detailLoading) && (
        <LeadDetailPanel lead={detailLead} loading={detailLoading} onClose={closeDetail} />
      )}
    </div>
  )
}