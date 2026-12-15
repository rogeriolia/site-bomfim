import { useState } from 'react'
import { ArrowRight, ClipboardList, PackageSearch, Repeat } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/UI.jsx'
import ContentShowcase from '../components/ContentShowcase.jsx'
import EditorialFeature from '../components/EditorialFeature.jsx'
import SolutionCard from '../components/SolutionCard.jsx'
import { HeroActions, MarketingHero } from '../components/MarketingHero.jsx'
import { HOME_HERO_CAROUSEL, HOME_HERO_OBJECT_POSITIONS } from '../data/homeHeroCarousel.js'
import { HOME_HERO_SUBTITLE, resolveHomeHeroTitle } from '../utils/homeHeroTitle.js'

const quickLinks = [
  { icon: PackageSearch, title: 'Rastrear uma carga', detail: 'Consultar pelo número da nota', action: 'track' },
  { icon: Repeat, title: 'Embarques frequentes', detail: 'Fale com nosso comercial', href: '/comercial' },
  { icon: ClipboardList, title: 'Solicitar cotação', detail: 'Enviar uma carga', href: '/cotacao' },
]

const services = [
  { slug: 'carga-fracionada', name: 'Carga fracionada', intro: 'Envios compartilhados com cargas de outras empresas.', image: '/assets/visuals-2026/06-conferencia.webp' },
  { slug: 'embarques-recorrentes', name: 'Embarques recorrentes', intro: 'Destinos e frequências definidos para a reposição da sua empresa.', image: '/assets/visuals-2026/08-motorista.webp' },
  { slug: 'coleta-programada', name: 'Coleta programada', intro: 'Retirada alinhada à preparação e à expedição da carga.', image: '/assets/visuals-2026/03-hero-coleta.webp' },
  { slug: 'distribuicao-personalizada', name: 'Transferências e distribuição', intro: 'Entre filiais ou para vários destinos na mesma operação.', image: '/assets/visuals-2026/14-distribuicao-urbana.webp' },
]

const operationStats = [
  { value: '21 mil+', label: 'entregas realizadas por mês' },
  { value: '5.400 t', label: 'transportadas por mês' },
  { value: '400+', label: 'colaboradores diretos' },
  { value: '8', label: 'unidades no Nordeste' },
]

function DiscoveryHome() {
  const [heroTitle] = useState(() => resolveHomeHeroTitle())

  return (
    <main className="home-discovery">
      <MarketingHero
        image={HOME_HERO_CAROUSEL}
        className="home-hero"
        carouselOptions={{
          objectPositions: HOME_HERO_OBJECT_POSITIONS,
          showPlaybackControl: true,
          wipeTransition: true,
          rotationMs: 4200,
          wipeMs: 620,
        }}
      >
        <div className="max-w-[680px]">
          <h1 className="heading text-[clamp(2.15rem,4.2vw,3.9rem)]">{heroTitle}</h1>
          <p className="mt-5 max-w-[570px] text-base leading-7 text-white/90 sm:text-lg">{HOME_HERO_SUBTITLE}</p>
          <HeroActions className="mt-7">
            <Button size="lg" onClick={() => window.dispatchEvent(new Event('bomfim:track'))}>
              Rastrear carga <ArrowRight size={18} />
            </Button>
            <Button href="/solucoes" variant="on-dark" size="lg">
              Ver soluções de transporte <ArrowRight size={18} />
            </Button>
          </HeroActions>
        </div>
      </MarketingHero>

      <section aria-label="Acessos rápidos" className="home-entry-actions container-site">
        <div className="home-entry-actions__grid" data-scroll-reveal>
          {quickLinks.map(({ icon: Icon, ...item }) => {
            const content = (
              <>
                <Icon size={25} aria-hidden="true" className="shrink-0 text-[var(--brand)]" />
                <span className="min-w-0 flex-1 text-left">
                  <strong className="block text-sm font-bold text-[var(--ink)] group-hover:text-[var(--brand)]">{item.title}</strong>
                  <span className="mt-1 block text-xs text-[var(--muted)]">{item.detail}</span>
                </span>
                <ArrowRight size={17} aria-hidden="true" className="shrink-0 text-[var(--brand)]" />
              </>
            )
            const className = 'home-entry-actions__item group'
            return item.action ? (
              <button key={item.title} type="button" onClick={() => window.dispatchEvent(new Event('bomfim:track'))} className={className}>
                {content}
              </button>
            ) : (
              <Link key={item.title} to={item.href} className={className}>
                {content}
              </Link>
            )
          })}
        </div>
      </section>

      <section className="home-solutions" aria-labelledby="home-solutions-title">
        <div className="container-site">
          <div className="home-solutions__header" data-scroll-reveal>
            <div>
              <h2 id="home-solutions-title" className="heading">
                Rotas e serviços no Nordeste
              </h2>
              <p className="home-solutions__intro">Carga fracionada, embarques recorrentes, coleta programada e distribuição para várias cidades.</p>
            </div>
            <Link to="/solucoes" className="home-solutions__all">
              Todas as soluções <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="home-solutions__cards">
            {services.map((service, index) => (
              <SolutionCard
                key={service.slug}
                service={service}
                image={service.image}
                showAction={false}
                scrollRevealDelay={index * 50}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="home-proof" aria-labelledby="home-proof-title">
        <div className="container-site">
          <div className="home-proof__intro" data-scroll-reveal>
            <h2 id="home-proof-title" className="heading">
              Números da operação em 2025
            </h2>
            <p>Dados de janeiro a dezembro de 2025.</p>
          </div>
          <div className="home-proof__stats">
            {operationStats.map((stat, index) => (
              <div key={stat.label} data-scroll-reveal style={{ '--reveal-delay': `${index * 55}ms` }}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <EditorialFeature
        id="home-structure-title"
        title="Da coleta à entrega, cada etapa conta."
        description="Conferência, gestão de risco, comunicação e tratamento de exceções acompanham o embarque. Conheça as equipes, unidades, processos e tecnologias da operação."
        image="/assets/visuals-2026/11-armazenagem.webp"
        imageAlt="Imagem de equipe trabalhando em um armazém, com cargas e empilhadeira"
        href="/estrutura"
        action="Conhecer a estrutura"
        reverse
        scrollReveal
      />

      <ContentShowcase homeCopy />
    </main>
  )
}

export default function Home() {
  return <DiscoveryHome />
}