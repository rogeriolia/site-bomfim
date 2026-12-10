-- Unidades Bomfim + gerentes (MySQL). Idempotente: só insere se unidade estiver vazia.
-- Uso: bash scripts/server/ensure-mysql-seed.sh

INSERT INTO gerente (nome, email, cargo)
SELECT nome, email, cargo
FROM (
    SELECT 'Ednei Malvar' AS nome, 'ednei.malvar@bomfimcargas.com.br' AS email, 'Gerência da unidade' AS cargo
    UNION ALL SELECT 'Tiago Dias', 'tiago.dias@bomfimcargas.com.br', 'Gerência da unidade'
    UNION ALL SELECT 'Silvia Buarque', 'silvia.buarque@bomfimcargas.com.br', 'Gerência da unidade'
    UNION ALL SELECT 'Marcelo Medeiros', 'maceio@bomfimcargas.com.br', 'Gerência da unidade'
    UNION ALL SELECT 'Sergio Costa', 'fortaleza@bomfimcargas.com.br', 'Gerência da unidade'
    UNION ALL SELECT 'Vanilson Paiva', 'aracaju@bomfimcargas.com.br', 'Gerência da unidade'
) AS seed_gerentes
WHERE NOT EXISTS (SELECT 1 FROM unidade LIMIT 1);

INSERT INTO unidade (
    codigo, nome, estado, uf, endereco, telefone, imagem, hub, ordem, gerente_id
)
SELECT
    v.codigo,
    v.nome,
    v.estado,
    v.uf,
    v.endereco,
    v.telefone,
    v.imagem,
    v.hub,
    v.ordem,
    g.id
FROM (
    SELECT
        'recife' AS codigo,
        'Recife (Matriz)' AS nome,
        'Pernambuco' AS estado,
        'PE' AS uf,
        'Rua República Eslovaca, 1271 — Galpões B1 e B2, Muribeca, Jaboatão dos Guararapes/PE · CEP 54350-195' AS endereco,
        '(81) 3338-8700' AS telefone,
        'recife.webp' AS imagem,
        'Jaboatão dos Guarapes' AS hub,
        0 AS ordem,
        'ednei.malvar@bomfimcargas.com.br' AS gerente_email
    UNION ALL SELECT
        'joao-pessoa', 'João Pessoa', 'Paraíba', 'PB',
        'Rua Maria Presotto Pucci, 600 — Galpão P, Distrito Industrial, João Pessoa/PB · CEP 58082-011',
        '(83) 3233-1684', 'joao-pessoa.webp', 'João Pessoa', 1, 'tiago.dias@bomfimcargas.com.br'
    UNION ALL SELECT
        'feira-de-santana', 'Feira de Santana', 'Bahia', 'BA',
        'Av. Centro das Indústrias, BR-324, Condomínio Grid FSA, Galpão 15A, CIS, Feira de Santana/BA · CEP 41290-550',
        '(75) 3604-1500', 'feira-de-santana.webp', 'Feira de Santana', 2, 'silvia.buarque@bomfimcargas.com.br'
    UNION ALL SELECT
        'salvador', 'Salvador', 'Bahia', 'BA',
        'Via Periférica Waldyr Beira, 4818, CIA Sul, Simões Filho/BA · CEP 43720-695',
        '(71) 3234-8600', 'salvador.webp', 'Simões Filho', 3, 'silvia.buarque@bomfimcargas.com.br'
    UNION ALL SELECT
        'maceio', 'Maceió', 'Alagoas', 'AL',
        'Rua João José Pereira Filho, 10 — Galpão 10, QD 2 Lote 1, Tabuleiro dos Martins, Maceió/AL · CEP 57081-000',
        '(82) 3221-6930', 'maceio.webp', 'Maceió', 4, 'maceio@bomfimcargas.com.br'
    UNION ALL SELECT
        'natal', 'Natal', 'Rio Grande do Norte', 'RN',
        'Rua Alcides Jerônimo Freire, s/n — Parque de Exposições, Parnamirim/RN · CEP 59146-470',
        '(84) 3643-3369', 'natal.webp', 'Parnamirim', 5, 'tiago.dias@bomfimcargas.com.br'
    UNION ALL SELECT
        'fortaleza', 'Fortaleza', 'Ceará', 'CE',
        'Rodovia BR-116, 7765, km 16 — Galpão 01, Santo Antônio, Eusébio/CE · CEP 61760-000',
        '(85) 2130-1630', 'fortaleza.webp', 'Eusébio', 6, 'fortaleza@bomfimcargas.com.br'
    UNION ALL SELECT
        'aracaju', 'Aracaju', 'Sergipe', 'SE',
        'Rua Paraíba, 240, Siqueira Campos, Aracaju/SE · CEP 49085-510',
        '(79) 3218-9900', 'aracaju.webp', 'Aracaju', 7, 'aracaju@bomfimcargas.com.br'
) AS v
JOIN gerente g ON LOWER(g.email) = LOWER(v.gerente_email)
WHERE NOT EXISTS (SELECT 1 FROM unidade LIMIT 1);