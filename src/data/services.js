const compactStep = (title, body) => [title, body]
const compactFaq = [
  ['A solução serve para qualquer operação?', 'Depende da carga, do trecho, do volume e das condições de atendimento. A equipe confirma o encaixe.'],
  ['O que levar para a primeira conversa?', 'Origem, destino, tipo de produto, volume, frequência e principal dificuldade.'],
  ['Posso combinar mais de uma solução?', 'Sim, quando a operação exige etapas integradas e há viabilidade operacional.'],
]

const additionalServices = [
  ['paletizacao', 'Paletização', 'Carga estável para manuseio e conferência.', 'Quando paletizar reduz avarias e acelera docas.', 'Descreva embalagem, peso e etapas de movimentação.', ['Tipo de mercadoria e embalagem', 'Peso e dimensões', 'Etapas de movimentação'], '/assets/visuals-2026/11-armazenagem.webp'],
  ['armazenagem', 'Armazenagem', 'Estoque entre origem e distribuição.', 'Para quem precisa de passagem ou consolidação com controle.', 'Informe perfil do produto, tempo de permanência e fluxo de saída.', ['Perfil da carga', 'Volume e sazonalidade', 'Tempo de permanência'], '/assets/visuals-2026/11-armazenagem.webp'],
  ['cross-docking', 'Cross docking', 'Recebimento e expedição sem estoque longo.', 'Quando a carga precisa seguir rápido para vários destinos.', 'Alinhe janelas, destinos e regras de conferência.', ['Janelas de recebimento', 'Destinos e frequência', 'Conferência na saída'], '/assets/visuals-2026/07-carregamento.webp'],
  ['agendamentos', 'Agendamentos', 'Janelas de coleta e entrega alinhadas.', 'Para destinatários com horário, doca ou procedimento fixo.', 'Informe janela real, contato e restrições de acesso.', ['Janela de recebimento', 'Contato no local', 'Restrições de veículo'], '/assets/visuals-2026/15-equipe.webp'],
  ['e-commerce', 'E-commerce', 'Distribuição com escala para pedidos online.', 'Quando volume e regiões pressionam expedição e atendimento.', 'Traga origem, regiões, picos e necessidade de comprovante.', ['Origem e regiões', 'Volume e picos', 'Rastreio e comprovante'], '/assets/visuals-2026/14-distribuicao-urbana.webp'],
  ['last-mile', 'Last mile', 'Última etapa com clareza para o destinatário.', 'Quando endereço, janela e contato definem o sucesso da entrega.', 'Liste pontos críticos, horários e ocorrências mais comuns.', ['Endereços ou regiões', 'Horários de recebimento', 'Indicadores de qualidade'], '/assets/visuals-2026/14-distribuicao-urbana.webp'],
].map(([slug, name, title, intro, processDescription, prepareDescription, prepare, image]) => ({
  slug, name, title, intro, audience: intro, illustration: image, heroImage: image, scenesImage: image,
  scenesAlt: `${name} em uma operação logística Bomfim`, scenesHeading: 'Operação coordenada em cada etapa.', sceneCaptions: ['Preparação', 'Movimentação', 'Entrega'], visualAlt: `${name} Bomfim`,
  editorial: { audienceTitle: `Quando ${name.toLowerCase()} ajuda`, processTitle: 'Como começamos', processDescription, prepareTitle: 'O que informar', prepareDescription, faqTitle: 'Dúvidas comuns' },
  steps: [
    compactStep('Contexto da operação', 'Explique o que precisa movimentar e o que não pode falhar.'),
    compactStep('Condições reais', 'A equipe confere cobertura, carga, acesso e frequência.'),
    compactStep('Próximo passo', 'A proposta define escopo, premissas e responsabilidades.'),
  ],
  prepare, questions: compactFaq,
  primary: { label: 'Falar com comercial', href: '/contato' }, secondary: { label: 'Solicitar cotação', href: '/cotacao' },
}))

export const services = [
{
    "slug": "carga-fracionada",
    "name": "Carga fracionada",
    "metaDescription": "Entenda quando usar carga fracionada, quais dados informar na cotação e o que confirmar sobre volumes, cubagem, coleta e entrega com a Bomfim.",
    "title": "Sua carga segue pelo caminho certo, no tamanho certo.",
    "intro": "Remessas de várias empresas compartilham o transporte — alternativa para volumes embalados, conforme perfil da mercadoria e atendimento no trecho.",
    "illustration": "/assets/services/carga-fracionada-3d.webp",
    "heroImage": "/assets/visuals-2026/06-conferencia.webp",
    "scenesImage": "/assets/services/carga-fracionada-scenes.webp",
    "scenesAlt": "Três momentos da carga fracionada: conferência conjunta de volumes, medição de uma embalagem e carregamento seguro no caminhão.",
    "scenesHeading": "Cada volume passa por uma etapa de cuidado.",
    "sceneCaptions": ["Volumes conferidos", "Medidas da embalagem", "Carga preparada para embarque"],
    "visualAlt": "Representação de volumes organizados em um armazém para embarque em caminhão",
    "audience": "Para abastecer clientes ou movimentar estoque entre cidades sem veículo exclusivo. Peso, cubagem e manuseio entram na avaliação.",
    "editorial": {
        "audienceTitle": "Quando a carga fracionada faz sentido",
        "processTitle": "Do pedido de cotação ao acompanhamento",
        "processDescription": "Partimos dos dados da remessa para confirmar atendimento e condições antes do embarque.",
        "prepareDescription": "Use o que você já tem; indique pendências no contato.",
        "faqTitle": "Dúvidas comuns"
    },
    "steps": [
        ["Descreva carga e trajeto", "Cidades, volumes, peso, dimensões e eventuais janelas de coleta ou entrega."],
        ["Revise a proposta", "Confirme prazo, inclusões e preparação de embalagem e documentos."],
        ["Acompanhe o embarque", "Use o portal oficial com a referência do embarque em mãos."]
    ],
    "prepare": [
        "Origem e destino: cidade, UF e CEP dos dois endereços",
        "Volumes: quantidade e medidas externas da embalagem pronta",
        "Carga: tipo de mercadoria, peso total e valor declarado",
        "Atendimento: necessidade de coleta, agendamento e restrições de acesso"
    ],
    "questions": [
        [
            "Carga fracionada é apenas para cargas pequenas?",
            "Não há um único tamanho que defina a modalidade. A remessa divide o transporte com outras cargas; por isso, peso, dimensões, mercadoria e trajeto precisam ser avaliados juntos."
        ],
        [
            "Por que preciso informar as dimensões?",
            "O espaço ocupado também influencia o planejamento e a cotação. A cubagem relaciona esse espaço ao peso considerado na cobrança. Peça o critério da proposta e informe as medidas da embalagem já pronta para embarque."
        ],
        [
            "Posso enviar qualquer mercadoria?",
            "Não. Há itens não transportados e mercadorias que exigem condições específicas. Descreva o produto e a embalagem antes de contratar; a equipe confirma se o perfil da carga pode ser atendido."
        ],
        [
            "Como confirmo o prazo de entrega?",
            "Informe os endereços de origem e destino e a data em que a carga estará disponível. O prazo deve ser confirmado para esse embarque, considerando o atendimento no trecho e eventuais agendamentos."
        ],
        [
            "E quando os envios se repetem toda semana?",
            "Vale reunir os destinos, a frequência e o volume habitual. Assim, o time comercial pode avaliar a rotina de embarques, além de uma remessa isolada."
        ]
    ],
    "primary": {
        "label": "Solicitar cotação",
        "href": "/cotacao"
    },
    "secondary": {
        "label": "Consultar rotas",
        "href": "/rotas"
    }
},
  {
    slug: 'embarques-recorrentes', name: 'Embarques recorrentes',
    title: 'Organize seus embarques recorrentes.',
    intro: 'Destinos, frequência e pontos de coleta dos embarques que se repetem na sua operação.',
    editorial: {
      audienceTitle: 'Quando os embarques se repetem',
      processTitle: 'Organize destinos, frequência e volumes',
      processDescription: 'O histórico de saídas ajuda a identificar os corredores prioritários, os períodos de maior demanda e os pontos que exigem alinhamento operacional.',
      prepareTitle: 'Dados para mapear sua rotina',
      prepareDescription: 'Comece pelas rotas mais frequentes e indique onde há variações de volume, sazonalidade ou horários de recebimento.',
      faqTitle: 'Dúvidas comuns'
    },
    illustration: '/assets/services/embarques-recorrentes-3d.webp',
    heroImage: '/assets/visuals-2026/07-carregamento.webp',
    scenesImage: '/assets/services/embarques-recorrentes-scenes.webp',
    scenesAlt: 'Mapa regional entre Natal, Maceió e Recife, frota em pátio logístico e reposição recorrente em um centro de distribuição.',
    scenesHeading: 'Rotas bem definidas, saídas mais claras.',
    sceneCaptions: ['Corredores do Nordeste', 'Saídas planejadas', 'Reposição recorrente'],
    visualAlt: 'Ilustração 3D de dois caminhões em corredores distintos conectando um centro de distribuição a empresas',
    audience: 'Para rotinas semanais ou diárias com vários destinos e coletas alinhadas ao transportador.',
    steps: [
      ['Mapear o padrão', 'Identifique origens, destinos principais, sazonalidade e frequência de saída.'],
      ['Priorizar corredores', 'Reúna as rotas que concentram o maior impacto na sua operação.'],
      ['Alinhar o atendimento', 'O time comercial avalia condições, pontos de coleta e necessidades de acompanhamento.'],
    ],
    prepare: ['Lista de origens e destinos principais', 'Frequência estimada por rota', 'Perfil dos volumes e variação mensal', 'Pontos críticos de coleta e entrega'],
    questions: [
      ['Preciso ter todos os dados consolidados?', 'Não. É possível começar qualitativamente, pelas rotas prioritárias e pelos desafios percebidos na operação.'],
      ['Uma conversa pode incluir várias rotas?', 'Sim. O planejador permite reunir corredores e destinos adicionais antes do contato comercial.'],
      ['A frequência garante uma condição específica?', 'Não automaticamente. Frequência, rota e perfil da carga são avaliados em conjunto.'],
    ],
    primary: { label: 'Planejar minhas rotas', href: '/rotas' }, secondary: { label: 'Falar com comercial', href: '/contato' },
  },
  {
    slug: 'coleta-programada', name: 'Coleta programada',
    title: 'Agende a coleta da sua carga.',
    intro: 'Informe endereço, volumes e disponibilidade para avaliar a coleta. A janela é confirmada pela equipe.',
    editorial: {
      audienceTitle: 'Quando a coleta precisa acompanhar sua expedição',
      processTitle: 'Da carga pronta à confirmação da janela',
      processDescription: 'Endereço, acesso ao local, volumes e disponibilidade ajudam a equipe a avaliar a retirada. A solicitação inicia a análise; o agendamento depende de confirmação.',
      prepareTitle: 'O que informar para avaliar a coleta',
      prepareDescription: 'Inclua um contato no local e sinalize restrições de acesso, horários de expedição ou necessidade de agendamento.',
      faqTitle: 'Dúvidas comuns'
    },
    illustration: '/assets/services/coleta-programada-3d.webp',
    heroImage: '/assets/visuals-2026/03-hero-coleta.webp',
    scenesImage: '/assets/services/coleta-programada-scenes.webp',
    scenesAlt: 'Carga pronta na doca, equipe confirmando volumes no local de coleta e caminhão chegando para a retirada.',
    scenesHeading: 'Da carga pronta à retirada confirmada.',
    sceneCaptions: ['Carga identificada', 'Conferência no local', 'Retirada alinhada'],
    visualAlt: 'Ilustração 3D de equipe conferindo volumes junto a um caminhão leve em uma doca de coleta',
    audience: 'Para retirada pontual ou recorrente no endereço de origem, com janela validada pela operação.',
    steps: [
      ['Preparar a carga', 'Organize identificação, volumes e informações necessárias para o embarque.'],
      ['Informar o local', 'Compartilhe cidade, endereço e condições de acesso para análise da coleta.'],
      ['Confirmar a janela', 'A data e o período dependem de validação operacional; a solicitação por si só não confirma o agendamento.'],
    ],
    prepare: ['Endereço completo e contato no local', 'Quantidade de volumes, peso e dimensões', 'Condições de acesso e horário do estabelecimento', 'Destino e data desejada'],
    questions: [
      ['Solicitar a coleta já confirma uma data?', 'Não. A solicitação inicia a avaliação; disponibilidade e janela são confirmadas posteriormente pelos canais oficiais.'],
      ['Posso informar particularidades do acesso?', 'Sim. Docas, restrições de veículos e horários são informações úteis para a análise.'],
      ['E se a carga ainda não estiver pronta?', 'Informe a data desejada e as condições previstas. A preparação deve ser alinhada antes da confirmação.'],
    ],
    primary: { label: 'Solicitar coleta', href: '/coleta' }, secondary: { label: 'Ver como preparar a carga', href: '/conteudos' },
  },
  {
    slug: 'distribuicao-personalizada', name: 'Transferências interestaduais e distribuição',
    title: 'Transferências entre filiais e entregas multi-destino.',
    intro: 'Movimente estoque entre unidades e atenda vários destinos com frequência e janelas alinhadas à sua rede.',
    editorial: {
      audienceTitle: 'Quando a rede exige mais de um destino',
      processTitle: 'Do mapa de destinos à operação',
      processDescription: 'Cidades, frequência, perfil da carga e recebimento no destino definem o desenho.',
      prepareTitle: 'O que informar',
      prepareDescription: 'Agrupe destinos por região, frequência e pontos com recebimento especial.',
      faqTitle: 'Dúvidas comuns'
    },
    illustration: '/assets/services/distribuicao-personalizada-3d.webp',
    heroImage: '/assets/visuals-2026/15-equipe.webp',
    scenesImage: '/assets/services/distribuicao-personalizada-scenes.webp',
    scenesAlt: 'Mapa regional de Recife, Maceió e Natal, pátio de distribuição e entrega de volumes em um comércio local.',
    scenesHeading: 'Destinos conectados na sua operação.',
    sceneCaptions: ['Destinos no Nordeste', 'Pátio de distribuição', 'Entrega no ponto combinado'],
    visualAlt: 'Ilustração 3D de um armazém, caminhão regional e veículos leves atendendo diferentes destinos urbanos',
    audience: 'Para redes com filiais, clientes em várias cidades ou transferência de estoque entre unidades.',
    steps: [
      ['Mapear destinos', 'Capitais, interior e pontos com recebimento especial.'],
      ['Descrever frequência', 'Volume habitual, variações e perfil da carga.'],
      ['Validar com o comercial', 'Cobertura e condições possíveis para o desenho da rota.'],
    ],
    prepare: ['Origens e lista de destinos', 'Frequência de expedição e variação de volume', 'Características dos pontos de entrega', 'Indicadores ou desafios atuais, se houver'],
    questions: [
      ['Todas as cidades aparecem no planejador?', 'Não. O planejador destaca corredores de referência e permite acrescentar cidades para avaliação.'],
      ['Preciso enviar uma planilha?', 'Não para começar. Uma descrição qualitativa das rotas e do desafio já permite iniciar a conversa.'],
      ['A distribuição personalizada inclui o interior?', 'Cidades do interior podem ser avaliadas conforme a cobertura e as condições da operação, sem promessa automática de atendimento.'],
    ],
    primary: { label: 'Montar minha seleção de rotas', href: '/rotas' }, secondary: { label: 'Falar com comercial', href: '/contato' },
  },
  ...additionalServices,
]

export const serviceBySlug = Object.fromEntries(services.map(service => [service.slug, service]))
