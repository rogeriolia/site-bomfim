import { writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const VISUALS_RELEASE = '20261210-cabines'

function deployBootScript(stamp) {
  const epoch = `${stamp}-cachefix`
  return `(function(){try{var h=location.hostname;if(h==='www.4lia.com.br'||h==='4lia.com.br'){var p=location.pathname;if(p.indexOf('/site-bomfim')===0){location.replace('https://bomfim-v2.4lia.com.br'+p+location.search+location.hash);return}}}catch(e){}var B=${JSON.stringify(epoch)};var K='bomfim:site-build-v2';var R='bomfim:site-build-reload';try{var p=localStorage.getItem(K);if(p&&p!==B){localStorage.setItem(K,B);if(sessionStorage.getItem(R)!==B){sessionStorage.setItem(R,B);try{var u=new URL(location.href);u.searchParams.set('_build',B);location.replace(u.toString());return}catch(e2){}var done=function(){location.reload()};if(typeof caches!=='undefined'){caches.keys().then(function(n){return Promise.all(n.map(function(x){return caches.delete(x)}))}).then(done).catch(done);return}done();return}}localStorage.setItem(K,B)}catch(e){}})();
`
}

export default defineConfig(({ command, mode }) => {
  const base = command === 'build' || mode === 'production' ? '/site-bomfim/' : '/'
  const indexable = process.env.VITE_PUBLIC_INDEXING === 'true'
  const buildStamp = new Date().toISOString().slice(0, 19)
  return {
    base,
    define:
      command === 'build'
        ? {
            'import.meta.env.VITE_BUILD_STAMP': JSON.stringify(buildStamp),
            'import.meta.env.VITE_VISUALS_RELEASE': JSON.stringify(VISUALS_RELEASE),
          }
        : {},
    ...(command === 'serve' ? { server: { proxy: { '/api': { target: 'http://127.0.0.1:5183', changeOrigin: false } } } } : {}),
    plugins: [
      {
        name: 'bomfim-public-assets-in-subdirectory',
        enforce: 'pre',
        transform(code, id) {
          if (command !== 'build' || !id.includes('/src/')) return null
          if (!/\.(jsx?|json|css)$/.test(id) || !code.includes('/assets/')) return null
          let next = code.replaceAll('/assets/', `${base}assets/`)
          next = next.replace(
            /(\/site-bomfim\/assets\/visuals-2026\/[A-Za-z0-9_-]+\.webp)(?!\?v=)/g,
            `$1?v=${VISUALS_RELEASE}`,
          )
          return next === code ? null : next
        },
      },
      react(),
      tailwindcss(),
      {
        name: 'bomfim-index-cache-and-robots',
        transformIndexHtml(html) {
          let next = html.replace(
            '<meta charset="UTF-8" />',
            `<script>${deployBootScript(buildStamp).trim()}</script>\n    <meta charset="UTF-8" />`,
          ).replace('</head>', `<!-- build: ${buildStamp} -->\n</head>`)
          if (command === 'build' && indexable) {
            next = next.replace(
              '<meta name="robots" content="noindex, nofollow" />',
              '<meta name="robots" content="index, follow" />',
            )
          }
          return next
        },
      },
      {
        name: 'bomfim-deploy-boot-file',
        closeBundle() {
          if (command !== 'build') return
          writeFileSync('dist/deploy-boot.js', deployBootScript(buildStamp))
        },
      },
    ],
  }
})
