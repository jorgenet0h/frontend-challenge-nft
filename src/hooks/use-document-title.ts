import { useEffect } from 'react'

export const APP_NAME = 'Kurio'
export const HOME_TITLE = 'Kurio | Marketplace de NFTs'

/** Título de página: "<tela> | Kurio". Sem `title`, mantém o atual (ex.: enquanto os dados carregam). */
export function formatTitle(title: string): string {
  return `${title} | ${APP_NAME}`
}

/** Define `document.title` da rota (cada tela chama o seu; a Início usa o título padrão do site). */
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (title) document.title = title === HOME_TITLE ? title : formatTitle(title)
  }, [title])
}
