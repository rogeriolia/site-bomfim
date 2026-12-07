const base = import.meta.env.BASE_URL

export const BRAND_LOGO_SIGNATURE = `${base}assets/brand/bomfim-cargas.webp`
export const BRAND_LOGO_COMPACT_SVG = `${base}assets/bomfim-logo-compact.svg`

/**
 * Logotipo Bomfim sem distorção: assinatura colorida (WebP) ou vetor compacto em fundo escuro.
 * Largura máxima no CSS; altura `auto` preserva a proporção intrínseca do arquivo.
 */
export default function BrandMark({ theme = 'brand', className = '', ...props }) {
  const onDark = theme === 'on-dark'
  const src = onDark ? BRAND_LOGO_COMPACT_SVG : BRAND_LOGO_SIGNATURE
  const markClass = onDark ? 'bomfim-brand-mark--compact logo-white' : 'bomfim-brand-mark--signature'

  return (
    <img
      src={src}
      alt="Bomfim Cargas"
      className={['bomfim-brand-mark', markClass, className].filter(Boolean).join(' ')}
      decoding="async"
      {...props}
    />
  )
}