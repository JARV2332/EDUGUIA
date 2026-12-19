export class ArcadeInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArcadeInputError";
  }
}

export function isArcadeInputError(error: unknown): error is ArcadeInputError {
  if (error instanceof ArcadeInputError) return true;
  return error instanceof Error && error.name === "ArcadeInputError";
}

export function arcadeErrorMessage(error: unknown, fallback: string): string {
  if (isArcadeInputError(error)) return error.message;
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}