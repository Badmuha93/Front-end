import { useState } from "react";
import { loadCatalog, type PokemonType } from "../api";
import { useGame } from "../gameContext";
import { useResource } from "../useResource";

const types: { key: PokemonType; label: string }[] = [
  { key: "fire", label: "Огонь" },
  { key: "water", label: "Вода" },
];

export default function OpponentPicker() {
  const { state, dispatch } = useGame();
  const [type, setType] = useState<PokemonType>("fire");
  const { result, data: options = [], reload } = useResource(type, loadCatalog);
  const selected = options.find((opponent) => opponent.id === state.opponentId);

  return (
    <section className="catalog" aria-labelledby="catalog-title">
      <h2 id="catalog-title">Выбор соперника</h2>
      <div className="catalog__types" role="group" aria-label="Тип соперника">
        {types.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={type === key}
            onClick={() => setType(key)}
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
      {options.length > 0 && (
        <label className="catalog__select">
          Соперник
          <select
            value={selected?.id ?? ""}
            disabled={state.round > 0}
            onChange={(event) => {
              const id = Number(event.currentTarget.value);
              dispatch({ type: "opponent", id });
            }}
          >
            <option value="" disabled>
              Выбери соперника
            </option>
            {options.map(({ id, name }) => (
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
      {state.round > 0 && (
        <p className="catalog__note">
          Выбрать другого соперника можно в новой партии.
        </p>
      )}
    </section>
  );
}