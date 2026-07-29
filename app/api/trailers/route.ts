type TmdbMovie = {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  release_date: string;
  genre_ids: number[];
  poster_path: string | null;
  backdrop_path: string | null;
  popularity: number;
};

type TmdbMovieList = {
  results: TmdbMovie[];
};

type TmdbGenreList = {
  genres: Array<{ id: number; name: string }>;
};

type TmdbVideo = {
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
  size: number;
  published_at: string;
};

type TmdbVideoList = {
  results: TmdbVideo[];
};

type YouTubeVideo = {
  id: string;
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      high?: { url: string };
      standard?: { url: string };
      maxres?: { url: string };
    };
  };
  contentDetails: {
    duration: string;
    definition: "hd" | "sd";
  };
  status: {
    embeddable: boolean;
    privacyStatus: string;
  };
  statistics?: {
    viewCount?: string;
  };
};

type YouTubeVideoList = {
  items: YouTubeVideo[];
};

type Candidate = {
  movie: TmdbMovie;
  video: TmdbVideo;
  releaseType: "now-playing" | "upcoming";
};

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

function apiResponse(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control":
        status === 200
          ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
          : "no-store",
    },
  });
}

async function tmdbRequest<T>(
  path: string,
  apiKey: string,
  params: Record<string, string> = {},
): Promise<T> {
  const search = new URLSearchParams({
    api_key: apiKey,
    language: "pt-PT",
    ...params,
  });
  const response = await fetch(`${TMDB_BASE}${path}?${search.toString()}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`TMDB respondeu com ${response.status}`);
  }

  return response.json() as Promise<T>;
}

function chooseTrailer(videos: TmdbVideo[]) {
  return videos
    .filter(
      (video) =>
        video.site.toLocaleLowerCase() === "youtube" &&
        video.type.toLocaleLowerCase() === "trailer",
    )
    .sort((a, b) => {
      if (a.official !== b.official) return Number(b.official) - Number(a.official);
      if (a.size !== b.size) return b.size - a.size;
      return b.published_at.localeCompare(a.published_at);
    })[0];
}

function formatDuration(isoDuration: string) {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return "—";
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
}

async function findMovieTrailer(movie: TmdbMovie, tmdbKey: string) {
  const portuguese = await tmdbRequest<TmdbVideoList>(
    `/movie/${movie.id}/videos`,
    tmdbKey,
  );
  const localizedTrailer = chooseTrailer(portuguese.results);
  if (localizedTrailer) return localizedTrailer;

  const english = await tmdbRequest<TmdbVideoList>(
    `/movie/${movie.id}/videos`,
    tmdbKey,
    { language: "en-US" },
  );
  return chooseTrailer(english.results);
}

export async function GET() {
  const tmdbKey = process.env.TMDB_API_KEY;
  const youtubeKey = process.env.YOUTUBE_API_KEY;

  if (!tmdbKey || !youtubeKey) {
    return apiResponse(
      {
        error: "A integração ainda não está configurada.",
        configured: {
          tmdb: Boolean(tmdbKey),
          youtube: Boolean(youtubeKey),
        },
      },
      503,
    );
  }

  try {
    const [nowPlaying, upcoming, genreData] = await Promise.all([
      tmdbRequest<TmdbMovieList>("/movie/now_playing", tmdbKey, {
        region: "PT",
        page: "1",
      }),
      tmdbRequest<TmdbMovieList>("/movie/upcoming", tmdbKey, {
        region: "PT",
        page: "1",
      }),
      tmdbRequest<TmdbGenreList>("/genre/movie/list", tmdbKey),
    ]);

    const seen = new Set<number>();
    const movies = [
      ...nowPlaying.results.map((movie) => ({
        movie,
        releaseType: "now-playing" as const,
      })),
      ...upcoming.results.map((movie) => ({
        movie,
        releaseType: "upcoming" as const,
      })),
    ]
      .filter(({ movie }) => {
        if (seen.has(movie.id)) return false;
        seen.add(movie.id);
        return Boolean(movie.release_date && movie.title);
      })
      .slice(0, 16);

    const candidates = (
      await Promise.all(
        movies.map(async ({ movie, releaseType }) => {
          try {
            const video = await findMovieTrailer(movie, tmdbKey);
            return video ? ({ movie, video, releaseType } satisfies Candidate) : null;
          } catch {
            return null;
          }
        }),
      )
    ).filter((candidate): candidate is Candidate => candidate !== null);

    if (candidates.length === 0) {
      return apiResponse({ error: "Não foram encontrados trailers recentes." }, 502);
    }

    const videoIds = [...new Set(candidates.map(({ video }) => video.key))];
    const youtubeSearch = new URLSearchParams({
      key: youtubeKey,
      part: "snippet,contentDetails,status,statistics",
      id: videoIds.join(","),
      fields:
        "items(id,snippet(title,channelTitle,thumbnails),contentDetails(duration,definition),status(embeddable,privacyStatus),statistics(viewCount))",
    });
    const youtubeResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?${youtubeSearch.toString()}`,
      { headers: { Accept: "application/json" } },
    );

    if (!youtubeResponse.ok) {
      throw new Error(`YouTube respondeu com ${youtubeResponse.status}`);
    }

    const youtubeData = (await youtubeResponse.json()) as YouTubeVideoList;
    const youtubeById = new Map(
      youtubeData.items
        .filter(
          (video) =>
            video.status.embeddable && video.status.privacyStatus === "public",
        )
        .map((video) => [video.id, video]),
    );
    const genres = new Map(genreData.genres.map((genre) => [genre.id, genre.name]));

    const trailers = candidates
      .map(({ movie, video, releaseType }) => {
        const youtube = youtubeById.get(video.key);
        if (!youtube) return null;
        const releaseYear = Number(movie.release_date.slice(0, 4));
        const genre = genres.get(movie.genre_ids[0]) ?? "Cinema";
        const hasSurroundAudio = /5[.\s]?1/i.test(
          `${video.name} ${youtube.snippet.title}`,
        );

        return {
          id: movie.id,
          title: movie.title,
          originalTitle: movie.original_title,
          year: Number.isFinite(releaseYear) ? releaseYear : new Date().getFullYear(),
          releaseDate: movie.release_date,
          releaseType,
          genre,
          quality: video.size >= 2160 ? ("4K" as const) : ("HD" as const),
          audio: hasSurroundAudio ? ("5.1" as const) : ("Stereo" as const),
          duration: formatDuration(youtube.contentDetails.duration),
          videoId: video.key,
          studio: youtube.snippet.channelTitle,
          description: movie.overview || "Sinopse ainda não disponível em português.",
          thumbnailUrl:
            youtube.snippet.thumbnails.maxres?.url ??
            youtube.snippet.thumbnails.standard?.url ??
            youtube.snippet.thumbnails.high?.url ??
            null,
          posterUrl: movie.poster_path
            ? `${TMDB_IMAGE_BASE}/w500${movie.poster_path}`
            : null,
          backdropUrl: movie.backdrop_path
            ? `${TMDB_IMAGE_BASE}/w1280${movie.backdrop_path}`
            : null,
          popularity: movie.popularity,
          views: Number(youtube.statistics?.viewCount ?? 0),
          featured: false,
        };
      })
      .filter((trailer): trailer is NonNullable<typeof trailer> => trailer !== null)
      .slice(0, 12);

    if (trailers[0]) trailers[0].featured = true;

    return apiResponse({
      trailers,
      updatedAt: new Date().toISOString(),
      sources: ["TMDB", "YouTube Data API v3"],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro desconhecido na integração.";
    return apiResponse({ error: message }, 502);
  }
}
