export const PIPELINE_COLUMNS = [
  { id: 'novo', label: 'Novo' },
  { id: 'contato_feito', label: 'Já entramos em contato' },
  { id: 'reuniao_marcada', label: 'Marcamos reunião' },
  { id: 'cliente', label: 'Nosso cliente' },
]

export const PIPELINE_LABEL = Object.fromEntries(
  PIPELINE_COLUMNS.map(col => [col.id, col.label]),
)

export const KIND_LABEL = {
  cotacao: 'Cotação',
  'embarques-frequentes': 'Embarques frequentes',
  comercial: 'Falar com comercial',
}

export function formatAdminDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}