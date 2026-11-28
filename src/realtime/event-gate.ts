// Descarta eventos duplicados (eventId) e antigos (version <= a versão já conhecida do recurso).
export interface GateEvent {
  eventId: string
  version: number
  resource: { type: string; id: string }
}

const MAX_SEEN = 2000

export class EventGate {
  private seen = new Set<string>()
  private versions = new Map<string, number>()

  private key(type: string, id: string) {
    return `${type}:${id}`
  }

  /** true se o evento deve ser aplicado; registra o evento e a versão. */
  accept(event: GateEvent): boolean {
    if (this.seen.has(event.eventId)) return false
    this.seen.add(event.eventId)
    if (this.seen.size > MAX_SEEN) {
      const oldest = this.seen.values().next().value
      if (oldest !== undefined) this.seen.delete(oldest)
    }
    const key = this.key(event.resource.type, event.resource.id)
    const known = this.versions.get(key)
    if (known !== undefined && event.version <= known) return false
    this.versions.set(key, event.version)
    return true
  }

  /** Registra a versão vista via REST para que eventos mais antigos sejam descartados. */
  observe(type: string, id: string, version: number): void {
    const key = this.key(type, id)
    const known = this.versions.get(key)
    if (known === undefined || version > known) this.versions.set(key, version)
  }

  versionOf(type: string, id: string): number | undefined {
    return this.versions.get(this.key(type, id))
  }

  reset(): void {
    this.seen.clear()
    this.versions.clear()
  }
}
