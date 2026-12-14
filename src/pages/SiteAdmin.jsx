import { useCallback, useEffect, useState } from 'react'
import { Button, Field } from '../components/UI.jsx'
import AdminShell from '../components/admin/AdminShell.jsx'
import LeadKanban from '../components/admin/LeadKanban.jsx'
import LeadInbox from '../components/admin/LeadInbox.jsx'
import AdminAnalyticsTable from '../components/admin/AdminAnalyticsTable.jsx'
import AdminFormCoverage from '../components/admin/AdminFormCoverage.jsx'
import AdminCampaignAccess from '../components/admin/AdminCampaignAccess.jsx'
import AdminPageVisits from '../components/admin/AdminPageVisits.jsx'
import { analyticsSectionTable } from '../data/adminAnalyticsTables.js'
import {
  adminLogin,
  adminLogout,
  adminSession,
  createManager,
  fetchAdminAnalyticsTable,
  fetchAdminLeads,
  fetchAdminManagers,
  fetchAdminStatus,
  fetchAdminUnits,
  saveManager,
  saveUnit,
} from '../utils/adminApi.js'
import { formatBrPhone } from '../utils/formatBrPhone.js'
import { coerceAdminLeadsList } from '../data/leadPipeline.js'
import '../styles/site-admin.css'

const emptyManager = { id: null, name: '', email: '', phone: '', title: 'Gerência da unidade', active: true }

export default function SiteAdmin() {
  useEffect(() => {
    try {
      const h = window.location.hostname
      if (h === 'www.4lia.com.br' || h === '4lia.com.br') {
        window.location.replace(
          `https://bomfim-v2.4lia.com.br${window.location.pathname}${window.location.search}${window.location.hash}`,
        )
      }
    } catch {
      /* ignore */
    }
  }, [])

  const [enabled, setEnabled] = useState(true)
  const [authed, setAuthed] = useState(false)
  const [booting, setBooting] = useState(true)
  const [password, setPassword] = useState('')
  const [section, setSection] = useState('leads-kanban')
  const [managers, setManagers] = useState([])
  const [units, setUnits] = useState([])
  const [leads, setLeads] = useState([])
  const [leadsLoading, setLeadsLoading] = useState(false)
  const [managerForm, setManagerForm] = useState(emptyManager)
  const [unitForm, setUnitForm] = useState(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [databases, setDatabases] = useState([])
  const [analyticsMeta, setAnalyticsMeta] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [visitSummary, setVisitSummary] = useState(null)

  async function loadSiteData() {
    const [mgr, unt] = await Promise.all([fetchAdminManagers(), fetchAdminUnits()])
    setManagers(mgr.managers)
    setUnits(unt.units)
  }

  const loadDbStatus = useCallback(async () => {
    try {
      const data = await fetchAdminStatus()
      setDatabases(data.databases || [])
    } catch {
      setDatabases([])
    }
  }, [])

  const loadLeads = useCallback(async () => {
    setLeadsLoading(true)
    setError('')
    try {
      const data = await fetchAdminLeads()
      setLeads(coerceAdminLeadsList(data.leads))
      await loadDbStatus()
    } catch (err) {
      setError(err.message)
    } finally {
      setLeadsLoading(false)
    }
  }, [loadDbStatus])

  useEffect(() => {
    adminSession()
      .then(data => {
        setEnabled(data.enabled !== false)
        setAuthed(Boolean(data.authenticated))
        if (data.authenticated) {
          return Promise.all([loadSiteData(), loadDbStatus()])
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setBooting(false))
  }, [loadDbStatus])

  const loadAnalyticsTable = useCallback(async tableName => {
    if (!tableName) return
    setAnalyticsLoading(true)
    setError('')
    try {
      const data = await fetchAdminAnalyticsTable(tableName)
      setAnalyticsMeta(data)
    } catch (err) {
      setAnalyticsMeta(null)
      setError(err.message)
    } finally {
      setAnalyticsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!authed) return
    if (section === 'leads-kanban') {
      loadLeads()
      return
    }
    const tableName = analyticsSectionTable(section)
    if (tableName) {
      loadAnalyticsTable(tableName)
    }
  }, [authed, section, loadLeads, loadAnalyticsTable])

  async function onLogin(event) {
    event.preventDefault()
    setError('')
    setStatus('')
    try {
      await adminLogin(password)
      setAuthed(true)
      setPassword('')
      await Promise.all([loadSiteData(), loadDbStatus()])
      await loadLeads()
      setStatus('Sessão iniciada.')
    } catch (err) {
      setError(err.message)
    }
  }

  async function onLogout() {
    await adminLogout()
    setAuthed(false)
    setManagers([])
    setUnits([])
    setLeads([])
    setManagerForm(emptyManager)
    setUnitForm(null)
    setStatus('Sessão encerrada.')
  }

  function selectManager(row) {
    setManagerForm({
      id: row.id,
      name: row.name || '',
      email: row.email || '',
      phone: row.phone || '',
      title: row.title || 'Gerência da unidade',
      active: row.active !== false,
    })
  }

  function selectUnit(row) {
    setUnitForm({
      id: row.id,
      code: row.code,
      name: row.name,
      state: row.state,
      uf: row.uf,
      address: row.address,
      phone: row.phone,
      image: row.image,
      hub: row.hub || '',
      order: row.order ?? 0,
      active: row.active !== false,
      managerId: row.managerId,
    })
  }

  async function onSaveManager(event) {
    event.preventDefault()
    setError('')
    setStatus('')
    try {
      if (managerForm.id) {
        await saveManager(managerForm)
      } else {
        await createManager(managerForm)
      }
      await loadSiteData()
      setStatus('Gerente salvo.')
      setManagerForm(emptyManager)
    } catch (err) {
      setError(err.message)
    }
  }

  async function onSaveUnit(event) {
    event.preventDefault()
    if (!unitForm) return
    setError('')
    setStatus('')
    try {
      await saveUnit(unitForm)
      await loadSiteData()
      setStatus('Unidade salva.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AdminShell
      enabled={enabled}
      authed={authed}
      booting={booting}
      password={password}
      setPassword={setPassword}
      onLogin={onLogin}
      section={section}
      onSectionChange={id => {
        setSection(id)
        setError('')
        if (id !== 'page-visits') setVisitSummary(null)
      }}
      onLogout={onLogout}
      status={status}
      error={error}
      databases={databases}
      visitSummary={visitSummary}
    >
      {section === 'leads-kanban' && (
        leadsLoading && leads.length === 0
          ? <p className="site-admin__muted">Carregando leads…</p>
          : (
            <LeadKanban
              leads={leads}
              units={units}
              onLeadsChange={setLeads}
              onRefresh={loadLeads}
              onError={setError}
              onStatus={setStatus}
            />
          )
      )}

      {section === 'leads-list' && (
        <LeadInbox units={units} onError={setError} onStatus={setStatus} />
      )}

      {section === 'form-coverage' && <AdminFormCoverage />}

      {section === 'page-visits' && (
        <AdminPageVisits onSummary={setVisitSummary} />
      )}

      {section === 'campaign-access' && <AdminCampaignAccess />}

      {analyticsSectionTable(section) && (
        <AdminAnalyticsTable meta={analyticsMeta} loading={analyticsLoading} />
      )}

      {section === 'units' && (
        <div className="site-admin__workspace">
          <section className="site-admin__table-wrap" aria-label="Lista de unidades">
            <table className="site-admin__table">
              <thead><tr><th>Código</th><th>Nome</th><th>UF</th><th>Gerente</th><th>Ativa</th><th /></tr></thead>
              <tbody>
                {units.map(row => (
                  <tr key={row.id} className={unitForm?.id === row.id ? 'is-selected' : ''}>
                    <td>{row.code}</td>
                    <td>{row.name}</td>
                    <td>{row.uf}</td>
                    <td>{row.managerName}</td>
                    <td>{row.active ? 'Sim' : 'Não'}</td>
                    <td><button type="button" className="site-admin__ghost" onClick={() => selectUnit(row)}>Editar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          {unitForm && (
            <form className="site-admin__card site-admin__form" onSubmit={onSaveUnit}>
              <h2 className="heading text-xl">Editar unidade</h2>
              <div className="site-admin__grid">
                <Field id="u-code" label="Código" value={unitForm.code} onChange={e => setUnitForm(f => ({ ...f, code: e.target.value }))} required />
                <Field id="u-name" label="Nome" value={unitForm.name} onChange={e => setUnitForm(f => ({ ...f, name: e.target.value }))} required />
                <Field id="u-state" label="Estado" value={unitForm.state} onChange={e => setUnitForm(f => ({ ...f, state: e.target.value }))} required />
                <Field id="u-uf" label="UF" value={unitForm.uf} onChange={e => setUnitForm(f => ({ ...f, uf: e.target.value.toUpperCase().slice(0, 2) }))} required />
                <Field id="u-phone" label="Telefone" type="tel" inputMode="tel" placeholder="(81) 3338-8700 ou 0800 338 8700" value={unitForm.phone} onChange={e => setUnitForm(f => ({ ...f, phone: formatBrPhone(e.target.value) }))} required />
                <Field id="u-image" label="Arquivo da imagem" value={unitForm.image} onChange={e => setUnitForm(f => ({ ...f, image: e.target.value }))} required />
                <Field id="u-hub" label="Hub" value={unitForm.hub} onChange={e => setUnitForm(f => ({ ...f, hub: e.target.value }))} />
                <Field id="u-order" label="Ordem" type="number" value={String(unitForm.order)} onChange={e => setUnitForm(f => ({ ...f, order: Number(e.target.value) }))} />
                <label className="site-admin__check"><input type="checkbox" checked={unitForm.active} onChange={e => setUnitForm(f => ({ ...f, active: e.target.checked }))} /> Ativa no site</label>
                <label className="field">
                  <span className="field-label">Gerente</span>
                  <select value={unitForm.managerId} onChange={e => setUnitForm(f => ({ ...f, managerId: Number(e.target.value) }))} required>
                    {managers.map(m => <option key={m.id} value={m.id}>{m.name}{m.email ? ` · ${m.email}` : ''}</option>)}
                  </select>
                </label>
              </div>
              <Field id="u-address" label="Endereço" value={unitForm.address} onChange={e => setUnitForm(f => ({ ...f, address: e.target.value }))} required />
              <Button type="submit">Salvar unidade</Button>
            </form>
          )}
        </div>
      )}

      {section === 'managers' && (
        <div className="site-admin__workspace">
          <section className="site-admin__table-wrap site-admin__table-wrap--compact" aria-label="Lista de gerentes">
            <table className="site-admin__table site-admin__table--managers">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th className="site-admin__th-narrow" title="Unidades vinculadas" scope="col">
                    <abbr title="Unidades vinculadas">Unid.</abbr>
                  </th>
                  <th className="site-admin__th-narrow">Ativo</th>
                  <th className="site-admin__th-actions" scope="col"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {managers.map(row => (
                  <tr key={row.id} className={managerForm.id === row.id ? 'is-selected' : ''}>
                    <td>{row.name}</td>
                    <td className="site-admin__cell-email" title={row.email || undefined}>{row.email || '—'}</td>
                    <td className="site-admin__cell-num">{row.unitsCount}</td>
                    <td className="site-admin__cell-num">{row.active ? 'Sim' : 'Não'}</td>
                    <td className="site-admin__cell-actions">
                      <button type="button" className="site-admin__ghost site-admin__ghost--sm" onClick={() => selectManager(row)}>Editar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <form className="site-admin__card site-admin__form" onSubmit={onSaveManager}>
            <h2 className="heading text-xl">{managerForm.id ? 'Editar gerente' : 'Novo gerente'}</h2>
            <div className="site-admin__grid">
              <Field id="m-name" label="Nome" value={managerForm.name} onChange={e => setManagerForm(f => ({ ...f, name: e.target.value }))} required />
              <Field id="m-email" label="E-mail" type="email" value={managerForm.email} onChange={e => setManagerForm(f => ({ ...f, email: e.target.value }))} />
              <Field id="m-phone" label="Telefone" type="tel" inputMode="tel" placeholder="(81) 3338-8700 ou 0800 338 8700" value={managerForm.phone} onChange={e => setManagerForm(f => ({ ...f, phone: formatBrPhone(e.target.value) }))} />
              <Field id="m-title" label="Cargo" value={managerForm.title} onChange={e => setManagerForm(f => ({ ...f, title: e.target.value }))} />
              <label className="site-admin__check"><input type="checkbox" checked={managerForm.active} onChange={e => setManagerForm(f => ({ ...f, active: e.target.checked }))} /> Ativo no site</label>
            </div>
            <div className="site-admin__actions">
              <Button type="submit">Salvar gerente</Button>
              {managerForm.id && <button type="button" className="site-admin__ghost" onClick={() => setManagerForm(emptyManager)}>Novo em branco</button>}
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  )
}