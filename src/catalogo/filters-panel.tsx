import { useId, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import type { NftFacets } from '@/domain/schemas'
import { isEthString } from '@/lib/eth'
import type { CatalogoSearch } from './search'

const ALL = '__all__'

interface FiltersPanelProps {
  search: CatalogoSearch
  facets: NftFacets | undefined
  facetsLoading: boolean
  onChange: (patch: Partial<CatalogoSearch>) => void
}

function OptionGroup({
  title,
  options,
  value,
  onChange,
}: {
  title: string
  options: string[]
  value: string | undefined
  onChange: (value: string | undefined) => void
}) {
  const id = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-lg font-bold text-foreground">{title}</legend>
      <RadioGroup value={value ?? ALL} onValueChange={(v) => onChange(v === ALL ? undefined : v)} className="gap-2">
        {[ALL, ...options].map((option, i) => (
          <div key={option} className="flex items-center gap-2.5">
            <RadioGroupItem value={option} id={`${id}-${i}`} />
            <Label htmlFor={`${id}-${i}`} className="cursor-pointer leading-snug text-muted">
              {option === ALL ? 'Todas' : option}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </fieldset>
  )
}

/** Rascunho da faixa de preço: só vale ao acionar "Aplicar" (ADR D6). */
function PriceRange({ search, facets, onChange }: Pick<FiltersPanelProps, 'search' | 'facets' | 'onChange'>) {
  const id = useId()
  const [min, setMin] = useState(search.minPrice ?? '')
  const [max, setMax] = useState(search.maxPrice ?? '')
  const invalid = (v: string) => v.trim() !== '' && !isEthString(v.trim())
  const minError = invalid(min) ? 'Use um valor em ETH, como 0.50' : null
  const maxError = invalid(max) ? 'Use um valor em ETH, como 1.50' : null

  function apply(event: FormEvent) {
    event.preventDefault()
    if (minError || maxError) return
    onChange({ minPrice: min.trim() || undefined, maxPrice: max.trim() || undefined })
  }

  return (
    <form onSubmit={apply} noValidate aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      <h3 id={`${id}-title`} className="text-lg font-bold text-foreground">
        Faixa de preço
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-min`}>Mínimo (ETH)</Label>
          <Input
            id={`${id}-min`}
            inputMode="decimal"
            autoComplete="off"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            placeholder={facets?.minPriceEth}
            aria-invalid={minError ? true : undefined}
            aria-describedby={minError ? `${id}-min-error` : undefined}
          />
          {minError ? (
            <p id={`${id}-min-error`} className="text-xs text-danger">
              {minError}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-max`}>Máximo (ETH)</Label>
          <Input
            id={`${id}-max`}
            inputMode="decimal"
            autoComplete="off"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            placeholder={facets?.maxPriceEth}
            aria-invalid={maxError ? true : undefined}
            aria-describedby={maxError ? `${id}-max-error` : undefined}
          />
          {maxError ? (
            <p id={`${id}-max-error`} className="text-xs text-danger">
              {maxError}
            </p>
          ) : null}
        </div>
      </div>
      <Button type="submit" size="sm" className="w-fit" disabled={Boolean(minError || maxError)}>
        Aplicar
      </Button>
    </form>
  )
}

/** Controles de filtro (coleção, categoria, faixa de preço, disponibilidade), na barra lateral ou no Sheet. */
export function FiltersPanel({ search, facets, facetsLoading, onChange }: FiltersPanelProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-8">
      {facetsLoading ? (
        <div aria-hidden="true" className="flex flex-col gap-3">
          <Skeleton className="h-5 w-24" />
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-5 w-full" />
          ))}
        </div>
      ) : facets ? (
        <>
          <OptionGroup title="Coleções" options={facets.collections} value={search.collection} onChange={(collection) => onChange({ collection })} />
          <OptionGroup title="Categorias" options={facets.categories} value={search.category} onChange={(category) => onChange({ category })} />
        </>
      ) : null}
      {/* A chave recria o rascunho quando a URL muda (voltar, limpar filtros). */}
      <PriceRange key={`${search.minPrice ?? ''}|${search.maxPrice ?? ''}`} search={search} facets={facets} onChange={onChange} />
      <div className="flex items-center gap-2.5">
        <Checkbox
          id={`${id}-available`}
          checked={search.availability === 'available'}
          onCheckedChange={(checked) => onChange({ availability: checked === true ? 'available' : undefined })}
        />
        <Label htmlFor={`${id}-available`} className="cursor-pointer text-muted">
          Somente disponíveis
        </Label>
      </div>
    </div>
  )
}
