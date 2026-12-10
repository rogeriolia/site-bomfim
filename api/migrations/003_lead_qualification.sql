-- Lead qualification fields and new pipeline statuses (bomfim_analytics / PostgreSQL)

ALTER TABLE bomfim_leads
  ADD COLUMN IF NOT EXISTS has_demand BOOLEAN,
  ADD COLUMN IF NOT EXISTS indicated_unit_code TEXT,
  ADD COLUMN IF NOT EXISTS contract_potential_brl INTEGER;

UPDATE bomfim_leads SET pipeline_status = 'tentativa_contato' WHERE pipeline_status = 'contato_feito';
UPDATE bomfim_leads SET pipeline_status = 'enviado_comercial' WHERE pipeline_status IN ('reuniao_marcada', 'cliente');

UPDATE bomfim_lead_status_history SET status = 'tentativa_contato' WHERE status = 'contato_feito';
UPDATE bomfim_lead_status_history SET status = 'enviado_comercial' WHERE status IN ('reuniao_marcada', 'cliente');

ALTER TABLE bomfim_leads DROP CONSTRAINT IF EXISTS bomfim_leads_pipeline_status_check;
ALTER TABLE bomfim_leads DROP CONSTRAINT IF EXISTS bomfim_leads_pipeline_check;
ALTER TABLE bomfim_lead_status_history DROP CONSTRAINT IF EXISTS bomfim_lead_status_history_status_check;
ALTER TABLE bomfim_lead_status_history DROP CONSTRAINT IF EXISTS bomfim_lead_hist_status_check;

ALTER TABLE bomfim_leads
  ADD CONSTRAINT bomfim_leads_pipeline_status_check
    CHECK (pipeline_status IN ('novo', 'tentativa_contato', 'enviado_comercial', 'nao_qualificado'));

ALTER TABLE bomfim_lead_status_history
  ADD CONSTRAINT bomfim_lead_status_history_status_check
    CHECK (status IN ('novo', 'tentativa_contato', 'enviado_comercial', 'nao_qualificado'));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bomfim_leads_contract_potential_brl_check'
  ) THEN
    ALTER TABLE bomfim_leads
      ADD CONSTRAINT bomfim_leads_contract_potential_brl_check
        CHECK (contract_potential_brl IS NULL OR (contract_potential_brl >= 0 AND contract_potential_brl <= 200000));
  END IF;
END $$;