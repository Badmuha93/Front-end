import { useState } from "react";
import { loadCatalog, type OpponentCard } from "../api";
import type { PokemonType } from "../types";
import { useGame } from "../gameContext";
import { useResource } from "../useResource";

const types: { key: PokemonType; label: string }[] = [
  { key: "fire", label: "Огонь" },
  { key: "water", label: "Вода" },
];

type Props = { opponent: OpponentCard | null; loadingOpponent: boolean };

export default function OpponentPicker({ opponent, loadingOpponent }: Props) {
  const { state, dispatch } = useGame();
  const [filter, setFilter] = useState<PokemonType | undefined>(
    state.opponentId === undefined ? "fire" : undefined,
  );
  const type =
    filter ??
    opponent?.catalogTypes.find((item) => item === state.opponentType) ??
    opponent?.catalogTypes[0] ??
    state.opponentType ??
    (loadingOpponent && !opponent ? undefined : "fire");
  const { result, reload } = useResource(type, loadCatalog);
  const options = result.status === "ready" ? result.data : [];
  const locked = state.round > 0;
  const selected = locked
    ? opponent
    : options.find((item) => item.id === state.opponentId);

  return (
    <section className="catalog" aria-labelledby="catalog-title">
      <h2 id="catalog-title">Выбор соперника</h2>
      <div className="catalog__types" role="group" aria-label="Тип соперника">
        {types.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={type === key}
            onClick={() => {
              if (key === type) return;
              setFilter(key);
              dispatch({ type: "clearOpponent" });
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {result.status === "loading" && (
        <p role="status">Загружаем соперников…</p>
      )}
      {result.status === "error" && (
        <p role="alert">Не удалось загрузить соперников. {result.message}</p>
      )}
      {result.status === "ready" && options.length === 0 && (
        <p role="status">Соперников не найдено.</p>
      )}
      {(locked || options.length > 0) && (
        <label className="catalog__select">
          {locked ? "Соперник матча" : "Соперник"}
          <select
            value={selected?.id ?? ""}
            disabled={locked}
            onChange={(event) => {
              const id = Number(event.currentTarget.value);
              dispatch({ type: "opponent", id, catalogType: type });
            }}
          >
            {locked ? (
              <option value={opponent?.id ?? ""}>
                {opponent?.name ??
                  (loadingOpponent ? "Загружаем соперника…" : "Компьютер")}
              </option>
            ) : (
              <option value="" disabled>
                Выбери соперника
              </option>
            )}
            {!locked &&
              options.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </select>
        </label>
      )}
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
      {locked && (
        <p className="catalog__note">
          Выбрать другого соперника можно в новой партии.
        </p>
      )}
    </section>
  );
}
