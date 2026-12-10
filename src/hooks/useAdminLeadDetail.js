import { useState } from 'react'
import { normalizeAdminLead, coerceAdminLeadsList } from '../data/leadPipeline.js'
import { fetchAdminLead, updateLead } from '../utils/adminApi.js'

export function useAdminLeadDetail({ onRefresh, onLeadsChange, onError, onStatus }) {
  const [selectedId, setSelectedId] = useState(null)
  const [detailLead, setDetailLead] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [patching, setPatching] = useState(false)

  async function openDetail(lead) {
    setSelectedId(lead.id)
    setDetailLoading(true)
    setDetailLead(null)
    try {
      const data = await fetchAdminLead(lead.id)
      setDetailLead(normalizeAdminLead(data.lead))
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

  async function applyLeadUpdate(id, data, successMessage) {
    const updated = normalizeAdminLead(data.lead)
    if (onRefresh) {
      await onRefresh()
    } else if (onLeadsChange) {
      onLeadsChange(prev =>
        coerceAdminLeadsList(
          prev.map(l => (l.id === id ? updated : l)),
        ),
      )
    }
    if (selectedId === id) {
      setDetailLead(updated)
      try {
        const fresh = await fetchAdminLead(id)
        setDetailLead(normalizeAdminLead(fresh.lead))
      } catch {
        /* detalhe opcional */
      }
    }
    if (successMessage && !data.unchanged) {
      onStatus(successMessage)
    }
  }

  async function patchLead(patch) {
    const id = selectedId
    if (!id) return
    setPatching(true)
    onStatus('')
    try {
      const data = await updateLead(id, patch)
      const msg = patch.pipelineStatus != null ? 'Status atualizado.' : 'Qualificação salva.'
      await applyLeadUpdate(id, data, msg)
    } catch (err) {
      onError(err.message)
      throw err
    } finally {
      setPatching(false)
    }
  }

  return {
    selectedId,
    detailLead,
    detailLoading,
    patching,
    panelOpen: Boolean(selectedId || detailLoading),
    openDetail,
    closeDetail,
    patchLead,
    applyLeadUpdate,
  }
}