import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { loadCatalog, type Opponent } from "../api";
import { isPokemonType } from "../guards";
import type { PokemonType } from "../types";
import { useResource } from "../useResource";

export const typeNames = { fire: "Огонь", water: "Вода" };

type Props = {
  title: string;
  defaultType: PokemonType | undefined;
  onChangeType?: () => void;
  children: (options: Opponent[], type: PokemonType | undefined) => ReactNode;
};

export function Catalog({ title, defaultType, onChangeType, children }: Props) {
  const [params, setParams] = useSearchParams();
  const requested = params.get("type");
  const type = isPokemonType(requested) ? requested : defaultType;
  const invalid = requested !== null && !isPokemonType(requested);
  const { result, data, reload } = useResource(
    invalid ? undefined : type,
    loadCatalog,
  );

  if (invalid) {
    return (
      <section className="catalog">
        <h2>Неизвестный тип соперника</h2>
        <Link to="." replace>
          Сбросить фильтр
        </Link>
      </section>
    );
  }

  const options = data ?? [];
  return (
    <section className="catalog" aria-labelledby="catalog-title">
      <h2 id="catalog-title">{title}</h2>
      <div className="catalog__types" role="group" aria-label="Тип соперника">
        {(["fire", "water"] as const).map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={type === key}
            onClick={() => {
              if (key === type) return;
              setParams({ type: key }, { replace: true });
              onChangeType?.();
            }}
          >
            {typeNames[key]}
          </button>
        ))}
      </div>
      {result.status === "loading" && (
        <p role="status">
          {data ? "Обновляем список…" : "Загружаем соперников…"}
        </p>
      )}
      {result.status === "error" && (
        <p role="alert">Не удалось загрузить соперников. {result.message}</p>
      )}
      {result.status === "ready" && options.length === 0 && (
        <p role="status">Соперников не найдено.</p>
      )}
      {children(options, type)}
      <button
        type="button"
        className="catalog__reload"
        aria-disabled={result.status === "loading"}
        onClick={() => {
          if (result.status !== "loading") reload();
        }}
      >
        {result.status === "error" ? "Повторить" : "Обновить список"}
      </button>
    </section>
  );
}
