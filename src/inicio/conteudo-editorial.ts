// Conteúdo editorial estático da Início (promoções e blog "Diário da Cunhagem"). Não são respostas
// de API: o backend não tem blog nem promoções (fora do escopo do enunciado). As artes reaproveitam
// os recortes do Figma em `public/nfts/`. Ver docs/specs/home-completa.md.

export interface Promo {
  id: string
  title: string
  text: string
  image: string
  imageAlt: string
}

export const PROMOS: Promo[] = [
  {
    id: 'genesis',
    title: 'Lançamentos gênesis de edição limitada',
    text: 'Colecione edições escassas diretamente dos criadores antes da revelação pública.',
    image: '/nfts/emerald-ape-042.png',
    imageAlt: 'Macaco de óculos redondos e jaqueta verde',
  },
  {
    id: 'selecionada',
    title: 'Arte digital selecionada e muito mais',
    text: 'Explore novos artistas, coleções verificadas e obras digitais.',
    image: '/nfts/neon-vessel-552.png',
    imageAlt: 'Macaco de pelagem escura com gola alta verde',
  },
]

export interface BlogPost {
  id: string
  date: string
  readingMinutes: number
  title: string
  excerpt: string
  image: string
  imageAlt: string
}

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'propriedade',
    date: '12 de setembro',
    readingMinutes: 6,
    title: 'Como funciona a propriedade de NFTs',
    excerpt: 'Aprenda a colecionar, negociar e verificar ativos digitais.',
    image: '/nfts/neon-vessel-552.png',
    imageAlt: 'Macaco de pelagem escura com gola alta verde',
  },
  {
    id: 'artistas',
    date: '13 de setembro',
    readingMinutes: 2,
    title: '10 artistas digitais para acompanhar',
    excerpt: 'Conheça criadores que moldam a cultura digital.',
    image: '/nfts/emerald-ape-042.png',
    imageAlt: 'Macaco de óculos redondos e jaqueta verde',
  },
  {
    id: 'raridade',
    date: '15 de setembro',
    readingMinutes: 3,
    title: 'Raridade, atributos e procedência',
    excerpt: 'Entenda raridade, procedência, direitos autorais e utilidade.',
    image: '/nfts/sage-nomad-009.png',
    imageAlt: 'Macaco cinza de chapéu verde e moletom roxo',
  },
  {
    id: 'carteira',
    date: '15 de setembro',
    readingMinutes: 2,
    title: 'Como proteger sua carteira',
    excerpt: 'Proteja sua carteira, seus ativos e sua identidade.',
    image: '/nfts/golden-beat-207.png',
    imageAlt: 'Macaco alaranjado com fones de ouvido verdes',
  },
]
