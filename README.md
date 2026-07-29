# CineTrailers 4K

Site público de trailers oficiais de cinema em HD e 4K, com catálogo alimentado
pelas APIs do TMDB e do YouTube.

## Funcionalidades

- Filmes em exibição e próximos lançamentos em Portugal
- Trailers oficiais incorporados do YouTube
- Pesquisa e filtros por género e qualidade
- Metadados, cartazes e imagens do TMDB
- Interface responsiva para computador e telemóvel

## Executar localmente

Requisitos:

- Node.js 22.13 ou superior
- Uma chave da API do TMDB
- Uma chave da YouTube Data API v3

Instala as dependências:

```bash
npm install
```

Copia o ficheiro de exemplo:

```bash
cp .env.example .env.local
```

Preenche as duas chaves em `.env.local` e inicia o projeto:

```bash
npm run dev
```

O site ficará disponível no endereço indicado pelo terminal.

## Variáveis de ambiente

| Variável | Finalidade |
| --- | --- |
| `TMDB_API_KEY` | Filmes, datas, géneros, cartazes e trailers associados |
| `YOUTUBE_API_KEY` | Duração, qualidade, visualizações e disponibilidade dos vídeos |

As chaves reais não fazem parte deste repositório. Em produção, adiciona-as nas
variáveis de ambiente da plataforma onde publicares o site.

## Publicação

O projeto usa Next.js, React, Vinext e Cloudflare Workers. O comando
`npm run build` produz e valida o pacote de produção.

## Créditos e dados

Este produto utiliza a API do TMDB, mas não é apoiado nem certificado pelo TMDB.
Os vídeos são reproduzidos através do YouTube e continuam sujeitos aos termos
dos respetivos fornecedores.
