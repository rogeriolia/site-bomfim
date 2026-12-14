export default function AdminDatabaseStatus({ databases }) {
  if (!databases?.length) return null

  return (
    <details className="site-admin__db-status">
      <summary className="site-admin__db-summary">Conexão com banco</summary>
      <ul className="site-admin__db-list">
        {databases.map(db => (
          <li key={db.key} className={db.connected ? 'is-ok' : 'is-warn'}>
            <span className="site-admin__db-dot" aria-hidden="true" />
            <div className="site-admin__db-copy">
              <strong>{db.displayName || db.purpose || db.name}</strong>
              <span className="site-admin__muted">
                {db.connected
                  ? db.recordCount != null
                    ? `${db.recordCount} ${db.recordLabel}`
                    : db.purpose
                  : db.configured
                    ? 'Sem conexão'
                    : 'Não configurado'}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </details>
  )
}