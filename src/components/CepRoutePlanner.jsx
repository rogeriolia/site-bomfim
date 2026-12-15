import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Download, X } from 'lucide-react'
import { Button } from './UI.jsx'
import RouteContactForm from './RouteContactForm.jsx'
import StateFlag from './StateFlag.jsx'
import '../styles/cep-planner.css'
import cityData from '../../public/data/bomfim-cities.json'

const clean = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const cepMask = value => value.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2')
const CEP_PATTERN = /\d{5}-?\d{3}/g
const CAPITAL_NAMES = ['RECIFE', 'SALVADOR', 'FORTALEZA', 'JOAO PESSOA', 'MACEIO', 'NATAL', 'ARACAJU']
const originUnits = { PE: 'JABOATAO DOS GUARARAPES', CE: 'EUSEBIO', RN: 'PARNAMIRIM', PB: 'JOAO PESSOA', AL: 'MACEIO', SE: 'ARACAJU', BA: 'SIMOES FILHO' }
const HIDDEN_UFS = new Set(['MA', 'PI'])
const cities = cityData.cities.filter(city => !HIDDEN_UFS.has(city.uf))
const UFS = new Set(cityData.cities.map(city => city.uf.toLowerCase()))

const leadLabel = days => (days == null ? null : `${days} ${days === 1 ? 'dia útil' : 'dias úteis'}`)

function findByCep(raw) {
  const cep = raw.replace(/\D/g, '')
  if (cep.length !== 8) return null
  const city = cities.find(c => cep >= c.cepFrom && cep <= c.cepTo)
  return city ? { city, cep: cepMask(cep) } : null
}

function findByName(raw) {
  const name = clean(raw)
  const withUf = name.match(/^(.+?)(?:\s*[-,/]\s*|\s+)([a-z]{2})$/)
  if (withUf && UFS.has(withUf[2])) {
    const city = cities.find(c => clean(c.city) === withUf[1] && c.uf.toLowerCase() === withUf[2])
    if (city) return city
  }
  return cities.find(c => clean(c.city) === name) || null
}

function tokenize(text) {
  return text
    .split(/[\n;\t]+/)
    .flatMap(segment => {
      const ceps = segment.match(CEP_PATTERN)
      if (ceps && !/[a-z]/i.test(segment.replace(CEP_PATTERN, ''))) return ceps
      return segment.split(',').reduce((tokens, part) => {
        const value = part.trim()
        if (!value) return tokens
        if (tokens.length && UFS.has(value.toLowerCase())) tokens[tokens.length - 1] += ` ${value}`
        else tokens.push(value)
        return tokens
      }, [])
    })
    .map(token => token.trim())
    .filter(Boolean)
}

export default function CepRoutePlanner() {
  const [routes, setRoutes] = useState([])
  const [routeStatus, setRouteStatus] = useState('loading')
  const [origin, setOrigin] = useState(null)
  const [originQuery, setOriginQuery] = useState('')
  const [destinations, setDestinations] = useState([])
  const [notFound, setNotFound] = useState([])
  const [destQuery, setDestQuery] = useState('')
  const [status, setStatus] = useState('')
  const originInputRef = useRef(null)
  const destInputRef = useRef(null)
  const ctaRef = useRef(null)

  const capitals = useMemo(
    () =>
      CAPITAL_NAMES.map(name => cities.find(city => clean(city.city) === clean(name)))
        .filter(Boolean)
        .sort((a, b) => a.city.localeCompare(b.city, 'pt-BR')),
    [],
  )

  useEffect(() => {
    const controller = new AbortController()
    import('../data/route-times.json')
      .then(({ default: data }) => {
        if (controller.signal.aborted) return
        setRoutes(
          data.rows.map(([originIndex, destinationIbge, distanceKm, leadTimeBusinessDays]) => ({
            originIbge: data.origins[originIndex][0],
            origin: data.origins[originIndex][1],
            destinationIbge,
            distanceKm,
            leadTimeBusinessDays,
          })),
        )
        setRouteStatus('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setRouteStatus('error')
      })
    return () => controller.abort()
  }, [])

  const findRoute = city => {
    if (!origin) return null
    const candidates = routes.filter(r => Number(r.destinationIbge) === Number(city.ibge))
    return (
      candidates.find(r => Number(r.originIbge) === Number(origin.ibge)) ||
      candidates.find(r => clean(r.origin) === clean(originUnits[origin.uf])) ||
      null
    )
  }

  const rows = destinations
    .map(destination => ({ ...destination, route: findRoute(destination) }))
    .sort(
      (a, b) =>
        (a.route?.leadTimeBusinessDays ?? 99) - (b.route?.leadTimeBusinessDays ?? 99) ||
        a.city.localeCompare(b.city, 'pt-BR'),
    )
  const leadTimes = rows.map(row => row.route?.leadTimeBusinessDays).filter(days => days != null)
  const withoutLead = rows.length - leadTimes.length
  const minLead = leadTimes.length ? Math.min(...leadTimes) : null
  const maxLead = leadTimes.length ? Math.max(...leadTimes) : null

  const pendingLabel = routeStatus === 'loading' ? 'Carregando…' : routeStatus === 'error' ? 'Indisponível' : 'Sob consulta'

  const chooseOrigin = city => {
    setOrigin(city)
    setOriginQuery('')
    setStatus('')
    window.setTimeout(() => destInputRef.current?.focus(), 0)
  }

  const submitOrigin = event => {
    event.preventDefault()
    const query = originQuery.trim()
    if (!query) return
    if (/^\d/.test(query)) {
      const found = findByCep(query)
      if (found) chooseOrigin({ ...found.city, cep: found.cep })
      else setStatus('Este CEP não está na cobertura pública da Bomfim. Confira os números ou escolha uma cidade.')
      return
    }
    const city = findByName(query)
    if (city) chooseOrigin(city)
    else setStatus(originMatches.length ? 'Escolha uma das cidades abaixo.' : 'Cidade não encontrada na cobertura da Bomfim.')
  }

  const addDestinations = text => {
    const tokens = tokenize(text)
    if (!tokens.length) return
    const next = new Map(destinations.map(destination => [destination.ibge, destination]))
    const missing = []
    let added = 0
    tokens.forEach(token => {
      const byCep = /^\d/.test(token) ? findByCep(token) : null
      const city = byCep?.city || (!/^\d/.test(token) ? findByName(token) : null)
      if (!city) {
        missing.push(/^\d/.test(token) ? cepMask(token) : token)
        return
      }
      const current = next.get(city.ibge)
      const ceps = byCep && !current?.ceps.includes(byCep.cep) ? [...(current?.ceps || []), byCep.cep] : current?.ceps || []
      if (!current) added += 1
      next.set(city.ibge, { ...city, ceps })
    })
    setDestinations([...next.values()])
    setNotFound(previous => [...new Set([...previous, ...missing])])
    setDestQuery('')
    const parts = []
    if (added) parts.push(`${added} ${added === 1 ? 'destino adicionado' : 'destinos adicionados'}`)
    if (!added && !missing.length) parts.push('Esses destinos já estão na lista')
    if (missing.length) parts.push(`${missing.length} não ${missing.length === 1 ? 'encontrado' : 'encontrados'} na cobertura`)
    setStatus(`${parts.join(' · ')}.`)
  }

  const submitDestinations = event => {
    event.preventDefault()
    addDestinations(destQuery)
  }

  const removeDestination = ibge => setDestinations(previous => previous.filter(destination => destination.ibge !== ibge))

  const clearList = () => {
    setDestinations([])
    setNotFound([])
    setStatus('')
    destInputRef.current?.focus()
  }

  const changeOrigin = () => {
    setOrigin(null)
    setStatus('')
    window.setTimeout(() => originInputRef.current?.focus(), 0)
  }

  const downloadCsv = () => {
    const originLabel = `${origin.city} - ${origin.uf}`
    const header = ['Origem', 'Destino', 'UF', 'CEPs informados', 'Distância (km)', 'Prazo médio (dias úteis)']
    const lines = rows.map(row => [originLabel, row.city, row.uf, row.ceps.join(' '), row.route?.distanceKm ?? '', row.route?.leadTimeBusinessDays ?? 'Sob consulta'])
    notFound.forEach(token => lines.push([originLabel, token, '', '', '', 'Fora da cobertura pública']))
    const csv = `\uFEFF${[header, ...lines].map(cols => cols.map(value => `"${String(value).replace(/"/g, '""')}"`).join(';')).join('\r\n')}`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'prazos-bomfim.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const originMatches =
    originQuery.length >= 2 && !/^\d/.test(originQuery)
      ? cities.filter(c => clean(`${c.city} ${c.uf}`).includes(clean(originQuery))).slice(0, 6)
      : []
  const destTyping = destQuery.trim()
  const destMatches =
    destTyping.length >= 2 && !/^\d/.test(destTyping) && !/[\n,;]/.test(destQuery)
      ? cities.filter(c => clean(`${c.city} ${c.uf}`).includes(clean(destTyping)) && !destinations.some(d => d.ibge === c.ibge)).slice(0, 6)
      : []

  const contactExtras = rows.map(row => ({
    origin: `${origin?.city} · ${origin?.uf}`,
    destination: `${row.city} · ${row.uf}${row.route?.leadTimeBusinessDays != null ? ` (${leadLabel(row.route.leadTimeBusinessDays)})` : ''}`,
  }))

  return (
    <main className="cep-planner" data-ui>
      <aside className="cep-planner__sidebar">
        <Link to="/rotas">
          <img className="logo-white" src="/assets/brand/bomfim-cargas.webp" alt="Bomfim Cargas" />
        </Link>
        <p>Rotas e prazos</p>
        <div className="cep-planner__help">
          <p>Consulte prazos médios de entrega a partir da sua origem.</p>
          <Link to="/comercial">Falar com a Bomfim →</Link>
        </div>
      </aside>

      <section className="cep-planner__workspace">
        <header>
          <h1 className="cep-planner__page-title">Consulte rotas e prazos</h1>
          <Link to="/rotas">Voltar ao site</Link>
        </header>

        <div className="cep-planner__content">
          {!origin ? (
            <section className="cep-planner__block" aria-labelledby="planner-origin-title">
              <h2 id="planner-origin-title">De onde sai sua carga?</h2>
              <form className="cep-planner__search" onSubmit={submitOrigin}>
                <label htmlFor="planner-origin" className="visually-hidden">
                  Cidade ou CEP de origem
                </label>
                <div>
                  <input
                    id="planner-origin"
                    ref={originInputRef}
                    value={originQuery}
                    autoComplete="off"
                    placeholder="Cidade ou CEP"
                    onChange={event => {
                      const value = event.target.value
                      setOriginQuery(/^\d/.test(value) ? cepMask(value) : value)
                      setStatus('')
                    }}
                  />
                  <Button type="submit" disabled={!originQuery.trim()}>
                    Continuar
                  </Button>
                </div>
              </form>
              {status && (
                <p className="cep-planner__status" role="status">
                  {status}
                </p>
              )}
              {originMatches.length > 0 && (
                <ul className="cep-planner__suggestions" aria-label="Cidades encontradas">
                  {originMatches.map(city => (
                    <li key={city.ibge}>
                      <button type="button" onClick={() => chooseOrigin(city)}>
                        <StateFlag uf={city.uf} />
                        {city.city} <span>· {city.uf}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!originQuery && (
                <div className="cep-planner__capitals">
                  <h3>Capitais</h3>
                  <div>
                    {capitals.map(city => (
                      <button key={city.ibge} type="button" onClick={() => chooseOrigin(city)}>
                        <span>
                          <StateFlag uf={city.uf} />
                          {city.city} <small>· {city.uf}</small>
                        </span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <>
              <div className="cep-planner__origin-summary">
                <p>
                  Saindo de{' '}
                  <strong>
                    <StateFlag uf={origin.uf} />
                    {origin.city} · {origin.uf}
                  </strong>
                </p>
                <button type="button" onClick={changeOrigin}>
                  Alterar
                </button>
              </div>

              <section className="cep-planner__block" aria-labelledby="planner-destinations-title">
                <h2 id="planner-destinations-title">Para onde você envia?</h2>
                <p className="cep-planner__hint">Digite uma cidade ou cole sua lista de cidades ou CEPs, uma por linha.</p>
                <form className="cep-planner__bulk" onSubmit={submitDestinations}>
                  <label htmlFor="planner-destinations" className="visually-hidden">
                    Cidades ou CEPs de destino
                  </label>
                  <textarea
                    id="planner-destinations"
                    ref={destInputRef}
                    rows={destQuery.includes('\n') ? 6 : 2}
                    value={destQuery}
                    autoComplete="off"
                    placeholder={'Ex.: Caruaru\nNatal - RN\n58010-000'}
                    onChange={event => {
                      setDestQuery(event.target.value)
                      setStatus('')
                    }}
                    onKeyDown={event => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        addDestinations(destQuery)
                      }
                    }}
                  />
                  <Button type="submit" disabled={!destTyping}>
                    Ver prazos
                  </Button>
                </form>
                {destMatches.length > 0 && (
                  <ul className="cep-planner__suggestions" aria-label="Cidades encontradas">
                    {destMatches.map(city => (
                      <li key={city.ibge}>
                        <button type="button" onClick={() => addDestinations(`${city.city} ${city.uf}`)}>
                          <StateFlag uf={city.uf} />
                          {city.city} <span>· {city.uf}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {status && (
                  <p className="cep-planner__status" role="status">
                    {status}
                  </p>
                )}
              </section>

              {rows.length > 0 && (
                <section className="cep-planner__block cep-planner__results" aria-labelledby="planner-results-title">
                  <div className="cep-planner__results-head">
                    <div>
                      <h2 id="planner-results-title">
                        {rows.length} {rows.length === 1 ? 'destino' : 'destinos'}
                      </h2>
                      <p>
                        {minLead != null && (minLead === maxLead ? `Prazo médio de ${leadLabel(minLead)}` : `Prazos de ${minLead} a ${leadLabel(maxLead)}`)}
                        {withoutLead > 0 && `${minLead != null ? ' · ' : ''}${withoutLead} sob consulta`}
                      </p>
                    </div>
                    <div className="cep-planner__results-actions">
                      <button type="button" onClick={downloadCsv}>
                        <Download size={16} aria-hidden="true" /> Baixar planilha
                      </button>
                      <button type="button" onClick={clearList}>
                        Limpar lista
                      </button>
                    </div>
                  </div>
                  <table className="cep-planner__table">
                    <thead>
                      <tr>
                        <th scope="col">Destino</th>
                        <th scope="col">Distância</th>
                        <th scope="col">Prazo médio</th>
                        <th scope="col">
                          <span className="visually-hidden">Remover</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(row => (
                        <tr key={row.ibge}>
                          <td>
                            <strong>
                              <StateFlag uf={row.uf} />
                              {row.city} · {row.uf}
                            </strong>
                            {row.ceps.length > 0 && <small>CEP {row.ceps.join(', ')}</small>}
                          </td>
                          <td>{row.route?.distanceKm != null ? `${row.route.distanceKm.toLocaleString('pt-BR')} km` : '—'}</td>
                          <td>{leadLabel(row.route?.leadTimeBusinessDays) || pendingLabel}</td>
                          <td>
                            <button type="button" onClick={() => removeDestination(row.ibge)} aria-label={`Remover ${row.city}`}>
                              <X size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {notFound.length > 0 && (
                    <p className="cep-planner__not-found">
                      <strong>Fora da cobertura pública:</strong> {notFound.join(', ')}. O comercial pode verificar esses destinos.
                    </p>
                  )}
                  <p className="cep-planner__footnote">Prazos médios em dias úteis, como referência da operação. Valores de frete são tratados com o comercial.</p>
                </section>
              )}

              {rows.length > 0 && (
                <section ref={ctaRef} className="cep-planner__block cep-planner__cta" aria-labelledby="planner-cta-title">
                  <h2 id="planner-cta-title">Leve essa lista para o comercial</h2>
                  <p>Enviamos seus destinos e prazos para a equipe Bomfim, que retorna com as condições para sua operação.</p>
                  <RouteContactForm
                    selectedRoutes={[]}
                    extras={contactExtras}
                    hidePlanSummary
                    extraMessage={notFound.length ? `Destinos fora da cobertura pública: ${notFound.join(', ')}` : ''}
                  />
                </section>
              )}
            </>
          )}
        </div>

        {rows.length > 0 && (
          <footer className="cep-planner__mobile-bar">
            <span>
              {rows.length} {rows.length === 1 ? 'destino' : 'destinos'}
            </span>
            <Button onClick={() => ctaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              Falar com o comercial
            </Button>
          </footer>
        )}
      </section>
    </main>
  )
}
