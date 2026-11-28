// Classes compartilhadas entre conteúdo e skeleton para preservar as dimensões (sem deslocamento de layout).
// Medidas do Figma a 1440: tabela 782 px + 86 px + resumo 332 px; linha de 70 px com passo de 82 px.
export const PAGE_GRID = 'mt-1 lg:grid lg:grid-cols-[minmax(0,1fr)_332px] lg:items-start lg:gap-x-[86px]'
export const ROW_COLS = 'lg:grid-cols-[70px_241px_138px_136px_153px_1fr]'
export const ROW_CLASS = `grid min-h-[100px] grid-cols-[100px_minmax(0,1fr)_auto] items-center gap-x-4 overflow-hidden rounded-md bg-surface lg:h-[70px] lg:min-h-0 ${ROW_COLS}`
export const LIST_CLASS = 'flex flex-col gap-5 lg:mt-3 lg:gap-3'
export const SUMMARY_CLASS = 'mt-8 rounded-t-3xl bg-surface px-6 pt-6 pb-8 lg:mt-0 lg:rounded-none lg:bg-transparent lg:p-0'
