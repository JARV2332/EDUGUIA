import type { ArcadeGame } from "@/lib/edukids/arcade/types";

/** Catálogo inicial. Al conectar Supabase, esta lista se reemplaza por las filas de `arcade_games`. */
export const MOCK_ARCADE_GAMES: ArcadeGame[] = [
  {
    id: "mock-princesa-pizza",
    shareId: "09729-97011-49128-49398",
    title: "Princesa come Pizza",
    author: "Lissy Amador",
    description: "Ejemplo de MakeCode Arcade. En Share puedes pegar makecode.com/_3d5htdL8oLEy o el código con guiones.",
    thumbnailUrl: "https://cdn.makecode.com/api/09729-97011-49128-49398/thumb",
    votes: 0,
    createdAt: "2026-01-15T15:00:00.000Z",
    origin: "catalog",
  },
];
