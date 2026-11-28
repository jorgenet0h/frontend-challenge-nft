import { CatalogoPage } from '@/catalogo/catalogo-page'
import { Blog } from './blog'
import { Hero } from './hero'
import { Promos } from './promos'

/** Início completa: hero com destaques, catálogo (ADR-0001, inalterado), promoções e blog. */
export function InicioPage() {
  return (
    <>
      <Hero />
      <CatalogoPage />
      <Promos />
      <Blog />
    </>
  )
}
