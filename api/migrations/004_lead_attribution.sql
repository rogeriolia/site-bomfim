-- URL completa e referrer no envio do lead (bomfim_analytics / PostgreSQL)

ALTER TABLE bomfim_leads
  ADD COLUMN IF NOT EXISTS page_url TEXT,
  ADD COLUMN IF NOT EXISTS referrer TEXT;