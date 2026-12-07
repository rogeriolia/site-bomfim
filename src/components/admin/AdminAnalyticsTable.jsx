import { formatAdminDate } from '../../data/leadPipeline.js'

function formatCell(value) {
  if (value == null || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não'
  if (typeof value === 'object') {
    const text = JSON.stringify(value)
    return text.length > 120 ? `${text.slice(0, 117)}…` : text
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return formatAdminDate(value)
  }
  return String(value)
}

export default function AdminAnalyticsTable({ meta, loading }) {
  if (loading) {
    return <p className="site-admin__muted">Carregando tabela…</p>
  }

  if (!meta) {
    return <p className="site-admin__muted">Selecione uma tabela no menu.</p>
  }

  const { database, table, description, columns, rows, totalRows, limit } = meta

  return (
    <div className="site-admin__analytics-wrap">
      <p className="site-admin__analytics-intro">
        Banco <strong>{database}</strong> · tabela <code>{table}</code>
        {description ? ` — ${description}` : ''}
        {' '}
        <span className="site-admin__muted">
          (exibindo {rows.length} de {totalRows} registros, limite {limit})
        </span>
      </p>
      <section className="site-admin__table-wrap site-admin__table-wrap--compact" aria-label={table}>
        <table className="site-admin__table site-admin__table--analytics">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col} scope="col">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id ?? `${table}-${index}`}>
                {columns.map(col => (
                  <td key={col} title={typeof row[col] === 'object' ? JSON.stringify(row[col]) : undefined}>
                    {formatCell(row[col])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="site-admin__muted site-admin__empty">Nenhum registro nesta tabela.</p>
        )}
      </section>
    </div>
  )
}