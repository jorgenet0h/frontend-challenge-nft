import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cartNotices, type CartNotice } from './cart-notices'

/** Avisos de mudança de preço/disponibilidade (região `role="status"`), usados no carrinho e no checkout. */
export function CartNoticesPanel({ notices }: { notices: CartNotice[] }) {
  return (
    <section role="status" aria-label="Avisos do carrinho" className={notices.length ? 'mt-4 space-y-2' : undefined}>
      {notices.map((n) => (
        <div key={n.id} className="flex items-start justify-between gap-3 rounded-md border border-accent/60 bg-surface px-4 py-3 text-sm">
          <p>{n.message}</p>
          <Button variant="ghost" size="icon-sm" aria-label="Dispensar aviso" onClick={() => cartNotices.dismiss(n.id)}>
            <X aria-hidden="true" className="size-4" />
          </Button>
        </div>
      ))}
    </section>
  )
}
