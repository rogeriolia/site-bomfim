import { withVisualRelease } from '../utils/visualAsset.js'

const HERO_SLIDES = [
  '/assets/visuals-2026/02-hero-estrutura.webp',
  '/assets/visuals-2026/03-hero-coleta.webp',
  '/assets/visuals-2026/09-frota-leve.webp',
  '/assets/visuals-2026/14-distribuicao-urbana.webp',
  '/assets/visuals-2026/18-hero-corredor-cabine-branca.webp',
]

/** Ordem do primeiro ciclo do carrossel da home principal. */
export const HOME_HERO_CAROUSEL = HERO_SLIDES.map(withVisualRelease)

/** Ajustes finos de enquadramento por slide (índice = ordem acima). */
export const HOME_HERO_OBJECT_POSITIONS = [
  '62% center',
  '68% center',
  '55% center',
  '60% center',
  '58% center',
]