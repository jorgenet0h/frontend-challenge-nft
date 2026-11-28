import { Container } from '@/components/layout/container'
import { useUnavailable } from '@/components/ui/unavailable'
import { BLOG_POSTS } from './conteudo-editorial'

/** Blog "Diário da Cunhagem": conteúdo editorial estático; "Ler mais" avisa que o blog está indisponível. */
export function Blog() {
  const unavailable = useUnavailable()
  return (
    <section aria-labelledby="blog-title" className="pb-8">
      <Container>
        <h2 id="blog-title" className="text-center text-[28px] leading-10 font-bold">
          Diário da Cunhagem
        </h2>
        <p className="mt-2 text-center text-sm text-muted">Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.</p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BLOG_POSTS.map((post) => (
            <li key={post.id}>
              <article className="flex h-full flex-col overflow-hidden rounded-lg bg-surface">
                <img src={post.image} alt={post.imageAlt} width={282} height={195} loading="lazy" decoding="async" className="aspect-[282/195] w-full object-cover" />
                <div className="flex flex-1 flex-col px-4 pt-4 pb-4">
                  <p className="text-xs leading-4 text-muted">
                    {post.date} <span aria-hidden="true">&nbsp;|&nbsp;</span>
                    <span className="sr-only">, </span>Leitura de {post.readingMinutes} min
                  </p>
                  <h3 className="mt-3 text-base leading-5 font-bold">{post.title}</h3>
                  <p className="mt-2 text-xs leading-4 text-muted">{post.excerpt}</p>
                  <button
                    type="button"
                    onClick={() => unavailable(`O artigo "${post.title}"`)}
                    className="mt-auto w-fit cursor-pointer pt-3 text-xs font-bold text-accent hover:underline"
                  >
                    Ler mais <span aria-hidden="true">→</span>
                    <span className="sr-only"> sobre {post.title}</span>
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
