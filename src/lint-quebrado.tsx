import { useState } from 'react'

export function LintQuebrado({ ativo }: { ativo: boolean }) {
  if (ativo) {
    useState(0)
  }
  return null
}
