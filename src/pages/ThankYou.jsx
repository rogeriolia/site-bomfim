import { ArrowRight, Check, MessageCircle, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

const messages = {
  contato: ['Obrigado por conversar com a Bomfim.', 'Você deu o primeiro passo para planejar seus próximos embarques.'],
  comercial: ['Recebemos sua solicitação.', 'A equipe comercial vai analisar o contexto da sua operação e retornar pelo contato informado.'],
  'embarques-frequentes': ['Vamos avaliar sua rotina.', 'Recebemos os dados dos seus embarques frequentes. O time comercial dará sequência pelo contato informado.'],
  cotacao: ['Recebemos seu pedido de cotação.', 'A equipe Bomfim vai continuar a conversa pelo contato informado.'],
  coleta: ['Seu próximo embarque começa aqui.', 'Obrigado por organizar as informações da coleta.'],
  rotas: ['Boas rotas começam com um bom planejamento.', 'Obrigado por reunir seus destinos e preparar seu contato.'],
  conteudos: ['Que bom ter você por perto.', 'Mercado, gestão e logística fazem parte dessa conversa.'],
  denuncia: ['Etapa de revisão concluída.', 'Este espaço foi preparado para tratar relatos com atenção e respeito.'],
}

export default function ThankYouPage() {
  const { kind } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const message = messages[kind]
  const whatsappMessages = {
    cotacao: 'Olá! Acabei de pedir uma cotação pelo site e gostaria de continuar a conversa.',
    'embarques-frequentes': 'Olá! Acabei de pedir contato sobre meus embarques frequentes.',
    comercial: 'Olá! Acabei de pedir contato da equipe comercial pelo site.',
  }
  const whatsappMessage = whatsappMessages[kind]
  const goHome = () => navigate('/', { replace: true, state: { thankYouReturn: true } })
  if (!message) return <main className="thank-you"><h1>Página não encontrada</h1><Link to="/">Voltar ao início</Link></main>
  return <main className="thank-you thank-you--confirmed">
    <Link to="/" className="thank-you__brand" aria-label="Bomfim Cargas — início"><img src="/assets/brand/bomfim-cargas.webp" alt="Bomfim Cargas" /></Link>
    <div className="thank-you__content">
      <span className="thank-you__check" aria-hidden="true">{kind === 'denuncia' ? <ShieldCheck size={32} /> : <Check size={36} strokeWidth={2.5} />}</span>
      <h1 className="heading">{message[0]}</h1>
      <p className="thank-you__description">{message[1]}</p>
      {location.state?.demo && <p className="thank-you__demo">Modo de demonstração: os dados não foram enviados.</p>}
      <button type="button" onClick={goHome} className="thank-you__home">Voltar ao início <ArrowRight size={18} aria-hidden="true" /></button>
      {whatsappMessage && <a className="thank-you__contact" href={`https://wa.me/558003388700?text=${encodeURIComponent(whatsappMessage)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true" /> Se preferir, fale pelo WhatsApp · 0800 338 8700</a>}
      <p className="thank-you__countdown">Você pode fechar esta página ou guardar esta confirmação.</p>
    </div>
  </main>
}