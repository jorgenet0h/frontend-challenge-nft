import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Button } from './button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog'
import { Skeleton } from './skeleton'

describe('Skeleton', () => {
  it('respeita prefers-reduced-motion (motion-reduce:animate-none) e preserva dimensões', () => {
    render(<Skeleton data-testid="sk" className="h-64 w-full" />)
    const el = screen.getByTestId('sk')
    expect(el.className).toContain('motion-reduce:animate-none')
    expect(el.className).toContain('animate-shimmer')
    expect(el.className).toContain('h-64')
    expect(el).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('Dialog', () => {
  it('abre, expõe role=dialog com título e fecha com Esc devolvendo o foco', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Abrir</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Entrar</DialogTitle>
          <DialogDescription>Descrição</DialogDescription>
        </DialogContent>
      </Dialog>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(screen.getByRole('dialog', { name: 'Entrar' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus()
  })
})
