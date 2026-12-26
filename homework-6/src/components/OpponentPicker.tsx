import { Link } from "react-router";
import type { OpponentCard } from "../api";
import { useGame } from "../gameContext";
import { Catalog } from "./Catalog";

type Props = { opponent: OpponentCard | null; loadingOpponent: boolean };

export default function OpponentPicker({ opponent, loadingOpponent }: Props) {
  const { state, dispatch } = useGame();
  const defaultType =
    opponent?.catalogTypes.find((item) => item === state.opponentType) ??
    opponent?.catalogTypes[0] ??
    state.opponentType ??
    (loadingOpponent && !opponent ? undefined : "fire");
  const locked = state.round > 0;

  return (
    <Catalog
      title="Выбор соперника"
      defaultType={defaultType}
      onChangeType={() => dispatch({ type: "clearOpponent" })}
    >
      {(options, type) => {
        const listed = options.find((item) => item.id === state.opponentId);
        const selected =
          loadingOpponent && !locked ? (opponent ?? listed) : opponent;
        const unavailable =
          state.opponentId !== undefined && !opponent && !loadingOpponent;
        return (
          <>
            {(locked || selected || options.length > 0) && (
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
                        (loadingOpponent
                          ? "Загружаем соперника…"
                          : "Компьютер")}
                    </option>
                  ) : (
                    <option value="" disabled>
                      {unavailable ? "Компьютер" : "Выбери соперника"}
                    </option>
                  )}
                  {!locked && opponent && !listed && (
                    <optgroup label="Текущий соперник матча">
                      <option value={opponent.id}>{opponent.name}</option>
                    </optgroup>
                  )}
                  {!locked &&
                    options.map(({ id, name }) => (
                      <option
                        key={id}
                        value={id}
                        disabled={unavailable && id === state.opponentId}
                      >
                        {name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {opponent && (
              <Link to={`/opponents/${opponent.id}`}>
                Карточка {opponent.name}
              </Link>
            )}
            {type && (
              <Link to={`/opponents?type=${type}`}>
                Посмотреть список соперников
              </Link>
            )}
            {locked && (
              <p className="catalog__note">
                Выбрать другого соперника можно в новой партии.
              </p>
            )}
          </>
        );
      }}
    </Catalog>
  );
}
