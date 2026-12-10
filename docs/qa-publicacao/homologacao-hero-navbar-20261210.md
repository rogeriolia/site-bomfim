# Homologação — hero, navbar e imagens (10/12/2026)

## URL de validação

| Ambiente | URL |
|----------|-----|
| Preview local (após `npm run build` + `npx vite preview --host 127.0.0.1 --port 4173`) | http://127.0.0.1:4173/site-bomfim/ |
| Homologação publicada (deploy KingHost) | https://bomfim-v2.4lia.com.br/site-bomfim/ |

## Checklist executado (preview local)

| Item | Resultado |
|------|-----------|
| Navbar desktop: só **Falar com comercial** e **Área do Cliente** no grupo de ações | OK |
| `?hero=1` … `?hero=4` fixam o H1 correspondente | OK (?hero=1 e ?hero=2 conferidos) |
| Subtítulo único da home | OK |
| Botões hero: Rastrear + Ver soluções | OK (mesmo handler `bomfim:track` que atalho) |
| Atalhos: ordem rastrear → embarques → cotação | OK |
| Carrossel: 5 imagens, controle Pausar visível | OK |
| Assets novos HTTP 200 (`18-hero-corredor-cabine-branca.webp`) | OK |
| `node scripts/navigation.test.mjs` | OK (3/3) |

## H1 em homologação

- Build sem `VITE_PUBLIC_INDEXING=true` → sorteio por visita ou `?hero=1|2|3|4`.
- Build com `VITE_PUBLIC_INDEXING=true` → sempre título 1.

## Capturas

- Desktop: [capturas-20261210/homolog-home-desktop-1280.png](capturas-20261210/homolog-home-desktop-1280.png)
- Mobile (~390px): [capturas-20261210/homolog-home-mobile-390.png](capturas-20261210/homolog-home-mobile-390.png)

## Páginas recomendadas pós-deploy

Conferir imagens substituídas e bloco comercial em:

- `/site-bomfim/` (carrossel)
- `/site-bomfim/comercial`, `/site-bomfim/cotacao`, `/site-bomfim/solucoes`
- `/site-bomfim/conteudos/reposicao-pecas-vendas-oscilam`
- `/site-bomfim/conteudos/piso-minimo-e-carga-fracionada`
- `/site-bomfim/solucoes/carga-fracionada` (foto `comercial-solution.webp`)

Mapa completo de arquivos: [substituicao-imagens-20261210.md](substituicao-imagens-20261210.md).