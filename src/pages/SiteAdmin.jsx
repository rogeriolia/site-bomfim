import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Field } from '../components/UI.jsx'
import {
  adminLogin,
  adminLogout,
  adminSession,
  createManager,
  fetchAdminManagers,
  fetchAdminUnits,
  saveManager,
  saveUnit,
} from '../utils/adminApi.js'
import { formatBrPhone } from '../utils/formatBrPhone.js'
import '../styles/site-admin.css'

const emptyManager = { id: null, name: '', email: '', phone: '', title: 'Gerência da unidade', active: true }

export default function SiteAdmin() {
  const [enabled, setEnabled] = useState(true)
  const [authed, setAuthed] = useState(false)
  const [booting, setBooting] = useState(true)
  const [password, setPassword] = useState('')
  const [tab, setTab] = useState('units')
  const [managers, setManagers] = useState([])
  const [units, setUnits] = useState([])
  const [managerForm, setManagerForm] = useState(emptyManager)
  const [unitForm, setUnitForm] = useState(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  async function loadData() {
    const [mgr, unt] = await Promise.all([fetchAdminManagers(), fetchAdminUnits()])
    setManagers(mgr.managers)
    setUnits(unt.units)
  }

  useEffect(() => {
    adminSession()
      .then(data => {
        setEnabled(data.enabled !== false)
        setAuthed(Boolean(data.authenticated))
        if (data.authenticated) return loadData()
      })
      .catch(err => setError(err.message))
      .finally(() => setBooting(false))
  }, [])

  async function onLogin(event) {
    event.preventDefault()
    setError('')
    setStatus('')
    try {
      await adminLogin(password)
      setAuthed(true)
      setPassword('')
      await loadData()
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
      await loadData()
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
      await loadData()
      setStatus('Unidade salva.')
    } catch (err) {
      setError(err.message)
    }
  }

  if (booting) {
    return <main className="site-admin"><p className="site-admin__status">Carregando…</p></main>
  }

  if (!enabled) {
    return (
      <main className="site-admin">
        <h1 className="heading">Administração do site</h1>
        <p className="site-admin__muted">Defina <code>BOMFIM_ADMIN_PASSWORD</code> no <code>.env</code> do servidor e reinicie a API.</p>
        <Link to="/" className="site-admin__link">Voltar ao site</Link>
      </main>
    )
  }

  if (!authed) {
    return (
      <main className="site-admin site-admin--login">
        <div className="site-admin__card">
          <p className="eyebrow">Bomfim · conteúdo</p>
          <h1 className="heading mt-2 text-3xl">Administração do site</h1>
          <form className="site-admin__form mt-6" onSubmit={onLogin}>
            <Field id="admin-password" label="Senha" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
            {error && <p className="site-admin__error" role="alert">{error}</p>}
            <Button type="submit" className="mt-2">Entrar</Button>
          </form>
          <Link to="/" className="site-admin__link mt-6 inline-block">Voltar ao site</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="site-admin">
      <header className="site-admin__header">
        <div>
          <p className="eyebrow">Bomfim · admin</p>
          <h1 className="heading text-3xl">Conteúdo do site</h1>
          <p className="site-admin__muted">Tabelas <strong>unidade</strong> e <strong>gerente</strong> no PostgreSQL.</p>
        </div>
        <div className="site-admin__header-actions">
          <Link to="/unidades" className="site-admin__link">Ver página pública</Link>
          <button type="button" className="site-admin__ghost" onClick={onLogout}>Sair</button>
        </div>
      </header>

      <div className="site-admin__tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'units'} className={tab === 'units' ? 'is-active' : ''} onClick={() => setTab('units')}>Unidades ({units.length})</button>
        <button type="button" role="tab" aria-selected={tab === 'managers'} className={tab === 'managers' ? 'is-active' : ''} onClick={() => setTab('managers')}>Gerentes ({managers.length})</button>
      </div>

      {status && <p className="site-admin__status" role="status">{status}</p>}
      {error && <p className="site-admin__error" role="alert">{error}</p>}

      {tab === 'units' && (
        <div className="site-admin__workspace">
          <section className="site-admin__table-wrap" aria-label="Lista de unidades">
            <table className="site-admin__table">
              <thead><tr><th>Código</th><th>Nome</th><th>UF</th><th>Gerente</th><th>Ativa</th></tr></thead>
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

      {tab === 'managers' && (
        <div className="site-admin__workspace">
          <section className="site-admin__table-wrap" aria-label="Lista de gerentes">
            <table className="site-admin__table">
              <thead><tr><th>Nome</th><th>E-mail</th><th>Unidades</th><th>Ativo</th><th /></tr></thead>
              <tbody>
                {managers.map(row => (
                  <tr key={row.id} className={managerForm.id === row.id ? 'is-selected' : ''}>
                    <td>{row.name}</td>
                    <td>{row.email || '—'}</td>
                    <td>{row.unitsCount}</td>
                    <td>{row.active ? 'Sim' : 'Não'}</td>
                    <td><button type="button" className="site-admin__ghost" onClick={() => selectManager(row)}>Editar</button></td>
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
    </main>
  )
}