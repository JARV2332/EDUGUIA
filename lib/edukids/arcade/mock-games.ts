import type { ArcadeGame } from "@/lib/edukids/arcade/types";

/** Catálogo inicial. Al conectar Supabase, esta lista se reemplaza por las filas de `arcade_games`. */
export const MOCK_ARCADE_GAMES: ArcadeGame[] = [
  {
    id: "mock-09729-97011-49128-49398",
    shareId: "09729-97011-49128-49398",
    title: "Juego de muestra",
    author: "EDUKIDS",
    description: "Ejemplo para abrir la galería. Agrega el tuyo pegando el enlace de Share.",
    thumbnailUrl: null,
    votes: 0,
    createdAt: "2026-01-15T15:00:00.000Z",
    origin: "catalog",
  },
];
