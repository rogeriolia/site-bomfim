/** Manifesto de formulários — manter alinhado a App.jsx e ALLOWED_PATHS no backend. */
export const UTM_TEST_QUERY = 'utm_source=admin_check&utm_campaign=cobertura'

export const LEAD_FORM_COVERAGE = [
  {
    path: '/contato',
    label: 'Contato geral',
    submitsLead: true,
    hasAttribution: true,
    component: 'ConversionPage',
  },
  {
    path: '/comercial',
    label: 'Falar com comercial',
    submitsLead: true,
    hasAttribution: true,
    component: 'ConversionPage',
  },
  {
    path: '/coleta',
    label: 'Solicitar coleta',
    submitsLead: true,
    hasAttribution: true,
    component: 'ConversionPage',
  },
  {
    path: '/cotacao',
    label: 'Cotação (wizard)',
    submitsLead: true,
    hasAttribution: true,
    component: 'QuoteWizard',
  },
  {
    path: '/lp/cotacao',
    label: 'LP · Cotação',
    submitsLead: true,
    hasAttribution: true,
    component: 'ConversionPage (dedicated)',
  },
  {
    path: '/lp/cotacao-completa',
    label: 'LP · Cotação completa',
    submitsLead: true,
    hasAttribution: true,
    component: 'QuoteWizard',
  },
  {
    path: '/lp/embarques-frequentes',
    label: 'LP · Embarques frequentes',
    submitsLead: true,
    hasAttribution: true,
    component: 'ConversionPage (dedicated)',
  },
  {
    path: '/lp/falar-comercial',
    label: 'LP · Falar com comercial',
    submitsLead: true,
    hasAttribution: true,
    component: 'ConversionPage (dedicated)',
  },
  {
    path: '/contato',
    label: 'Contato com rotas (planejador)',
    submitsLead: true,
    hasAttribution: true,
    component: 'RouteContactForm',
    note: 'Mesma API ao enviar destinos do planejador em /contato ou /comercial?rotas=…',
  },
  {
    path: '/canal-de-denuncias',
    label: 'Canal de denúncias',
    submitsLead: false,
    hasAttribution: false,
    component: 'ContactPage (protótipo)',
    note: 'Não integrado à API de leads',
  },
  {
    path: '/conteudos',
    label: 'Newsletter conteúdos',
    submitsLead: false,
    hasAttribution: false,
    component: 'Content (demo)',
    note: 'Demonstração — sem persistência',
  },
]

export function publicTestUrl(path) {
  const base = typeof window !== 'undefined' ? window.location.origin : 'https://bomfim-v2.4lia.com.br'
  const prefix = '/site-bomfim'
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${prefix}${normalized}?${UTM_TEST_QUERY}`
}