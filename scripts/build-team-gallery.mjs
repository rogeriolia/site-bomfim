import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFileSync } from 'node:child_process'

const root = path.resolve(import.meta.dirname, '..')
const destination = path.join(root, 'public/galeria-equipe')
const base = '/site-bomfim/'
const groups = ['Equipe e operação', 'Atendimento', 'Carga e armazenagem', 'Coleta e entrega']
const visuals = [
  ['01-hero-pessoas', 'Pessoas e operação', 0], ['02-hero-estrutura', 'Estrutura em movimento', 0],
  ['03-hero-coleta', 'Coleta urbana', 3], ['04-hero-atendimento', 'Atendimento operacional', 1],
  ['06-conferencia', 'Conferência de carga', 2], ['07-carregamento', 'Carregamento', 2],
  ['08-motorista', 'Motorista e coordenação', 0], ['10-atendimento', 'Acompanhamento da operação', 1],
  ['11-armazenagem', 'Armazenagem', 2], ['12-triagem', 'Triagem e leitura', 2],
  ['13-qualidade', 'Controle de qualidade', 2], ['14-distribuicao-urbana', 'Distribuição B2B', 3],
  ['15-equipe', 'Equipe Bomfim', 0], ['16-hero-home-recorrente', 'Operação acompanhada de perto', 0],
].map(([file, title, group]) => ({ file: `visuals-2026/${file}.webp`, title, group }))
const other = [
  ['hero-fracionada-bomfim', 'Carga fracionada · versão 1', 2],
  ['hero-fracionada-bomfim-v2', 'Carga fracionada · versão 2', 2],
].map(([file, title, group]) => ({ file: `${file}.webp`, title, group }))
const editorial = [
  ['01-contexto', 'Carga fracionada · contexto', 2], ['02-conferencia', 'Carga fracionada · conferência', 2],
  ['03-carregamento', 'Carga fracionada · carregamento', 2], ['04-acompanhamento', 'Carga fracionada · acompanhamento', 1],
  ['05-recebimento', 'Carga fracionada · recebimento', 3],
].map(([file, title, group]) => ({ file: `services/carga-fracionada-editorial/${file}.webp`, title, group }))
const scenes = [
  ['carga-fracionada-scenes', 'Etapas da carga fracionada', 2], ['coleta-programada-scenes', 'Etapas da coleta', 3],
  ['embarques-recorrentes-scenes', 'Etapas dos embarques recorrentes', 0], ['distribuicao-personalizada-scenes', 'Etapas da distribuição', 3],
].map(([file, title, group]) => ({ file: `services/${file}.webp`, title, group }))
const images = [...visuals, ...other, ...editorial, ...scenes]
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
const assetUrl = file => `${base}assets/${file}`
for (const item of images) if (!fs.existsSync(path.join(root, 'public/assets', item.file))) throw new Error(`Imagem ausente: ${item.file}`)
fs.mkdirSync(destination, { recursive: true })
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bomfim-gallery-'))
const zipOut = path.join(destination, 'bomfim-equipe-imagens.zip')
try {
  const flat = path.join(temp, 'flat')
  fs.mkdirSync(flat)
  for (const item of images) {
    const src = path.join(root, 'public/assets', item.file)
    fs.copyFileSync(src, path.join(flat, path.basename(item.file)))
  }
  const zipPath = path.join(temp, 'imagens.zip')
  if (process.platform === 'win32') {
    execFileSync('tar', ['-a', '-cf', zipPath, '-C', flat, '.'], { stdio: 'ignore' })
  } else {
    execFileSync('zip', ['-j', '-q', zipPath, ...images.map(item => path.join(root, 'public/assets', item.file))])
  }
  fs.copyFileSync(zipPath, zipOut)
} finally { fs.rmSync(temp, { recursive: true }) }
const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="description" content="Seleção de imagens conceituais da equipe Bomfim uniformizada. Visualize, compartilhe e baixe os arquivos."><title>Equipe Bomfim · Galeria de imagens</title><link rel="icon" href="${base}favicon.svg"><style>
*{box-sizing:border-box}body{margin:0;background:#f5f6f8;color:#1f2330;font-family:Arial,sans-serif;line-height:1.5}button,a{-webkit-tap-highlight-color:transparent}button{font:inherit;cursor:pointer}a{color:inherit}a:focus-visible,button:focus-visible{outline:3px solid #e8002d;outline-offset:4px}header{background:#10233b;color:white;padding:24px max(20px,calc((100vw - 1360px)/2))}header img{width:160px;height:auto;filter:brightness(0) invert(1)}main{max-width:1400px;margin:auto;padding:40px 20px 56px}.intro{display:flex;justify-content:space-between;gap:24px;align-items:center}.eyebrow{font-size:12px;color:#e8002d;font-weight:700;letter-spacing:.12em;text-transform:uppercase}h1{font-size:clamp(28px,4vw,44px);line-height:1.15;letter-spacing:-.03em;margin:12px 0 16px}.intro p{max-width:700px;color:#536174}.actions{display:flex;flex-wrap:wrap;gap:12px}.action{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;border:0;border-radius:24px;background:#e8002d;color:white;text-decoration:none;font-size:14px;font-weight:700;white-space:nowrap}.action.secondary{background:white;color:#10233b}.filters{display:flex;flex-wrap:wrap;gap:8px;margin:32px 0 20px}.filters button{padding:10px 14px;border:0;border-radius:24px;background:#e9edf2;color:#344155;min-height:44px;font-size:14px}.filters button[aria-pressed="true"]{background:#10233b;color:white}.count{color:#536174;font-size:14px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}article{min-width:0;background:white;border-radius:8px;overflow:hidden}article[hidden]{display:none}.preview{display:block;background:#e9edf2}.preview img{width:100%;height:auto;aspect-ratio:16/10;object-fit:contain;display:block}.caption{padding:16px}h2{font-size:17px;line-height:1.4;margin:0 0 4px}.caption small{display:block;color:#536174;font-size:12px;overflow-wrap:anywhere}.links{display:flex;gap:20px;margin-top:12px}.links a{display:inline-flex;align-items:center;min-height:44px;color:#b80025;font-size:14px;font-weight:700;text-underline-offset:4px}footer{margin-top:32px;color:#536174;font-size:13px}dialog{border:0;border-radius:8px;background:#10233b;color:white;padding:16px;width:min(1440px,calc(100vw - 24px));max-height:calc(100dvh - 24px)}dialog::backdrop{background:#071628d9}dialog img{width:100%;height:min(72dvh,900px);object-fit:contain;display:block}.viewer-head,.viewer-bottom{display:flex;justify-content:space-between;align-items:center;gap:12px}.viewer-head h2{font-size:16px}.viewer-head button,.viewer-bottom button{background:transparent;color:white;border:0;min-height:44px;min-width:44px}.viewer-bottom a{color:white;min-height:44px;display:inline-flex;align-items:center}#share-status{font-size:13px;min-height:20px;color:#536174}@media(max-width:1000px){.intro{align-items:flex-start;flex-direction:column}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){main{padding-top:28px}.grid{grid-template-columns:minmax(0,1fr);gap:20px}.actions{width:100%}.actions>*{flex:1}.viewer-bottom{flex-wrap:wrap}header{padding-block:16px}}
</style></head><body><header><img src="${assetUrl('brand/bomfim-cargas.webp')}" alt="Bomfim Cargas" width="160" height="54"></header><main><div class="intro"><div><div class="eyebrow">Acervo visual · equipe Bomfim</div><h1>Pessoas que representam a Bomfim.</h1><p>Imagens com pessoas uniformizadas, reunidas para visualização, avaliação e compartilhamento. Materiais conceituais gerados com inteligência artificial.</p></div><div class="actions"><button type="button" class="action secondary" id="share">Copiar link da galeria</button><a class="action" href="bomfim-equipe-imagens.zip" download>Baixar todas · ZIP</a></div></div><p id="share-status" role="status"></p><div class="filters" role="group" aria-label="Filtrar imagens"><button type="button" data-filter="all" aria-pressed="true">Todas</button>${groups.map((group, index) => `<button type="button" data-filter="${index}" aria-pressed="false">${escape(group)}</button>`).join('')}</div><p class="count" id="count" role="status">${images.length} imagens</p><div class="grid" id="gallery">${images.map((item, index) => `<article data-group="${item.group}"><a class="preview" href="${assetUrl(item.file)}" target="_blank" rel="noopener" data-index="${index}" aria-label="Ampliar: ${escape(item.title)}"><img src="${assetUrl(item.file)}" alt="${escape(item.title)} — imagem conceitual da equipe Bomfim" loading="${index < 3 ? 'eager' : 'lazy'}" decoding="async"></a><div class="caption"><h2>${escape(item.title)}</h2><small>${escape(groups[item.group])}</small><small>${escape(path.basename(item.file))}</small><div class="links"><a href="${assetUrl(item.file)}" target="_blank" rel="noopener">Abrir imagem</a><a href="${assetUrl(item.file)}" download>Baixar WebP</a></div></div></article>`).join('')}</div><footer>Página pública para acesso por link, fora do menu e do rodapé do site. As imagens são conceituais e não representam registros fotográficos documentais da operação.</footer></main><dialog id="viewer" aria-labelledby="viewer-title"><div class="viewer-head"><h2 id="viewer-title"></h2><button type="button" id="close" aria-label="Fechar imagem">✕</button></div><img id="viewer-image" alt=""><div class="viewer-bottom"><button type="button" id="previous">← Anterior</button><span id="position"></span><a id="viewer-download" download>Baixar imagem</a><button type="button" id="next">Próxima →</button></div></dialog><script>
const images=${JSON.stringify(images).replaceAll('<', '\\u003c')};const base=${JSON.stringify(`${base}assets/`)};const viewer=document.getElementById('viewer');let current=0;const articles=[...document.querySelectorAll('#gallery article')];function visibleIndexes(){return articles.map((article,index)=>article.hidden?-1:index).filter(index=>index>=0)}function display(index){current=index;const image=images[index];document.getElementById('viewer-title').textContent=image.title;document.getElementById('viewer-image').src=base+image.file;document.getElementById('viewer-image').alt=image.title;document.getElementById('viewer-download').href=base+image.file;const visible=visibleIndexes();document.getElementById('position').textContent=(visible.indexOf(index)+1)+' / '+visible.length}document.querySelectorAll('.preview').forEach(link=>link.addEventListener('click',event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();display(Number(link.dataset.index));viewer.showModal()}));document.getElementById('close').onclick=()=>viewer.close();viewer.addEventListener('click',event=>{if(event.target===viewer){const r=viewer.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)viewer.close()}});function move(direction){const visible=visibleIndexes();display(visible[(visible.indexOf(current)+direction+visible.length)%visible.length])}document.getElementById('previous').onclick=()=>move(-1);document.getElementById('next').onclick=()=>move(1);viewer.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1)}});document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));articles.forEach(article=>article.hidden=button.dataset.filter!=='all'&&article.dataset.group!==button.dataset.filter);document.getElementById('count').textContent=visibleIndexes().length+' imagens'}));document.getElementById('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+${JSON.stringify(`${base}galeria-equipe/`)});document.getElementById('share-status').textContent='Link copiado. Pronto para compartilhar.'}catch{document.getElementById('share-status').textContent='Copie o endereço da barra do navegador para compartilhar.'}};
</script></body></html>`
fs.writeFileSync(path.join(destination, 'index.html'), html)
console.log(`Galeria: ${images.length} imagens; HTML e ZIP em public/galeria-equipe/.`)
