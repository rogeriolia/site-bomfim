-- Bomfim analytics + site tables (MySQL 8+, database e.g. bomfim_v2)
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS bomfim_sessions (
    session_id CHAR(36) PRIMARY KEY,
    first_path TEXT NOT NULL,
    last_path TEXT NOT NULL,
    referrer_host TEXT NULL,
    utm JSON NOT NULL DEFAULT (JSON_OBJECT()),
    first_seen DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    last_seen DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    max_scroll SMALLINT NOT NULL DEFAULT 0
);
CREATE INDEX bomfim_sessions_active_idx ON bomfim_sessions (last_seen DESC);

CREATE TABLE IF NOT EXISTS bomfim_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id CHAR(36) NULL,
    page_path TEXT NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    x DOUBLE NULL,
    y DOUBLE NULL,
    payload JSON NOT NULL DEFAULT (JSON_OBJECT()),
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_events_session FOREIGN KEY (session_id) REFERENCES bomfim_sessions (session_id) ON DELETE SET NULL
);
CREATE INDEX bomfim_events_page_type_time_idx ON bomfim_events (page_path(191), event_type, created_at DESC);
CREATE INDEX bomfim_events_session_time_idx ON bomfim_events (session_id, created_at DESC);

CREATE TABLE IF NOT EXISTS bomfim_coverage_base (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    city VARCHAR(255) NOT NULL,
    uf CHAR(2) NOT NULL,
    cep_from CHAR(8) NOT NULL,
    cep_to CHAR(8) NOT NULL,
    ibge INT NOT NULL,
    unit_code VARCHAR(64) NOT NULL,
    commercial_hub VARCHAR(255) NULL,
    area VARCHAR(255) NULL,
    availability VARCHAR(32) NOT NULL,
    CONSTRAINT bomfim_coverage_avail CHECK (availability IN ('standard', 'exception')),
    UNIQUE KEY bomfim_coverage_unique (city(100), uf, cep_from, cep_to, unit_code)
);
CREATE INDEX bomfim_coverage_city_idx ON bomfim_coverage_base (uf, city(100));
CREATE INDEX bomfim_coverage_cep_idx ON bomfim_coverage_base (cep_from, cep_to);

CREATE TABLE IF NOT EXISTS bomfim_coverage_checks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id CHAR(36) NULL,
    page_path TEXT NOT NULL,
    query_type VARCHAR(16) NOT NULL,
    query_value VARCHAR(255) NOT NULL,
    uf CHAR(2) NULL,
    coverage_status VARCHAR(32) NOT NULL,
    unit_codes JSON NOT NULL DEFAULT (JSON_ARRAY()),
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_coverage_checks_session FOREIGN KEY (session_id) REFERENCES bomfim_sessions (session_id) ON DELETE SET NULL,
    CONSTRAINT bomfim_coverage_checks_type CHECK (query_type IN ('cep', 'city')),
    CONSTRAINT bomfim_coverage_checks_status CHECK (coverage_status IN ('covered', 'conditional', 'not_covered', 'invalid'))
);
CREATE INDEX bomfim_coverage_checks_time_idx ON bomfim_coverage_checks (created_at DESC, coverage_status);

CREATE TABLE IF NOT EXISTS bomfim_leads (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    request_id CHAR(36) NULL,
    session_id CHAR(36) NULL,
    page_path TEXT NOT NULL,
    kind VARCHAR(40) NOT NULL,
    name VARCHAR(120) NOT NULL,
    company VARCHAR(160) NOT NULL,
    phone VARCHAR(40) NOT NULL,
    email VARCHAR(190) NULL,
    origin VARCHAR(180) NULL,
    origin_cep CHAR(8) NULL,
    destination VARCHAR(180) NULL,
    destination_cep CHAR(8) NULL,
    test_mode TINYINT(1) NOT NULL DEFAULT 0,
    details JSON NOT NULL DEFAULT (JSON_OBJECT()),
    utm JSON NOT NULL DEFAULT (JSON_OBJECT()),
    page_url TEXT NULL,
    referrer TEXT NULL,
    notification_status VARCHAR(16) NOT NULL DEFAULT 'pending',
    client_receipt_status VARCHAR(16) NOT NULL DEFAULT 'skipped',
    pipeline_status VARCHAR(32) NOT NULL DEFAULT 'novo',
    has_demand TINYINT(1) NULL,
    indicated_unit_code VARCHAR(80) NULL,
    contract_potential_brl INT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    UNIQUE KEY bomfim_leads_request_id (request_id),
    CONSTRAINT fk_leads_session FOREIGN KEY (session_id) REFERENCES bomfim_sessions (session_id) ON DELETE SET NULL,
    CONSTRAINT bomfim_leads_kind CHECK (kind IN ('cotacao', 'embarques-frequentes', 'comercial')),
    CONSTRAINT bomfim_leads_notify CHECK (notification_status IN ('pending', 'sent', 'failed')),
    CONSTRAINT bomfim_leads_receipt CHECK (client_receipt_status IN ('pending', 'sent', 'failed', 'skipped')),
    CONSTRAINT bomfim_leads_pipeline CHECK (pipeline_status IN ('novo', 'tentativa_contato', 'enviado_comercial', 'nao_qualificado')),
    CONSTRAINT bomfim_leads_contract_potential CHECK (contract_potential_brl IS NULL OR (contract_potential_brl >= 0 AND contract_potential_brl <= 200000))
);
CREATE INDEX bomfim_leads_time_kind_idx ON bomfim_leads (created_at DESC, kind);
CREATE INDEX bomfim_leads_session_idx ON bomfim_leads (session_id, created_at DESC);
CREATE INDEX bomfim_leads_pipeline_idx ON bomfim_leads (pipeline_status, created_at DESC);

CREATE TABLE IF NOT EXISTS bomfim_lead_status_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    lead_id BIGINT NOT NULL,
    status VARCHAR(32) NOT NULL,
    changed_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_lead_history FOREIGN KEY (lead_id) REFERENCES bomfim_leads (id) ON DELETE CASCADE,
    CONSTRAINT bomfim_lead_hist_status CHECK (status IN ('novo', 'tentativa_contato', 'enviado_comercial', 'nao_qualificado'))
);
CREATE INDEX bomfim_lead_status_history_lead_idx ON bomfim_lead_status_history (lead_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS gerente (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(190) NULL,
    telefone VARCHAR(40) NULL,
    cargo VARCHAR(120) NOT NULL DEFAULT 'Gerência da unidade',
    ativo TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
);

CREATE TABLE IF NOT EXISTS unidade (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(80) NOT NULL,
    nome VARCHAR(120) NOT NULL,
    estado VARCHAR(80) NOT NULL,
    uf CHAR(2) NOT NULL,
    endereco VARCHAR(500) NOT NULL,
    telefone VARCHAR(40) NOT NULL,
    imagem VARCHAR(120) NOT NULL,
    hub VARCHAR(120) NULL,
    ordem SMALLINT NOT NULL DEFAULT 0,
    ativo TINYINT(1) NOT NULL DEFAULT 1,
    gerente_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    UNIQUE KEY unidade_codigo_key (codigo),
    CONSTRAINT fk_unidade_gerente FOREIGN KEY (gerente_id) REFERENCES gerente (id) ON DELETE RESTRICT
);
CREATE INDEX unidade_uf_idx ON unidade (uf);
CREATE INDEX unidade_gerente_id_idx ON unidade (gerente_id);
CREATE INDEX unidade_ativo_ordem_idx ON unidade (ativo, ordem);

SET FOREIGN_KEY_CHECKS = 1;