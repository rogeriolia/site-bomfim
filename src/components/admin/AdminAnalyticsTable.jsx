import { formatAdminDate } from '../../data/leadPipeline.js'
import {
  analyticsColumnLabel,
  ANALYTICS_ATTRIBUTION_COLUMNS,
} from '../../data/adminAnalyticsColumns.js'
import { formatUtmSummary, leadSourceLabel } from '../../data/leadSources.js'

function formatCell(column, value, row) {
  if (column === 'utm_resumo') {
    const fromRow = value != null && value !== '' ? String(value) : null
    const fromUtm = formatUtmSummary(row?.utm)
    const text = fromRow || fromUtm
    return text || '—'
  }
  if (column === 'utm') {
    const summary = formatUtmSummary(value)
    if (summary) return summary
  }
  if (column === 'page_path' && value) {
    return leadSourceLabel(value)
  }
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
    return <p className="site-admin__muted">Selecione uma tabela no menu Dados.</p>
  }

  const {
    databaseLabel,
    table,
    tableLabel,
    description,
    columns,
    rows,
    totalRows,
    limit,
    attributionHint,
    attributedCount,
  } = meta

  const sourceLabel = databaseLabel || 'Dados'
  const tableTitle = tableLabel || table

  return (
    <div className="site-admin__analytics-wrap">
      <p className="site-admin__analytics-intro">
        <strong>{sourceLabel}</strong>
        {' · '}
        <span>{tableTitle}</span>
        {description ? ` — ${description}` : ''}
        {' '}
        <span className="site-admin__muted">
          (exibindo {rows.length} de {totalRows} registros, limite {limit}
          {attributedCount != null ? ` · ${attributedCount} com tag nesta página` : ''})
        </span>
      </p>
      {attributionHint && (
        <p className="site-admin__analytics-hint" role="note">
          {attributionHint}
        </p>
      )}
      <section className="site-admin__table-wrap site-admin__table-wrap--compact" aria-label={tableTitle}>
        <table className="site-admin__table site-admin__table--analytics">
          <thead>
            <tr>
              {columns.map(col => (
                <th
                  key={col}
                  scope="col"
                  className={ANALYTICS_ATTRIBUTION_COLUMNS.has(col) ? 'site-admin__th--attribution' : undefined}
                >
                  {analyticsColumnLabel(col)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id ?? `${table}-${index}`}>
                {columns.map(col => {
                  const raw = row[col]
                  const display = formatCell(col, raw, row)
                  const title =
                    col === 'page_url' && raw
                      ? String(raw)
                      : typeof raw === 'object' && raw != null
                        ? JSON.stringify(raw)
                        : undefined
                  return (
                    <td
                      key={col}
                      title={title}
                      className={ANALYTICS_ATTRIBUTION_COLUMNS.has(col) ? 'site-admin__td--attribution' : undefined}
                    >
                      {display}
                    </td>
                  )
                })}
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