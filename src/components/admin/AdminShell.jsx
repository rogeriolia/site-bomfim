import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Eye, EyeOff } from 'lucide-react'
import BrandMark from '../BrandMark.jsx'
import { Button } from '../UI.jsx'
import AdminDatabaseStatus from './AdminDatabaseStatus.jsx'
import {
  ANALYTICS_ADVANCED_SECTIONS,
  ANALYTICS_PRIMARY_SECTIONS,
  ANALYTICS_TABLE_SECTIONS,
  isAdvancedAnalyticsSection,
} from '../../data/adminAnalyticsTables.js'

export const NAV_GROUPS = [
  { id: 'site', label: 'Site', collapsible: true },
  { id: 'bomfim_analytics', label: 'Dados', collapsible: true },
]

const SITE_SECTIONS = [
  { id: 'leads-kanban', label: 'Pipeline', group: 'site' },
  { id: 'leads-list', label: 'Inbox', group: 'site' },
  { id: 'form-coverage', label: 'Formulários e tags', group: 'site' },
  { id: 'units', label: 'Unidades', group: 'site' },
  { id: 'managers', label: 'Gerentes', group: 'site' },
]

const ANALYTICS_PRIMARY_NAV = ANALYTICS_PRIMARY_SECTIONS.map(item => ({
  id: item.id,
  label: item.label,
  group: 'bomfim_analytics',
}))

const ANALYTICS_ADVANCED_NAV = ANALYTICS_ADVANCED_SECTIONS.map(item => ({
  id: item.id,
  label: item.label,
  group: 'bomfim_analytics',
  advanced: true,
}))

export const ADMIN_SECTIONS = [
  ...SITE_SECTIONS,
  ...ANALYTICS_PRIMARY_NAV,
  ...ANALYTICS_ADVANCED_NAV,
]

function isSiteSectionId(sectionId) {
  return SITE_SECTIONS.some(s => s.id === sectionId)
}

function isAnalyticsSectionId(sectionId) {
  return ANALYTICS_TABLE_SECTIONS.some(s => s.id === sectionId)
}

function headerSubtitleFor(section, databases, visitSummary) {
  if (section === 'page-visits' && visitSummary) {
    return `${visitSummary.periodLabel} · ${visitSummary.totalViews} visitas`
  }
  const analytics = databases?.find(d => d.key === 'analytics' && d.connected)
  if (analytics && (section === 'leads-kanban' || section === 'leads-list')) {
    return `${analytics.recordCount ?? 0} leads no funil`
  }
  if (analytics?.connected) {
    return 'Banco de analytics conectado'
  }
  return 'Sessão segura'
}

export default function AdminShell({
  enabled,
  authed,
  booting,
  password,
  setPassword,
  onLogin,
  section,
  onSectionChange,
  onLogout,
  status,
  error,
  databases,
  visitSummary,
  children,
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [siteOpen, setSiteOpen] = useState(true)
  const [analyticsOpen, setAnalyticsOpen] = useState(true)
  const [advancedOpen, setAdvancedOpen] = useState(false)

  useEffect(() => {
    if (isSiteSectionId(section)) setSiteOpen(true)
    if (isAnalyticsSectionId(section)) {
      setAnalyticsOpen(true)
      if (isAdvancedAnalyticsSection(section)) setAdvancedOpen(true)
    }
  }, [section])

  if (booting) {
    return (
      <main className="site-admin-login" aria-busy="true">
        <div className="site-admin-login__loader">
          <BrandMark className="site-admin-login__brand-mark" />
          <p className="site-admin-login__loader-text">Preparando o painel…</p>
        </div>
      </main>
    )
  }

  if (!enabled) {
    return (
      <main className="site-admin-login">
        <div className="site-admin-login__card site-admin-login__card--narrow">
          <BrandMark className="site-admin-login__brand-mark site-admin-login__brand-mark--form" />
          <h1 className="site-admin-login__title">Painel indisponível</h1>
          <p className="site-admin-login__lead">
            Configure <code>BOMFIM_ADMIN_PASSWORD</code> no <code>.env</code> e reinicie a API.
          </p>
          <Link to="/" className="site-admin-login__back">← Voltar ao site</Link>
        </div>
      </main>
    )
  }

  if (!authed) {
    return (
      <main className="site-admin-login">
        <div className="site-admin-login__frame">
          <section
            className="site-admin-login__intro"
            style={{
              backgroundImage: `linear-gradient(155deg, #0b1d33f0 0%, #10233bde 45%, #1a3050cc 100%), url(${JSON.stringify(`${import.meta.env.BASE_URL}assets/visuals-2026/11-armazenagem.webp`)})`,
            }}
          >
            <BrandMark theme="on-dark" className="site-admin-login__brand-mark site-admin-login__brand-mark--intro" />
            <p className="site-admin-login__kicker">Painel administrativo</p>
            <h1 className="site-admin-login__hero-title">Gerencie o conteúdo do site Bomfim</h1>
            <p className="site-admin-login__hero-text">
              Unidades, gerentes e acompanhamento de leads em um só lugar — com acesso restrito à sua equipe.
            </p>
            <ul className="site-admin-login__bullets">
              <li>Atualize unidades e contatos de gerência</li>
              <li>Organize leads no funil comercial</li>
              <li>Alterações refletem no site público</li>
            </ul>
          </section>

          <section className="site-admin-login__card" aria-labelledby="admin-login-title">
            <BrandMark className="site-admin-login__brand-mark site-admin-login__brand-mark--form" />
            <h2 id="admin-login-title" className="site-admin-login__title">Entrar no painel</h2>
            <p className="site-admin-login__lead">Informe a senha de administração fornecida à sua equipe.</p>

            <form className="site-admin-login__form" onSubmit={onLogin}>
              <div className="site-admin-login__password">
                <label className="field-label" htmlFor="admin-password">
                  Senha de acesso
                </label>
                <div className="site-admin-login__password-wrap">
                  <input
                    id="admin-password"
                    className="field site-admin-login__password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="site-admin-login__password-toggle"
                    onClick={() => setShowPassword(v => !v)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                  </button>
                </div>
              </div>
              {error && (
                <p className="site-admin-login__error" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" className="site-admin-login__submit">
                Acessar painel
              </Button>
            </form>

            <Link to="/" className="site-admin-login__back">← Voltar ao site público</Link>
          </section>
        </div>
      </main>
    )
  }

  const renderNavGroup = (group, open, setOpen, items, extra) => (
    <div
      key={group.id}
      className={`site-admin__nav-group site-admin__nav-group--collapsible${open ? ' is-open' : ''}`}
    >
      <button
        type="button"
        className="site-admin__nav-toggle"
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
      >
        <span className="site-admin__nav-label">{group.label}</span>
        <ChevronDown size={16} aria-hidden="true" className="site-admin__nav-chevron" />
      </button>
      {open && (
        <>
          {items.map(item => (
            <button
              key={item.id}
              type="button"
              className={section === item.id ? 'is-active' : ''}
              aria-current={section === item.id ? 'page' : undefined}
              onClick={() => onSectionChange(item.id)}
            >
              {item.label}
            </button>
          ))}
          {extra}
        </>
      )}
    </div>
  )

  return (
    <div className="site-admin-app">
      <aside className="site-admin__sidebar" aria-label="Menu do admin">
        <div className="site-admin__sidebar-brand">
          <BrandMark className="site-admin__sidebar-mark" />
          <p className="site-admin__sidebar-title">Administração do site</p>
        </div>
        <nav className="site-admin__nav">
          {renderNavGroup(
            NAV_GROUPS[0],
            siteOpen,
            setSiteOpen,
            SITE_SECTIONS,
            null,
          )}
          {renderNavGroup(
            NAV_GROUPS[1],
            analyticsOpen,
            setAnalyticsOpen,
            ANALYTICS_PRIMARY_NAV,
            <div
              className={`site-admin__nav-advanced${advancedOpen ? ' is-open' : ''}`}
            >
              <button
                type="button"
                className="site-admin__nav-advanced-toggle"
                aria-expanded={advancedOpen}
                onClick={() => setAdvancedOpen(v => !v)}
              >
                <span>Avançado</span>
                <ChevronDown size={14} aria-hidden="true" className="site-admin__nav-chevron" />
              </button>
              {advancedOpen &&
                ANALYTICS_ADVANCED_NAV.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className={`site-admin__nav-advanced-item${section === item.id ? ' is-active' : ''}`}
                    aria-current={section === item.id ? 'page' : undefined}
                    onClick={() => onSectionChange(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
            </div>,
          )}
        </nav>
        <AdminDatabaseStatus databases={databases} />
        <div className="site-admin__sidebar-foot">
          <Link to="/" className="site-admin__link">Site público</Link>
          <button type="button" className="site-admin__ghost" onClick={onLogout}>Sair</button>
        </div>
      </aside>

      <main className="site-admin site-admin--app">
        <header className="site-admin__header">
          <div>
            <h1 className="heading text-3xl">
              {ADMIN_SECTIONS.find(s => s.id === section)?.label || 'Admin'}
            </h1>
            <p className="site-admin__muted">
              {headerSubtitleFor(section, databases, visitSummary)}
            </p>
          </div>
        </header>

        {status && <p className="site-admin__status" role="status">{status}</p>}
        {error && <p className="site-admin__error" role="alert">{error}</p>}

        {children}
      </main>
    </div>
  )
}