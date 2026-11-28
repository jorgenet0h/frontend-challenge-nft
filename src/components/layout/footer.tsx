import type { FormEvent, ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Container } from '@/components/layout/container'
import { FacebookIcon, InstagramIcon, LinkedinIcon, TwitterIcon, YoutubeIcon } from '@/components/layout/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUnavailable } from '@/components/ui/unavailable'

const FEATURES = [
  { letter: 'W', title: 'Segurança da carteira', text: 'Proteja sua carteira e colecione arte digital verificada com confiança.' },
  { letter: 'C', title: 'Criadores em destaque', text: 'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.' },
  { letter: 'D', title: 'Alertas de lançamentos', text: 'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.' },
]

const LINK_COLUMNS: { title: string; links: { label: string; to?: '/profile' | '/' }[] }[] = [
  {
    title: 'Meu perfil',
    links: [
      { label: 'Meu perfil', to: '/profile' },
      { label: 'Minha coleção' },
      { label: 'Atividade' },
      { label: 'Estúdio do criador' },
      { label: 'Lista de interesse' },
    ],
  },
  {
    title: 'Central de ajuda',
    links: [
      { label: 'Central de ajuda' },
      { label: 'Como comprar NFTs' },
      { label: 'Carteira e segurança' },
      { label: 'Política do mercado' },
      { label: 'Denunciar item' },
    ],
  },
  {
    title: 'Coleções',
    links: [
      { label: 'Arte digital', to: '/' },
      { label: 'Fotografia', to: '/' },
      { label: 'Música', to: '/' },
      { label: 'Arte 3D', to: '/' },
      { label: 'Utilidade', to: '/' },
    ],
  },
]

const SOCIAL: { label: string; icon: ReactNode }[] = [
  { label: 'Facebook', icon: <FacebookIcon /> },
  { label: 'Instagram', icon: <InstagramIcon /> },
  { label: 'Twitter', icon: <TwitterIcon /> },
  { label: 'LinkedIn', icon: <LinkedinIcon /> },
  { label: 'YouTube', icon: <YoutubeIcon /> },
]

const linkClass = 'cursor-pointer text-left text-sm leading-[30px] text-foreground hover:text-accent hover:underline'

export function Footer() {
  const unavailable = useUnavailable()

  function subscribe(event: FormEvent) {
    event.preventDefault()
    unavailable('A newsletter')
  }

  return (
    <footer className="mt-16 pb-8">
      <Container>
        <div className="bg-surface">
          {/* Destaques + newsletter */}
          <div className="grid gap-8 px-6 py-8 md:grid-cols-2 md:px-12 lg:grid-cols-[297px_266px_265px_1fr] lg:gap-0 lg:px-0 lg:py-8">
            {FEATURES.map((f, i) => (
              <div key={f.letter} className={`flex flex-col gap-2 ${i > 0 ? 'lg:border-l lg:border-primary lg:pl-4' : 'lg:pl-12'}`}>
                <span aria-hidden="true" className="flex size-[74px] items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
                  {f.letter}
                </span>
                <h2 className="text-[17px] font-bold">{f.title}</h2>
                <p className="max-w-54 text-sm leading-[22px] text-muted">{f.text}</p>
              </div>
            ))}
            <form onSubmit={subscribe} className="flex flex-col gap-3 lg:border-l lg:border-primary lg:pr-7.5 lg:pl-4" aria-labelledby="newsletter-title">
              <h2 id="newsletter-title" className="text-lg leading-4 font-bold">
                Antecipe-se ao próximo lançamento
              </h2>
              <div className="flex">
                <label htmlFor="newsletter-email" className="sr-only">
                  Seu e-mail
                </label>
                <Input
                  id="newsletter-email"
                  type="email"
                  placeholder="digite seu e-mail..."
                  className="h-10 rounded-r-none border-surface-strong bg-surface-strong"
                />
                <Button type="submit" className="h-10 rounded-l-none px-2.5 text-lg font-bold">
                  Enviar
                </Button>
              </div>
              <p className="text-sm leading-[22px] text-muted">Receba lançamentos selecionados, histórias de criadores e novidades do mercado.</p>
            </form>
          </div>

          {/* Faixa marrom */}
          <div className="grid gap-4 bg-surface-strong px-6 py-6 text-sm md:grid-cols-2 md:px-8 lg:grid-cols-[303px_303px_303px_1fr] lg:items-center lg:gap-0">
            <span className="font-bold tracking-wider">KURIO</span>
            <span className="max-w-56">Feito para colecionadores, criadores e cultura</span>
            <a href="mailto:contato@email.com" className="hover:text-accent hover:underline">
              contato@email.com
            </a>
            <a href="tel:+551140028922" className="hover:text-accent hover:underline">
              +55 11 4002 8922
            </a>
          </div>

          {/* Links */}
          <div className="grid gap-8 px-6 py-6 md:grid-cols-2 md:px-8 lg:grid-cols-[303px_303px_303px_1fr] lg:gap-0 lg:pr-8">
            {LINK_COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-lg leading-[30px] font-bold">{col.title}</h2>
                <ul className="flex flex-col">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.to ? (
                        <Link to={l.to} className={linkClass}>
                          {l.label}
                        </Link>
                      ) : (
                        <button type="button" className={linkClass} onClick={() => unavailable(l.label)}>
                          {l.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
            <div>
              <h2 className="text-lg leading-[30px] font-bold">Redes sociais</h2>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {SOCIAL.map((s) => (
                  <li key={s.label}>
                    <button
                      type="button"
                      aria-label={s.label}
                      onClick={() => unavailable(s.label)}
                      className="flex size-8 cursor-pointer items-center justify-center rounded-sm border border-primary text-accent hover:bg-background"
                    >
                      {s.icon}
                    </button>
                  </li>
                ))}
              </ul>
              <h2 className="mt-5 text-lg leading-[30px] font-bold">Carteiras compatíveis</h2>
              <p className="rounded-md border border-line bg-background px-2.5 py-1.5 text-[9px] whitespace-nowrap font-bold text-accent uppercase">
                MetaMask <span aria-hidden="true">&nbsp;•&nbsp;</span>
                <span className="sr-only">, </span>
                WalletConnect <span aria-hidden="true">&nbsp;•&nbsp;</span>
                <span className="sr-only">, </span>
                Coinbase
              </p>
            </div>
          </div>
        </div>
        <p className="pt-3 text-center text-sm">© 2026 Kurio. Propriedade digital para todos.</p>
      </Container>
    </footer>
  )
}
