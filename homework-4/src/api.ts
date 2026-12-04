import { isOpponentId, isPokemonType, isRecord } from "./guards";
import type { PokemonType } from "./types";

export interface Opponent {
  id: number;
  name: string;
}

export interface OpponentCard extends Opponent {
  image: string | null;
  catalogTypes: PokemonType[];
}

const baseUrl = import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, "");

function invalidResponse(): never {
  throw new Error("Сервис прислал данные в неизвестном формате.");
}

function readName(name: unknown): string {
  if (typeof name !== "string" || !name.trim()) return invalidResponse();
  return name.trim().replace(/^./u, (letter) => letter.toUpperCase());
}

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok)
    throw new Error(`Ошибка сервиса (HTTP ${response.status}).`);
  try {
    return await response.json();
  } catch {
    return invalidResponse();
  }
}

export async function loadCatalog(
  type: PokemonType,
  signal: AbortSignal,
): Promise<Opponent[]> {
  const response = await fetch(`${baseUrl}/type/${type}`, {
    signal,
    cache: "no-cache",
  });
  const data = await readJson(response);
  if (!isRecord(data) || data.name !== type || !Array.isArray(data.pokemon)) {
    return invalidResponse();
  }

  return data.pokemon.map((entry: unknown) => {
    if (!isRecord(entry) || !isRecord(entry.pokemon)) return invalidResponse();
    const { name, url } = entry.pokemon;
    const match = typeof url === "string" && url.match(/\/pokemon\/(\d+)\/?$/);
    const id = match ? Number(match[1]) : NaN;
    if (!isOpponentId(id)) return invalidResponse();
    return { id, name: readName(name) };
  });
}

function readCatalogTypes(types: unknown): PokemonType[] {
  const result: PokemonType[] = [];
  if (!Array.isArray(types)) return result;
  for (const slot of types) {
    if (!isRecord(slot) || !isRecord(slot.type)) continue;
    const name = slot.type.name;
    if (isPokemonType(name)) result.push(name);
  }
  return result;
}

export async function loadOpponent(
  id: number,
  signal: AbortSignal,
): Promise<OpponentCard | null> {
  const response = await fetch(`${baseUrl}/pokemon/${id}`, {
    signal,
    cache: "no-cache",
  });
  if (response.status === 404) return null;

  const data = await readJson(response);
  if (!isRecord(data) || data.id !== id || !isRecord(data.sprites))
    return invalidResponse();
  const image = data.sprites.front_default;
  if (
    image !== null &&
    (typeof image !== "string" || !/^https?:\/\//i.test(image))
  ) {
    return invalidResponse();
  }
  return {
    id,
    name: readName(data.name),
    image,
    catalogTypes: readCatalogTypes(data.types),
  };
}
