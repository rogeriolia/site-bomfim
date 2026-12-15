import { ExternalLink } from 'lucide-react'
import { Button } from './UI.jsx'

export const CLIENT_PORTAL_URL = 'https://cliente.bomfimcargas.com.br/login'

const copy = {
  cotacao: {
    gateLead:
      'Clientes cadastrados fazem cotações na Área do Cliente. Se ainda não embarca com a Bomfim, siga no formulário abaixo.',
    portalLead:
      'Acesse a Área do Cliente para solicitar ou acompanhar cotações com os dados da sua empresa.',
  },
  coleta: {
    gateLead:
      'Clientes cadastrados agendam coletas na Área do Cliente. Se ainda não embarca com a Bomfim, siga no formulário abaixo.',
    portalLead:
      'Acesse a Área do Cliente para solicitar ou acompanhar coletas com os dados da sua empresa.',
  },
}

export default function QuoteClientGate({ onExistingClient, onNewClient, variant = 'cotacao' }) {
  const text = copy[variant] || copy.cotacao
  return (
    <div className="quote-client-gate">
      <p className="quote-client-gate__lead">{text.gateLead}</p>
      <div className="quote-client-gate__actions">
        <Button type="button" variant="outline" className="quote-client-gate__btn" onClick={onExistingClient}>
          Sim, já sou cliente
        </Button>
        <Button type="button" className="quote-client-gate__btn" onClick={onNewClient}>
          Não, ainda não sou cliente
        </Button>
      </div>
    </div>
  )
}

export function QuoteClientPortal({ onBack, variant = 'cotacao' }) {
  const text = copy[variant] || copy.cotacao
  return (
    <div className="quote-client-gate quote-client-gate--portal">
      <p className="quote-client-gate__lead">{text.portalLead}</p>
      <a
        href={CLIENT_PORTAL_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="quote-client-gate__portal-link"
      >
        Ir para a Área do Cliente <ExternalLink size={17} aria-hidden="true" />
      </a>
      <button type="button" className="quote-wizard__skip-route" onClick={onBack}>
        Voltar
      </button>
    </div>
  )
}