import { useState, type ReactNode } from 'react'
import { Heart, Minus, Plus, Trash2 } from 'lucide-react'
import { Container } from '@/components/layout/container'
import { Header } from '@/components/layout/header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Pagination } from '@/components/ui/pagination'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { UnavailableButton, UnavailableNotice } from '@/components/ui/unavailable'

const SWATCHES = [
  ['background', 'bg-background'],
  ['surface', 'bg-surface'],
  ['surface-strong', 'bg-surface-strong'],
  ['primary', 'bg-primary'],
  ['accent', 'bg-accent'],
  ['line', 'bg-line'],
  ['border', 'bg-border'],
  ['foreground', 'bg-foreground'],
  ['muted', 'bg-muted'],
  ['old-price', 'bg-old-price'],
  ['danger', 'bg-danger'],
  ['success', 'bg-success'],
] as const

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="border-b border-line/60 pb-2 text-xl font-bold text-accent">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** Página de referência visual dos tokens e componentes (usada na comparação com o Figma). */
export function Styleguide() {
  const { toast } = useToast()
  const [page, setPage] = useState(1)
  const [qty, setQty] = useState(2)

  return (
    <Container className="flex flex-col gap-12 py-10">
      <div>
        <h1 className="text-3xl font-bold">Styleguide</h1>
        <p className="mt-1 text-muted">Tokens e componentes do design system Kurio.</p>
      </div>

      <Section id="sg-cores" title="Cores">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {SWATCHES.map(([name, cls]) => (
            <li key={name} className="flex flex-col gap-1.5 text-xs">
              <span className={`h-14 rounded-md border border-line/40 ${cls}`} />
              {name}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="sg-tipografia" title="Tipografia (Roboto Mono)">
        <p className="text-5xl font-bold">SEJA DONO DO FUTURO</p>
        <p className="text-2xl font-bold">Diário da Cunhagem</p>
        <p className="text-lg font-bold">Seus NFTs</p>
        <p className="text-base">Emerald Ape #042</p>
        <p className="text-base font-bold text-accent">1.19 ETH <span className="font-normal text-old-price">2.29 ETH</span></p>
        <p className="text-sm text-muted">Descubra NFTs selecionados de criadores emergentes e consagrados.</p>
      </Section>

      <Section id="sg-botoes" title="Botões">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Explorar</Button>
          <Button variant="outline">
            <Heart aria-hidden="true" /> Favoritar
          </Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="link">Continuar explorando</Button>
          <Button variant="destructive">
            <Trash2 aria-hidden="true" /> Remover
          </Button>
          <Button disabled>Desabilitado</Button>
          <Button size="sm">Aplicar</Button>
          <Button size="lg">Confirmar compra</Button>
        </div>
        <div className="flex items-center gap-3">
          <Button size="icon" className="rounded-full" aria-label="Diminuir" onClick={() => setQty((q) => Math.max(1, q - 1))}>
            <Minus aria-hidden="true" />
          </Button>
          <output aria-live="polite" aria-label="Quantidade" className="w-6 text-center">
            {qty}
          </output>
          <Button size="icon" className="rounded-full" aria-label="Aumentar" onClick={() => setQty((q) => q + 1)}>
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </Section>

      <Section id="sg-form" title="Formulário">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-name" required>
              Nome de exibição
            </Label>
            <Input id="sg-name" placeholder="Seu nome" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-email" required>
              E-mail
            </Label>
            <Input id="sg-email" type="email" aria-invalid="true" aria-describedby="sg-email-err" defaultValue="invalido" />
            <p id="sg-email-err" className="text-sm text-danger">
              Informe um e-mail válido
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-net">Rede</Label>
            <Select>
              <SelectTrigger id="sg-net">
                <SelectValue placeholder="Selecione uma rede" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ethereum">Ethereum</SelectItem>
                <SelectItem value="polygon">Polygon</SelectItem>
                <SelectItem value="base">Base</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-note">Observação do colecionador (opcional)</Label>
            <Textarea id="sg-note" />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="sg-check" />
            <Label htmlFor="sg-check">Usar outra carteira?</Label>
          </div>
          <RadioGroup defaultValue="coinbase" aria-label="Carteira">
            {[
              ['metamask', 'MetaMask'],
              ['coinbase', 'Coinbase Wallet'],
            ].map(([value, label]) => (
              <div key={value} className="flex items-center gap-2">
                <RadioGroupItem id={`sg-r-${value}`} value={value!} />
                <Label htmlFor={`sg-r-${value}`}>{label}</Label>
              </div>
            ))}
          </RadioGroup>
        </div>
      </Section>

      <Section id="sg-badges" title="Badges, tooltip e aviso fora de escopo">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>Raro</Badge>
          <Badge variant="outline">1/50</Badge>
          <Badge variant="muted">Esgotado</Badge>
          <Badge variant="success">Confirmado</Badge>
          <Badge variant="danger">Recusado</Badge>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm">
                Passe o mouse
              </Button>
            </TooltipTrigger>
            <TooltipContent>Dica acessível por foco e hover</TooltipContent>
          </Tooltip>
          <UnavailableButton variant="outline" feature="Suporte">
            Suporte
          </UnavailableButton>
        </div>
        <UnavailableNotice feature="Esta seção" />
      </Section>

      <Section id="sg-tabs" title="Abas">
        <Tabs defaultValue="todos">
          <TabsList aria-label="Filtro de NFTs">
            <TabsTrigger value="todos">Todos os NFTs</TabsTrigger>
            <TabsTrigger value="novos">Novos lançamentos</TabsTrigger>
            <TabsTrigger value="alta">Em alta</TabsTrigger>
          </TabsList>
          <TabsContent value="todos">Conteúdo de Todos os NFTs.</TabsContent>
          <TabsContent value="novos">Conteúdo de Novos lançamentos.</TabsContent>
          <TabsContent value="alta">Conteúdo de Em alta.</TabsContent>
        </Tabs>
      </Section>

      <Section id="sg-overlays" title="Diálogo, drawer e aviso (toast)">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Abrir diálogo</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Entrar</DialogTitle>
                <DialogDescription>Entre para gerenciar sua carteira, coleção e perfil de criador.</DialogDescription>
              </DialogHeader>
              <Input aria-label="E-mail" placeholder="contato@email.com" />
              <DialogFooter>
                <Button>Entrar</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Abrir drawer (filtros)</Button>
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle>Filtros</SheetTitle>
                <SheetDescription>Coleções, faixa de preço e rede.</SheetDescription>
              </SheetHeader>
            </SheetContent>
          </Sheet>
          <Button variant="outline" onClick={() => toast({ title: 'Item adicionado ao carrinho', variant: 'success' })}>
            Toast de sucesso
          </Button>
          <Button variant="outline" onClick={() => toast({ title: 'Falha ao atualizar', description: 'Tente novamente.', variant: 'error' })}>
            Toast de erro
          </Button>
        </div>
      </Section>

      <Section id="sg-skeleton" title="Skeleton (shimmer; sem movimento com prefers-reduced-motion)">
        <div className="grid max-w-3xl grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="aspect-square w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      </Section>

      <Section id="sg-paginacao" title="Paginação e cards">
        <Pagination page={page} pageCount={4} onPageChange={setPage} />
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Emerald Ape #042</CardTitle>
              <CardDescription>Kurio Apes</CardDescription>
            </CardHeader>
            <CardContent className="font-bold text-accent">1.19 ETH</CardContent>
          </Card>
        </div>
      </Section>

      <Section id="sg-header" title="Header com carrinho (6 itens)">
        <div className="overflow-hidden rounded-lg border border-line/40">
          <Header cartCount={6} />
        </div>
      </Section>
    </Container>
  )
}
