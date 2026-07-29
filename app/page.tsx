"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";

type Trailer = {
  id?: number;
  title: string;
  originalTitle: string;
  year: number;
  releaseDate?: string;
  releaseType?: "now-playing" | "upcoming";
  genre: string;
  quality: "4K" | "HD";
  audio: "5.1" | "Stereo";
  duration: string;
  videoId: string;
  studio: string;
  description: string;
  thumbnailUrl?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  popularity?: number;
  views?: number;
  featured?: boolean;
};

type ApiResponse = {
  trailers?: Trailer[];
  updatedAt?: string;
  error?: string;
};

const fallbackTrailers: Trailer[] = [
  {
    title: "Dune: Parte Dois",
    originalTitle: "Dune: Part Two",
    year: 2024,
    genre: "Ficção científica",
    quality: "4K",
    audio: "5.1",
    duration: "2:25",
    videoId: "Way9Dexny3w",
    studio: "Warner Bros. Pictures",
    description:
      "Paul Atreides une-se a Chani e aos Fremen enquanto procura vingança contra os conspiradores que destruíram a sua família.",
    featured: true,
  },
  {
    title: "Superman",
    originalTitle: "Superman",
    year: 2025,
    genre: "Ação",
    quality: "4K",
    audio: "5.1",
    duration: "2:58",
    videoId: "Ox8ZLF6cGM0",
    studio: "DC",
    description:
      "O novo capítulo cinematográfico do Homem de Aço equilibra a herança kryptoniana com a humanidade de Clark Kent.",
  },
  {
    title: "Mickey 17",
    originalTitle: "Mickey 17",
    year: 2025,
    genre: "Ficção científica",
    quality: "4K",
    audio: "5.1",
    duration: "2:20",
    videoId: "osYpGSz_0i4",
    studio: "Warner Bros. Pictures",
    description:
      "Um trabalhador descartável numa missão espacial descobre que a sua substituição já foi criada antes de ele desaparecer.",
  },
  {
    title: "Oppenheimer",
    originalTitle: "Oppenheimer",
    year: 2023,
    genre: "Drama",
    quality: "4K",
    audio: "5.1",
    duration: "3:07",
    videoId: "uYPbbksJxIg",
    studio: "Universal Pictures",
    description:
      "A história do físico J. Robert Oppenheimer e do projeto que mudou para sempre o curso da História.",
  },
  {
    title: "Top Gun: Maverick",
    originalTitle: "Top Gun: Maverick",
    year: 2022,
    genre: "Ação",
    quality: "4K",
    audio: "5.1",
    duration: "2:12",
    videoId: "qSqVVswa420",
    studio: "Paramount Pictures",
    description:
      "Maverick regressa à academia para preparar um destacamento de pilotos para uma missão quase impossível.",
  },
  {
    title: "O Robot Selvagem",
    originalTitle: "The Wild Robot",
    year: 2024,
    genre: "Animação",
    quality: "HD",
    audio: "Stereo",
    duration: "2:37",
    videoId: "67vbA5ZJdKQ",
    studio: "Universal Pictures",
    description:
      "Um robot naufraga numa ilha desabitada e aprende gradualmente a adaptar-se à natureza e aos animais.",
  },
  {
    title: "Interstellar",
    originalTitle: "Interstellar",
    year: 2014,
    genre: "Ficção científica",
    quality: "4K",
    audio: "5.1",
    duration: "2:54",
    videoId: "zSWdZVtXT7E",
    studio: "Paramount Pictures",
    description:
      "Uma equipa de exploradores atravessa um buraco de minhoca no espaço para procurar um novo futuro para a humanidade.",
  },
  {
    title: "The Batman",
    originalTitle: "The Batman",
    year: 2022,
    genre: "Crime",
    quality: "4K",
    audio: "5.1",
    duration: "2:39",
    videoId: "mqqft2x_Aa4",
    studio: "Warner Bros. Pictures",
    description:
      "Batman segue uma série de pistas deixadas por um assassino que expõe a corrupção mais profunda de Gotham.",
  },
  {
    title: "Avatar: O Caminho da Água",
    originalTitle: "Avatar: The Way of Water",
    year: 2022,
    genre: "Aventura",
    quality: "4K",
    audio: "5.1",
    duration: "2:28",
    videoId: "d9MyW72ELq0",
    studio: "20th Century Studios",
    description:
      "A família Sully enfrenta novos perigos em Pandora e encontra refúgio junto de um clã ligado aos oceanos.",
  },
  {
    title: "Gladiador II",
    originalTitle: "Gladiator II",
    year: 2024,
    genre: "Ação",
    quality: "HD",
    audio: "5.1",
    duration: "3:09",
    videoId: "4rgYUipGJNo",
    studio: "Paramount Pictures",
    description:
      "Anos depois da morte de Maximus, Lucius entra no Coliseu e procura força no passado para devolver a glória a Roma.",
  },
];

function PlayIcon() {
  return <span aria-hidden="true">▶</span>;
}

function Thumbnail({
  trailer,
  eager = false,
}: {
  trailer: Trailer;
  eager?: boolean;
}) {
  return (
    <img
      src={
        trailer.thumbnailUrl ??
        trailer.backdropUrl ??
        `https://i.ytimg.com/vi/${trailer.videoId}/hqdefault.jpg`
      }
      alt=""
      loading={eager ? "eager" : "lazy"}
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
    />
  );
}

export default function Home() {
  const [trailers, setTrailers] = useState<Trailer[]>(fallbackTrailers);
  const [dataStatus, setDataStatus] = useState<"loading" | "live" | "fallback">(
    "loading",
  );
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState("Todos");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Trailer | null>(null);
  const [sort, setSort] = useState<"recent" | "az">("recent");
  const [favorites, setFavorites] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  const featuredTrailer = trailers[0] ?? fallbackTrailers[0];
  const filters = useMemo(() => {
    const genres = [...new Set(trailers.map((trailer) => trailer.genre))].slice(0, 5);
    return ["Todos", "4K", "HD", ...genres];
  }, [trailers]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/trailers", { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json()) as ApiResponse;
        if (!response.ok || !payload.trailers?.length) {
          throw new Error(payload.error ?? "Catálogo indisponível");
        }
        return payload;
      })
      .then((payload) => {
        setTrailers(payload.trailers ?? fallbackTrailers);
        setUpdatedAt(payload.updatedAt ?? null);
        setDataStatus("live");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setDataStatus("fallback");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = window.localStorage.getItem("cinetrailers-favorites");
      if (saved) {
        try {
          setFavorites(JSON.parse(saved));
        } catch {
          window.localStorage.removeItem("cinetrailers-favorites");
        }
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = selected ? "hidden" : "";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [selected]);

  const visibleTrailers = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("pt");
    const filtered = trailers.filter((trailer) => {
      const matchesFilter =
        activeFilter === "Todos" ||
        trailer.quality === activeFilter ||
        trailer.genre === activeFilter;
      const searchable =
        `${trailer.title} ${trailer.originalTitle} ${trailer.genre} ${trailer.studio}`.toLocaleLowerCase(
          "pt",
        );
      return matchesFilter && (!normalizedQuery || searchable.includes(normalizedQuery));
    });

    return [...filtered].sort((a, b) =>
      sort === "recent"
        ? b.year - a.year
        : a.title.localeCompare(b.title, "pt"),
    );
  }, [activeFilter, query, sort, trailers]);

  const toggleFavorite = (title: string) => {
    setFavorites((current) => {
      const next = current.includes(title)
        ? current.filter((item) => item !== title)
        : [...current, title];
      window.localStorage.setItem("cinetrailers-favorites", JSON.stringify(next));
      return next;
    });
  };

  const focusSearch = () => {
    document.querySelector("#biblioteca")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => searchRef.current?.focus(), 450);
  };

  return (
    <main>
      <header className="siteHeader">
        <a className="brand" href="#" aria-label="CineTrailers 4K — início">
          <span className="brandMark">C</span>
          <span>
            CINE<span>TRAILERS</span>
          </span>
          <em>4K</em>
        </a>

        <nav aria-label="Navegação principal">
          <a className="active" href="#destaques">Destaques</a>
          <a href="#recentes">Recentes</a>
          <a href="#mais-vistos">Mais vistos</a>
          <a href="#biblioteca">Biblioteca</a>
          <a href="#4k">Ultra HD</a>
        </nav>

        <button className="searchButton" type="button" onClick={focusSearch}>
          <span aria-hidden="true">⌕</span>
          Pesquisar
        </button>
      </header>

      <section className="hero" id="destaques">
        <div className="heroBackdrop" aria-hidden="true" />
        <div className="heroContent">
          <p className="eyebrow">
            <span />{" "}
            {dataStatus === "loading"
              ? "A atualizar catálogo"
              : dataStatus === "live"
                ? "Atualizado automaticamente"
                : "Seleção editorial"}
          </p>
          <h1>IMAGENS GRANDES.<br /><strong>TRAILERS MAIORES.</strong></h1>
          <p className="heroCopy">
            Descobre trailers oficiais em alta definição, organizados para
            encontrares rapidamente a melhor versão disponível.
          </p>
          <div className="heroActions">
            <button
              className="primaryButton"
              type="button"
              onClick={() => setSelected(featuredTrailer)}
            >
              <PlayIcon /> Ver trailer
            </button>
            <a className="secondaryButton" href="#biblioteca">Explorar biblioteca</a>
          </div>
          <div className="heroMeta" aria-label="Detalhes do trailer em destaque">
            <span className="qualityPill">{featuredTrailer.quality}</span>
            <span>{featuredTrailer.year}</span>
            <span>{featuredTrailer.genre}</span>
            <span>Áudio {featuredTrailer.audio}</span>
          </div>
        </div>

        <button
          className="heroPoster"
          type="button"
          aria-label={`Reproduzir ${featuredTrailer.title}`}
          onClick={() => setSelected(featuredTrailer)}
        >
          <Thumbnail trailer={featuredTrailer} eager />
          <div className="posterShade" />
          <span className="heroPlay"><PlayIcon /></span>
          <span className="posterCaption">
            <span>
              {featuredTrailer.releaseType === "upcoming"
                ? "Próximo lançamento"
                : "Trailer oficial"}
            </span>
            <strong>{featuredTrailer.title.toLocaleUpperCase("pt")}</strong>
          </span>
        </button>
      </section>

      <section className="statsStrip" aria-label="Estatísticas da biblioteca">
        <div><strong>{trailers.length}</strong><span>Trailers oficiais</span></div>
        <div><strong>{trailers.filter((item) => item.quality === "4K").length}</strong><span>Seleções em 4K</span></div>
        <div>
          <strong>{dataStatus === "live" ? "API" : "10"}</strong>
          <span>{dataStatus === "live" ? "Dados em direto" : "Seleção editorial"}</span>
        </div>
        <div>
          <strong>{dataStatus === "live" ? "24/7" : "100%"}</strong>
          <span>{dataStatus === "live" ? "Atualização automática" : "Fontes oficiais"}</span>
        </div>
      </section>

      <section className="catalogue" id="biblioteca">
        <div className="sectionHeading">
          <div>
            <p className="eyebrow">
              <span />{" "}
              {dataStatus === "live"
                ? "TMDB + YouTube Data API"
                : dataStatus === "loading"
                  ? "A carregar novidades"
                  : "Arquivo de cinema"}
            </p>
            <h2>Biblioteca de trailers</h2>
          </div>
          <p className="resultCount">
            {visibleTrailers.length} {visibleTrailers.length === 1 ? "resultado" : "resultados"}
          </p>
        </div>

        <div className="catalogueTools">
          <label className="searchField">
            <span aria-hidden="true">⌕</span>
            <span className="srOnly">Pesquisar por título, género ou estúdio</span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Pesquisar por título, género ou estúdio…"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Limpar pesquisa">
                ×
              </button>
            )}
          </label>

          <label className="sortField">
            <span>Ordenar</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as "recent" | "az")}
            >
              <option value="recent">Mais recentes</option>
              <option value="az">A–Z</option>
            </select>
          </label>
        </div>

        <div className="filterRow" aria-label="Filtrar biblioteca">
          {filters.map((filter) => (
            <button
              type="button"
              className={activeFilter === filter ? "selected" : ""}
              aria-pressed={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
              key={filter}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="trailerGrid" id="recentes">
          {visibleTrailers.map((trailer, index) => (
            <article className="trailerCard" key={trailer.title}>
              <button
                className="thumbnail"
                type="button"
                onClick={() => setSelected(trailer)}
                aria-label={`Ver trailer de ${trailer.title}`}
              >
                <Thumbnail trailer={trailer} eager={index < 4} />
                <span className="cardQuality">{trailer.quality}</span>
                {trailer.releaseType === "upcoming" && (
                  <span className="releaseBadge">Em breve</span>
                )}
                <span className="playCircle"><PlayIcon /></span>
                <span className="duration">{trailer.duration}</span>
              </button>
              <button
                className={`favoriteButton ${favorites.includes(trailer.title) ? "isFavorite" : ""}`}
                type="button"
                aria-label={
                  favorites.includes(trailer.title)
                    ? `Remover ${trailer.title} dos favoritos`
                    : `Adicionar ${trailer.title} aos favoritos`
                }
                aria-pressed={favorites.includes(trailer.title)}
                onClick={() => toggleFavorite(trailer.title)}
              >
                {favorites.includes(trailer.title) ? "♥" : "♡"}
              </button>
              <div className="cardBody">
                <h3>{trailer.title}</h3>
                <p>{trailer.year} <span>•</span> {trailer.genre}</p>
                <div>
                  <span>{trailer.studio}</span>
                  <span>Áudio {trailer.audio}</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {visibleTrailers.length === 0 && (
          <div className="emptyState">
            <strong>Nenhum trailer encontrado</strong>
            <p>Experimenta outro título ou limpa os filtros.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveFilter("Todos");
              }}
            >
              Limpar pesquisa
            </button>
          </div>
        )}
      </section>

      <section className="rankedSection" id="mais-vistos">
        <div className="rankedHeading">
          <p className="eyebrow"><span /> Seleção da semana</p>
          <h2>Essenciais em alta definição</h2>
          <p>
            {dataStatus === "live"
              ? "Os trailers recentes com maior interesse, confirmados diretamente pela API do YouTube."
              : "Cinco trailers que mostram o impacto de uma imagem cuidada e de uma grande experiência cinematográfica."}
          </p>
        </div>
        <div className="rankingList">
          {[...trailers]
            .sort((a, b) => (b.views ?? b.popularity ?? 0) - (a.views ?? a.popularity ?? 0))
            .slice(0, 5)
            .map((trailer, index) => (
            <button type="button" onClick={() => setSelected(trailer)} key={trailer.title}>
              <strong>0{index + 1}</strong>
              <span>
                <b>{trailer.title}</b>
                <small>{trailer.year} · {trailer.quality} · {trailer.genre}</small>
              </span>
              <em><PlayIcon /></em>
            </button>
          ))}
        </div>
      </section>

      <section className="ultraBanner" id="4k">
        <div>
          <p className="eyebrow"><span /> Ultra HD</p>
          <h2>Um arquivo pensado para o grande ecrã.</h2>
          <p>
            Filtra por 4K, identifica o áudio disponível e abre o trailer sem
            sair da biblioteca.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveFilter("4K");
            document.querySelector("#biblioteca")?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          Explorar todos em 4K <span aria-hidden="true">→</span>
        </button>
      </section>

      <footer>
        <a className="brand footerBrand" href="#">
          <span className="brandMark">C</span>
          <span>CINE<span>TRAILERS</span></span>
          <em>4K</em>
        </a>
        <p>
          {dataStatus === "live"
            ? `Catálogo atualizado por TMDB e YouTube${updatedAt ? ` · ${new Date(updatedAt).toLocaleDateString("pt-PT")}` : ""}.`
            : "Vídeos apresentados através das fontes oficiais. A resolução final depende da disponibilidade do vídeo e do dispositivo."}
        </p>
        <span>© 2026 CineTrailers 4K</span>
      </footer>

      {selected && (
        <div
          className="modalBackdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            className="trailerModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <button
              className="modalClose"
              type="button"
              aria-label="Fechar trailer"
              onClick={() => setSelected(null)}
            >
              ×
            </button>
            <div className="videoFrame">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${selected.videoId}?autoplay=1&rel=0`}
                title={`Trailer oficial de ${selected.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            <div className="modalBody">
              <div className="modalTitle">
                <div>
                  <span>{selected.originalTitle}</span>
                  <h2 id="modal-title">{selected.title}</h2>
                </div>
                <span className="qualityPill">{selected.quality}</span>
              </div>
              <p>{selected.description}</p>
              <div className="modalMeta">
                <span>{selected.year}</span>
                <span>{selected.genre}</span>
                <span>{selected.duration}</span>
                <span>Áudio {selected.audio}</span>
                <span>{selected.studio}</span>
              </div>
              <div className="modalFooter">
                <p>
                  Se o vídeo integrado não estiver disponível, abre a fonte
                  oficial.
                </p>
                <a
                  href={`https://www.youtube.com/watch?v=${selected.videoId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir fonte oficial <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
