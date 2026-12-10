/** Muda a cada entrega de ZIP de fotos — força o navegador a baixar WebPs novos (mesmo URL em cache). */
export const VISUALS_RELEASE =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_VISUALS_RELEASE
    ? import.meta.env.VITE_VISUALS_RELEASE
    : 'dev'

export function withVisualRelease(path) {
  if (!path || typeof path !== 'string') return path
  if (!path.includes('/assets/visuals-2026/')) return path
  const base = path.split('?')[0]
  return `${base}?v=${encodeURIComponent(VISUALS_RELEASE)}`
}