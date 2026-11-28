// Grade do detalhe (Figma 1440): miniaturas 100 px (x 120), imagem 444 px (x 248) e informações (x 725).
export const LAYOUT_CLASS = 'grid gap-6 lg:grid-cols-[100px_444px_minmax(0,1fr)] lg:gap-x-7'
/** No desktop a galeria "some" para que miniaturas e imagem sejam colunas da grade; no mobile empilha. */
export const GALLERY_CLASS = 'flex flex-col gap-4 lg:contents'
