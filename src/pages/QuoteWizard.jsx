import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, MapPin, ShieldCheck } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import ConversionLayout from '../components/ConversionLayout.jsx'
import QuoteClientGate, { QuoteClientPortal } from '../components/QuoteClientGate.jsx'
import RouteRegionPicker from '../components/RouteRegionPicker.jsx'
import { Button, Field } from '../components/UI.jsx'
import { forgetContactMemory, readContactMemory, rememberContactField } from '../utils/contactMemory.js'
import { analyticsSessionId, buildLeadAttribution } from '../utils/leadAttribution.js'
import { submitSiteLead } from '../utils/submitSiteLead.js'

const ROUTE_STEPS = ['Origem', 'Destino', 'Contato']
const PUBLIC_UFS = ['AL', 'BA', 'CE', 'PB', 'PE', 'RN', 'SE']

export default function QuoteWizard() {
  const [searchParams] = useSearchParams()
  const testMode = searchParams.get('mod_test') === 'true'
  const [clientPath, setClientPath] = useState(null)
  const [step, setStep] = useState(0)
  const [origin, setOrigin] = useState({})
  const [destination, setDestination] = useState({})
  const [originOutside, setOriginOutside] = useState({ city: '', uf: '', cep: '', note: '' })
  const [phone, setPhone] = useState(() => (testMode ? '(81) 99999-9999' : readContactMemory().phone || ''))
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const navigate = useNavigate()
  const prettyCity = value =>
    String(value || '')
      .toLocaleLowerCase('pt-BR')
      .replace(/(^|[\s'-])\p{L}/gu, letter => letter.toLocaleUpperCase('pt-BR'))

  const inWizard = clientPath === 'new'
  const formTitle =
    clientPath === null
      ? 'Você já é cliente da Bomfim?'
      : clientPath === 'existing'
        ? 'Área do Cliente'
        : ROUTE_STEPS[step]
  const formNote =
    clientPath === null
      ? 'Escolha uma opção para continuar.'
      : clientPath === 'existing'
        ? 'Cotações para clientes ativos são feitas no portal.'
        : step === 0
          ? 'Informe a unidade de origem — cidade ou CEP onde a carga será coletada.'
          : step === 1
            ? 'Agora escolha o destino (opcional).'
            : 'Deixe um contato para a equipe continuar.'

  useEffect(() => {
    if (!inWizard) return
    document.querySelector('.quote-wizard__progress [aria-current="step"]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [step, inWizard])

  const trackStep = label => {
    try {
      const consent = JSON.parse(localStorage.getItem('bomfim:consent:v2') || 'null')
      const sessionId = sessionStorage.getItem('bomfim:analytics-session')
      if (consent?.version === 2 && consent.analytics === true && sessionId) {
        fetch(`${import.meta.env.BASE_URL}api/telemetry.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'form_step',
            path: window.location.pathname,
            sessionId,
            payload: { step: label },
          }),
          keepalive: true,
        }).catch(() => {})
      }
    } catch {
      /* analytics optional */
    }
  }

  const moveTo = nextStep => {
    if (nextStep === step) return
    trackStep(ROUTE_STEPS[nextStep])
    setStep(nextStep)
  }

  const originUncovered = origin.availability === 'not_covered'
  const originLabel = () => {
    if (originOutside.city && originOutside.uf) {
      return `${prettyCity(originOutside.city)} · ${originOutside.uf}${originOutside.cep ? ` (CEP ${originOutside.cep})` : ''}`
    }
    if (origin.city) return `${prettyCity(origin.city)} · ${origin.uf}`
    return ''
  }

  const updatePhone = event => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 11)
    const formatted =
      digits.length < 3
        ? digits
          ? `(${digits}`
          : ''
        : `(${digits.slice(0, 2)}) ${digits.slice(2, digits.length > 10 ? 7 : 6)}${digits.length > 6 ? `-${digits.slice(digits.length > 10 ? 7 : 6)}` : ''}`
    setPhone(formatted)
    rememberContactField('phone', formatted)
  }

  const handleOriginChange = value => {
    setOrigin(value)
    if (value.availability !== 'not_covered') setOriginOutside({ city: '', uf: '', cep: '', note: '' })
  }

  const next = () => {
    if (originUncovered && originOutside.city.trim() && originOutside.uf) {
      moveTo(1)
      return
    }
    moveTo(step === 0 ? (origin.city ? 1 : 2) : 2)
  }

  const buildMessage = () => {
    if (originOutside.city?.trim() && originOutside.uf) {
      const parts = [
        'Demanda fora da área atendida (origem).',
        `Localidade informada: ${prettyCity(originOutside.city)} · ${originOutside.uf}.`,
      ]
      if (originOutside.cep) parts.push(`CEP: ${originOutside.cep}.`)
      if (originOutside.note?.trim()) parts.push(`Observação: ${originOutside.note.trim()}.`)
      parts.push('Detalhes de carga e endereços completos serão definidos com atendimento.')
      return parts.join(' ')
    }
    return 'Pedido de cotação inicial. Detalhes de carga, medidas, pagador e endereços completos serão definidos com atendimento.'
  }

  const submit = async event => {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setSubmitting(true)
    setSubmitError('')
    const form = new FormData(event.currentTarget)
    const formEntries = Object.fromEntries(form.entries())
    const outside = originOutside.city?.trim() && originOutside.uf
    const payload = {
      ...formEntries,
      ...buildLeadAttribution(formEntries),
      kind: 'cotacao',
      demandType: outside ? 'fora_cobertura' : undefined,
      name: form.get('name'),
      company: form.get('company'),
      phone,
      email: form.get('email') || '',
      origin: outside ? originLabel() : origin.city ? `${prettyCity(origin.city)} · ${origin.uf}` : '',
      destination: destination.city ? `${prettyCity(destination.city)} · ${destination.uf}` : '',
      originCep: outside ? originOutside.cep || origin.cep || '' : origin.cep || '',
      destinationCep: destination.cep || '',
      message: buildMessage(),
      testMode,
      requestId: crypto.randomUUID(),
      sessionId: analyticsSessionId(),
    }
    try {
      await submitSiteLead(payload)
      event.currentTarget.reset()
      setPhone(testMode ? '(81) 99999-9999' : '')
      setOrigin({})
      setDestination({})
      setOriginOutside({ city: '', uf: '', cep: '', note: '' })
      setStep(0)
      setClientPath('new')
      forgetContactMemory()
      navigate('/obrigado/cotacao', { state: { demo: false } })
    } catch (error) {
      setSubmitError(error.message || 'Falha de conexão. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  const layoutTitle = clientPath === null ? 'Cotação para sua empresa.' : 'Vamos começar pela origem.'
  const layoutBody =
    clientPath === null
      ? 'Responda se já embarca com a Bomfim para ir ao canal certo.'
      : 'A unidade de origem define cobertura e atendimento do trecho.'

  return (
    <ConversionLayout
      eyebrow="Solicitar cotação"
      title={layoutTitle}
      body={layoutBody}
      image="/assets/visuals-2026/18-hero-corredor-cabine-branca.webp"
      formTitle={formTitle}
      formNote={formNote}
      points={[{ icon: 'routes', title: 'Rede no Nordeste', text: 'Origem com unidade Bomfim na região.' }]}
      className="conversion-page--quote conversion-page--dedicated conversion-page--quote-wizard"
    >
      {clientPath === null && (
        <QuoteClientGate
          variant="cotacao"
          onExistingClient={() => {
            trackStep('Cliente existente')
            setClientPath('existing')
          }}
          onNewClient={() => {
            trackStep('Novo cliente')
            setClientPath('new')
          }}
        />
      )}
      {clientPath === 'existing' && <QuoteClientPortal variant="cotacao" onBack={() => setClientPath(null)} />}
      {inWizard && (
        <form
          className="conversion-form quote-wizard"
          onSubmit={step === 2 ? submit : event => { event.preventDefault(); next() }}
        >
          <div className="quote-wizard__topline">
            <div className="quote-wizard__progress" aria-label="Etapas da cotação">
              {ROUTE_STEPS.map((title, index) => (
                <span
                  key={title}
                  className={index <= step ? 'is-active' : ''}
                  aria-current={index === step ? 'step' : undefined}
                >
                  <b>{index + 1}</b>
                  <em>{title}</em>
                </span>
              ))}
            </div>
          </div>
          {step === 0 && (
            <div className="quote-wizard__route-step quote-wizard__route-step--origin">
              <RouteRegionPicker prefix="origin" selection={origin} onChange={handleOriginChange} testMode={testMode} emphasizeOrigin />
              {originUncovered && (
                <fieldset className="quote-wizard__outside-coverage">
                  <legend>Minha origem ainda não está na lista</legend>
                  <p className="quote-wizard__outside-hint">
                    Informe sua localidade para registrarmos a demanda. A equipe avalia alternativas com você.
                  </p>
                  <Field
                    id="origin-outside-city"
                    name="originOutsideCity"
                    label="Cidade"
                    required
                    value={originOutside.city}
                    onChange={event => setOriginOutside(current => ({ ...current, city: event.target.value }))}
                    placeholder="Nome da cidade"
                  />
                  <label className="field-label" htmlFor="origin-outside-uf">
                    Estado
                  </label>
                  <select
                    className="field"
                    id="origin-outside-uf"
                    required
                    value={originOutside.uf}
                    onChange={event => setOriginOutside(current => ({ ...current, uf: event.target.value }))}
                  >
                    <option value="">UF</option>
                    {PUBLIC_UFS.map(uf => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                  <Field
                    id="origin-outside-cep"
                    name="originOutsideCep"
                    label="CEP (opcional)"
                    value={originOutside.cep}
                    onChange={event =>
                      setOriginOutside(current => ({
                        ...current,
                        cep: event.target.value.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
                      }))
                    }
                    placeholder="00000-000"
                    inputMode="numeric"
                  />
                  <label className="field-label" htmlFor="origin-outside-note">
                    Observação (opcional)
                  </label>
                  <textarea
                    className="field"
                    id="origin-outside-note"
                    rows={3}
                    value={originOutside.note}
                    onChange={event => setOriginOutside(current => ({ ...current, note: event.target.value }))}
                    placeholder="Ex.: região metropolitana, ponto de referência"
                  />
                </fieldset>
              )}
              <div className="quote-wizard__route-note">
                <ShieldCheck size={17} aria-hidden="true" />
                <span>A origem define a unidade Bomfim que atende o embarque.</span>
              </div>
              <button type="button" className="quote-wizard__skip-route" onClick={() => moveTo(2)}>
                Prefiro informar a rota depois <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
          {step === 1 && (
            <div className="quote-wizard__route-step">
              {(origin.city || originLabel()) && (
                <div className="quote-wizard__route-summary">
                  <MapPin size={18} aria-hidden="true" />
                  <span>Origem: {originLabel() || `${prettyCity(origin.city)} · ${origin.uf}`}</span>
                  <button type="button" onClick={() => moveTo(0)}>
                    Editar
                  </button>
                </div>
              )}
              <RouteRegionPicker prefix="destination" selection={destination} onChange={setDestination} testMode={testMode} />
              <div className="quote-wizard__route-note">
                <ShieldCheck size={17} aria-hidden="true" />
                <span>Você pode deixar o destino para conversar com a equipe.</span>
              </div>
              <button type="button" className="quote-wizard__skip-route" onClick={() => moveTo(2)}>
                Prefiro informar depois <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
          {step === 2 && (
            <div className="quote-wizard__contact-step">
              {(origin.city || destination.city || originLabel()) && (
                <div className="quote-wizard__route-summary">
                  <MapPin size={18} aria-hidden="true" />
                  <span>
                    {originLabel() || (origin.city ? `${prettyCity(origin.city)} · ${origin.uf}` : 'Origem a definir')}{' '}
                    <b>→</b>{' '}
                    {destination.city ? `${prettyCity(destination.city)} · ${destination.uf}` : 'Destino a definir'}
                  </span>
                  <button type="button" onClick={() => moveTo(origin.city || originLabel() ? 1 : 0)}>
                    Editar rota
                  </button>
                </div>
              )}
              <Field
                id="quote-name"
                name="name"
                label="Seu nome"
                placeholder="Nome e sobrenome"
                required
                autoComplete="name"
                defaultValue={testMode ? 'Teste Bomfim' : readContactMemory().name || ''}
              />
              <Field
                id="quote-company"
                name="company"
                label="Empresa"
                placeholder="Nome da empresa"
                required
                autoComplete="organization"
                defaultValue={testMode ? 'Empresa de Teste' : readContactMemory().company || ''}
              />
              <Field
                id="quote-phone"
                name="phone"
                label="WhatsApp com DDD"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={updatePhone}
                pattern="\([0-9]{2}\) [0-9]{4,5}-[0-9]{4}"
                title="Informe um telefone com DDD"
                placeholder="(81) 99999-9999"
                required
              />
              <Field
                id="quote-email"
                name="email"
                label="E-mail"
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                defaultValue={testMode ? 'apolo+cliente@4lia.com.br' : readContactMemory().email || ''}
                placeholder="nome@empresa.com.br"
              />
              <label className="conversion-form__consent">
                <input type="checkbox" required defaultChecked={testMode} />
                <span>
                  Concordo com a <Link to="/privacidade">Política de Privacidade</Link>.
                </span>
              </label>
              {testMode && (
                <p className="conversion-form__test" role="status">
                  Teste ativo. A confirmação vai para o e-mail de teste e usa CEPs atendidos reais: Recife e João Pessoa.
                </p>
              )}
            </div>
          )}
          {submitError && (
            <p className="conversion-form__error" role="alert">
              {submitError}
            </p>
          )}
          <div className="quote-wizard__actions">
            <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (step === 0) setClientPath(null)
                  else moveTo(step === 2 ? (origin.city || originLabel() ? 1 : 0) : 0)
                }}
              >
                <ArrowLeft size={17} />
                Voltar
              </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Enviando…' : step === 2 ? 'Pedir cotação' : 'Continuar'} <ArrowRight size={17} />
            </Button>
          </div>
          <p className="conversion-form__disclaimer">Sem CNPJ, medidas ou nota fiscal nesta etapa.</p>
        </form>
      )}
    </ConversionLayout>
  )
}