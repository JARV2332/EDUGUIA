export type ArcadeErrorCode = "duplicate-catalog" | "duplicate-local";

export class ArcadeInputError extends Error {
  readonly code?: ArcadeErrorCode;

  constructor(message: string, code?: ArcadeErrorCode) {
    super(message);
    this.name = "ArcadeInputError";
    this.code = code;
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