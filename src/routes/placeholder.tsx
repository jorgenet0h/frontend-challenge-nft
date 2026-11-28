import { Container } from '@/components/layout/container'

/** Tela provisória: título + nota da fatia que a implementa. */
export function Placeholder({ title, note }: { title: string; note?: string }) {
  return (
    <Container className="py-12">
      <h1 className="text-2xl font-bold">{title}</h1>
      {note ? <p className="mt-2 text-muted">{note}</p> : null}
    </Container>
  )
}
