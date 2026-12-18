/**
 * Catálogo de juegos MakeCode Arcade.
 * `ArcadeGame` es el modelo de la galería.
 * `ArcadeGameRecord` es la fila lista para una tabla `arcade_games` en Supabase.
 */

export type ArcadeGameOrigin = "catalog" | "local";

export type ArcadeGame = {
  id: string;
  shareId: string;
  title: string;
  author: string;
  description: string;
  thumbnailUrl: string | null;
  /** Votos guardados en el catálogo. El voto de este navegador se suma aparte. */
  votes: number;
  createdAt: string;
  /** `catalog` viene del mock o, más adelante, de Supabase. `local` vive solo en este navegador. */
  origin: ArcadeGameOrigin;
};

/** Fila prevista para Supabase. Los nombres van en snake_case, como el resto de tablas del proyecto. */
export type ArcadeGameRecord = {
  id: string;
  share_id: string;
  title: string;
  author: string;
  description: string;
  thumbnail_url: string | null;
  votes: number;
  created_at: string;
};

export type CreateArcadeGameInput = {
  shareUrl: string;
  title: string;
  author: string;
  description: string;
  thumbnailUrl: string | null;
};

export type ArcadeSort = "recientes" | "votados";

export type ArcadeVoteMark = {
  /** `true` cuando el voto ya quedó dentro de `votes` en el catálogo (Supabase). */
  synced: boolean;
};

/**
 * Misma firma que usará un catálogo en Supabase.
 * Hoy la implementa el almacenamiento de este navegador.
 */
export interface ArcadeCatalog {
  list(): Promise<ArcadeGame[]>;
  add(input: CreateArcadeGameInput): Promise<ArcadeGame>;
  remove(id: string): Promise<void>;
}

export function arcadeGameFromRecord(record: ArcadeGameRecord, origin: ArcadeGameOrigin = "catalog"): ArcadeGame {
  return {
    id: record.id,
    shareId: record.share_id,
    title: record.title,
    author: record.author,
    description: record.description,
    thumbnailUrl: record.thumbnail_url,
    votes: record.votes,
    createdAt: record.created_at,
    origin,
  };
}

export function arcadeGameToRecord(game: ArcadeGame): ArcadeGameRecord {
  return {
    id: game.id,
    share_id: game.shareId,
    title: game.title,
    author: game.author,
    description: game.description,
    thumbnail_url: game.thumbnailUrl,
    votes: game.votes,
    created_at: game.createdAt,
  };
}
