-- Lead pipeline status and status-change history (bomfim_analytics)
ALTER TABLE bomfim_leads
  ADD COLUMN IF NOT EXISTS pipeline_status TEXT NOT NULL DEFAULT 'novo'
    CHECK (pipeline_status IN ('novo', 'contato_feito', 'reuniao_marcada', 'cliente'));

CREATE INDEX IF NOT EXISTS bomfim_leads_pipeline_idx ON bomfim_leads(pipeline_status, created_at DESC);

CREATE TABLE IF NOT EXISTS bomfim_lead_status_history (
    id BIGSERIAL PRIMARY KEY,
    lead_id BIGINT NOT NULL REFERENCES bomfim_leads(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('novo', 'contato_feito', 'reuniao_marcada', 'cliente')),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS bomfim_lead_status_history_lead_idx ON bomfim_lead_status_history(lead_id, changed_at DESC);

-- Backfill existing leads: one history row at inclusion time
INSERT INTO bomfim_lead_status_history (lead_id, status, changed_at)
SELECT id, COALESCE(pipeline_status, 'novo'), created_at
FROM bomfim_leads
WHERE NOT EXISTS (
  SELECT 1 FROM bomfim_lead_status_history h WHERE h.lead_id = bomfim_leads.id
);