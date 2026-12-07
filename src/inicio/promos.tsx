import { ArrowRight } from 'lucide-react'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { useUnavailable } from '@/components/ui/unavailable'
import { PROMOS } from './conteudo-editorial'

/** Duas promoções editoriais; os botões não têm destino no backend e avisam "Indisponível nesta demonstração". */
export function Promos() {
  const unavailable = useUnavailable()
  return (
    <section aria-label="Promoções" className="pb-12 lg:pb-16">
      <Container>
        <ul className="grid gap-6 lg:grid-cols-2 lg:gap-7">
          {PROMOS.map((p) => (
            <li key={p.id} className="flex flex-col overflow-hidden rounded-sm bg-surface sm:min-h-[250px] sm:flex-row">
              <img
                src={p.image}
                alt={p.imageAlt}
                width={286}
                height={250}
                loading="lazy"
                decoding="async"
                className="h-56 w-full shrink-0 rounded-lg object-cover sm:h-[250px] sm:w-[286px] sm:self-start"
              />
              <div className="flex flex-1 flex-col items-start gap-3 p-6 sm:items-end sm:pt-[38px] sm:pr-[30px] sm:pb-[40px] sm:pl-4 sm:text-right">
                <h2 className="text-base leading-6 font-bold sm:text-[17px]">{p.title}</h2>
                <p className="text-sm leading-6 text-muted sm:max-w-[250px]">{p.text}</p>
                <Button className="mt-auto h-10 px-6 text-sm" onClick={() => unavailable(`A promoção "${p.title}"`)}>
                  Explorar <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
