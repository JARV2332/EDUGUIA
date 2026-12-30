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
  {
    id: "mock-santa-regalos",
    shareId: "23519-46698-89508-10069",
    title: "Juego de Santa atrapa regalos",
    author: "EDUKIDS",
    description: "Arcade navideño: ayuda a Santa a atrapar regalos. Share: makecode.com/_8iHKF2f5J3jf",
    thumbnailUrl: "https://cdn.makecode.com/api/23519-46698-89508-10069/thumb",
    votes: 0,
    createdAt: "2026-12-30T17:00:00.000Z",
    origin: "catalog",
  },
  {
    id: "mock-nvidad-pablo-solares",
    shareId: "51287-06702-67520-16243",
    title: "Nvidad",
    author: "Pablo Solares, 8 años",
    description: "Por Pablo Solares (8 años), estudiante de Creativos 1 en EDUKIDS.",
    thumbnailUrl: "https://cdn.makecode.com/api/51287-06702-67520-16243/thumb",
    votes: 0,
    createdAt: "2026-12-30T19:15:00.000Z",
    origin: "catalog",
  },
];
