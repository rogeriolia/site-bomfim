export const HOME_HERO_TITLES = [
  'Há mais de 30 anos transportamos o Nordeste!',
  'Conectamos empresas a destinos no Nordeste.',
  'Sua carga nas mãos de quem conhece o Nordeste.',
  'Da coleta à entrega, movimentamos negócios no Nordeste.',
]

export const HOME_HERO_SUBTITLE =
  'Fazemos coleta, transporte e distribuição de cargas para empresas da região.'

function isHomologationBuild() {
  return import.meta.env.VITE_PUBLIC_INDEXING !== 'true'
}

/** Resolve once per page load; stable for the visit. */
export function resolveHomeHeroTitle() {
  if (!isHomologationBuild()) return HOME_HERO_TITLES[0]

  if (typeof window === 'undefined') return HOME_HERO_TITLES[0]

  const heroParam = new URLSearchParams(window.location.search).get('hero')
  const parsed = heroParam ? Number.parseInt(heroParam, 10) : NaN
  if (parsed >= 1 && parsed <= HOME_HERO_TITLES.length) {
    return HOME_HERO_TITLES[parsed - 1]
  }

  const index = Math.floor(Math.random() * HOME_HERO_TITLES.length)
  return HOME_HERO_TITLES[index]
}