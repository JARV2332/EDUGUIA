export class ArcadeInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArcadeInputError";
  }
}