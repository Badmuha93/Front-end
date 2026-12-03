import { isOpponentId, isRecord } from "./guards";

export type PokemonType = "fire" | "water";

export interface Opponent {
  id: number;
  name: string;
}

export interface OpponentCard extends Opponent {
  image: string | null;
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
  return { id, name: readName(data.name), image };
}