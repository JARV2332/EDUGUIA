import { ArcadeInputError } from "@/lib/edukids/arcade/errors";
import { MOCK_ARCADE_GAMES } from "@/lib/edukids/arcade/mock-games";
import { makeCodeThumbUrl, parseMakeCodeShareId } from "@/lib/edukids/arcade/parse-share-id";
import { resolveShareUrlForArcade } from "@/lib/edukids/arcade/resolve-share-client";
import type {
  ArcadeCatalog,
  ArcadeGame,
  ArcadeSort,
  ArcadeVoteMark,
  CreateArcadeGameInput,
} from "@/lib/edukids/arcade/types";

const ADDED_KEY = "edukids.arcade.added";
const VOTED_KEY = "edukids.arcade.voted";

const TITLE_MAX = 80;
const AUTHOR_MAX = 60;
const DESCRIPTION_MAX = 180;
const THUMB_MAX_CHARS = 550_000;

export { ArcadeInputError };

function canStore(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson(key: string): unknown {
  if (!canStore()) return null;
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!canStore()) {
    throw new ArcadeInputError("No se pudo guardar en este navegador.");
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new ArcadeInputError("No se pudo guardar en este navegador. Libera espacio e inténtalo de nuevo.");
  }
}

export function normalizeThumbnail(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > THUMB_MAX_CHARS) {
    throw new ArcadeInputError("La miniatura pesa demasiado. Usa una imagen más liviana o una URL.");
  }
  if (trimmed.startsWith("data:image/")) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new ArcadeInputError("La miniatura tiene que ser un enlace http o https.");
    }
    return url.toString();
  } catch (error) {
    if (error instanceof ArcadeInputError) throw error;
    throw new ArcadeInputError("La URL de la miniatura no es válida.");
  }
}

function sanitizeGame(value: unknown, origin: ArcadeGame["origin"]): ArcadeGame | null {
  if (!value || typeof value !== "object") return null;
  const game = value as Partial<ArcadeGame>;
  if (typeof game.shareId !== "string" || typeof game.title !== "string" || typeof game.author !== "string") return null;
  const shareId = parseMakeCodeShareId(game.shareId);
  if (!shareId) return null;

  let thumbnailUrl: string | null = null;
  if (typeof game.thumbnailUrl === "string" && game.thumbnailUrl.trim()) {
    try {
      thumbnailUrl = normalizeThumbnail(game.thumbnailUrl);
    } catch {
      thumbnailUrl = null;
    }
  }

  const votes = typeof game.votes === "number" && Number.isFinite(game.votes) ? Math.max(0, Math.floor(game.votes)) : 0;
  const createdAt = typeof game.createdAt === "string" && !Number.isNaN(Date.parse(game.createdAt))
    ? game.createdAt
    : new Date(0).toISOString();

  return {
    id: typeof game.id === "string" && game.id.trim() ? game.id : `local-${shareId}`,
    shareId,
    title: game.title.trim().slice(0, TITLE_MAX),
    author: game.author.trim().slice(0, AUTHOR_MAX),
    description: typeof game.description === "string" ? game.description.trim().slice(0, DESCRIPTION_MAX) : "",
    thumbnailUrl,
    votes,
    createdAt,
    origin,
  };
}

function readAddedGames(): ArcadeGame[] {
  const parsed = readJson(ADDED_KEY);
  if (!Array.isArray(parsed)) return [];
  const games: ArcadeGame[] = [];
  for (const item of parsed) {
    const game = sanitizeGame(item, "local");
    if (game) games.push(game);
  }
  return games;
}

export function readArcadeVotes(): Record<string, ArcadeVoteMark> {
  const parsed = readJson(VOTED_KEY);
  const marks: Record<string, ArcadeVoteMark> = {};
  if (Array.isArray(parsed)) {
    for (const id of parsed) {
      if (typeof id === "string" && id) marks[id] = { synced: false };
    }
    return marks;
  }
  if (!parsed || typeof parsed !== "object") return marks;
  for (const [id, mark] of Object.entries(parsed)) {
    if (!id || !mark || typeof mark !== "object") continue;
    marks[id] = { synced: Boolean((mark as ArcadeVoteMark).synced) };
  }
  return marks;
}

function writeArcadeVotes(marks: Record<string, ArcadeVoteMark>): void {
  writeJson(VOTED_KEY, marks);
}

/**
 * Votos visibles: el catálogo más el voto de este navegador, si todavía no está sincronizado.
 * Al pasar a Supabase, marca `synced: true` después de guardar la fila para no sumarlo dos veces.
 */
export function arcadeDisplayVotes(game: ArcadeGame, votes: Record<string, ArcadeVoteMark>): number {
  const mark = votes[game.id];
  if (!mark || mark.synced) return game.votes;
  return game.votes + 1;
}

export function sortArcadeGames(
  games: ArcadeGame[],
  sort: ArcadeSort,
  votes: Record<string, ArcadeVoteMark>,
): ArcadeGame[] {
  const copy = [...games];
  copy.sort((a, b) => {
    if (sort === "votados") {
      const byVotes = arcadeDisplayVotes(b, votes) - arcadeDisplayVotes(a, votes);
      if (byVotes !== 0) return byVotes;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
  return copy;
}

function mergeGames(added: ArcadeGame[]): ArcadeGame[] {
  const catalog = MOCK_ARCADE_GAMES.map((game) => sanitizeGame(game, "catalog")).filter((game): game is ArcadeGame => Boolean(game));
  const seen = new Set(catalog.map((game) => game.shareId));
  const extras = added.filter((game) => {
    if (seen.has(game.shareId)) return false;
    seen.add(game.shareId);
    return true;
  });
  return [...catalog, ...extras];
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `local-${Date.now()}`;
}

export const localArcadeCatalog: ArcadeCatalog = {
  async list() {
    return mergeGames(readAddedGames());
  },

  async add(input: CreateArcadeGameInput) {
    const shareId = await resolveShareUrlForArcade(input.shareUrl);

    const title = input.title.trim();
    const author = input.author.trim();
    const description = input.description.trim();
    if (!title) throw new ArcadeInputError("Escribe un título.");
    if (title.length > TITLE_MAX) throw new ArcadeInputError(`El título puede tener hasta ${TITLE_MAX} caracteres.`);
    if (!author) throw new ArcadeInputError("Escribe el autor. Por ejemplo, Mateo G.");
    if (author.length > AUTHOR_MAX) throw new ArcadeInputError(`El autor puede tener hasta ${AUTHOR_MAX} caracteres.`);
    if (description.length > DESCRIPTION_MAX) {
      throw new ArcadeInputError(`La descripción puede tener hasta ${DESCRIPTION_MAX} caracteres.`);
    }

    const current = mergeGames(readAddedGames());
    const existing = current.find((game) => game.shareId === shareId);
    if (existing) {
      throw new ArcadeInputError(
        existing.origin === "catalog"
          ? "Este juego ya está en la galería. Cierra este formulario, búscalo en la lista y pulsa Jugar."
          : "Ese juego ya lo agregaste en este navegador.",
        existing.origin === "catalog" ? "duplicate-catalog" : "duplicate-local",
      );
    }

    const game: ArcadeGame = {
      id: createId(),
      shareId,
      title,
      author,
      description,
      thumbnailUrl: normalizeThumbnail(input.thumbnailUrl) ?? makeCodeThumbUrl(shareId),
      votes: 0,
      createdAt: new Date().toISOString(),
      origin: "local",
    };

    const added = readAddedGames().filter((item) => item.shareId !== shareId);
    writeJson(ADDED_KEY, [...added, game]);
    return game;
  },

  async remove(id: string) {
    const added = readAddedGames();
    if (!added.some((game) => game.id === id)) {
      throw new ArcadeInputError("Solo puedes quitar juegos agregados en este navegador.");
    }
    writeJson(ADDED_KEY, added.filter((game) => game.id !== id));
    const votes = readArcadeVotes();
    if (votes[id]) {
      delete votes[id];
      writeArcadeVotes(votes);
    }
  },
};

export function toggleArcadeVote(gameId: string): Record<string, ArcadeVoteMark> {
  const votes = readArcadeVotes();
  const mark = votes[gameId];
  if (mark?.synced) return votes;
  if (mark) delete votes[gameId];
  else votes[gameId] = { synced: false };
  writeArcadeVotes(votes);
  return votes;
}
