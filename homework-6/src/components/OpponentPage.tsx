import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router";
import { loadOpponent } from "../api";
import { isOpponentId, isPokemonType } from "../guards";
import { useResource } from "../useResource";
import { typeNames } from "./Catalog";
import Portrait from "./Portrait";

type Props = { onCatalogSearch: (search: string) => void };

export default function OpponentPage({ onCatalogSearch }: Props) {
  const { id } = useParams();
  const number = Number(id);
  const valid = String(number) === id && isOpponentId(number);
  const {
    result,
    data: card,
    reload,
  } = useResource(valid ? number : undefined, loadOpponent);
  const location = useLocation();
  const type = isPokemonType(location.state?.type)
    ? location.state.type
    : card?.catalogTypes[0];
  const search = type ? `?type=${type}` : "";

  useEffect(() => {
    if (search) onCatalogSearch(search);
  }, [search, onCatalogSearch]);

  return (
    <section className="catalog">
      {!valid ? (
        <h2>Страница не найдена</h2>
      ) : card ? (
        <>
          <h2>{card.name}</h2>
          <Portrait card={card} />
          {card.catalogTypes.length > 0 && (
            <p>
              Тип: {card.catalogTypes.map((key) => typeNames[key]).join(", ")}
            </p>
          )}
        </>
      ) : result.status === "loading" ? (
        <p role="status">Загружаем карточку…</p>
      ) : result.status === "ready" ? (
        <h2>Соперник не найден</h2>
      ) : null}
      {result.status === "error" && (
        <>
          <p role="alert">Не удалось загрузить карточку. {result.message}</p>
          <button type="button" onClick={reload}>
            Повторить
          </button>
        </>
      )}
      <Link to={{ pathname: "/opponents", search }}>К списку соперников</Link>
    </section>
  );
}
