import type { PokemonType } from "./types";

export function isPokemonType(value: unknown): value is PokemonType {
  return value === "fire" || value === "water";
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isOpponentId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
