import { Link, useLocation, useParams } from "react-router";
import { loadOpponent } from "../api";
import { isOpponentId, isPokemonType } from "../guards";
import { useResource } from "../useResource";
import { typeNames } from "./Catalog";
import Portrait from "./Portrait";

export default function OpponentPage() {
  const { id } = useParams();
  const number = Number(id);
  const valid = String(number) === id && isOpponentId(number);
  const { result, reload } = useResource(
    valid ? number : undefined,
    loadOpponent,
  );
  const location = useLocation();
  const card = result.status === "ready" ? result.data : null;
  const type = isPokemonType(location.state?.type)
    ? location.state.type
    : card?.catalogTypes[0];
  let content;
  if (!valid) {
    content = <h2>Страница не найдена</h2>;
  } else if (result.status === "loading") {
    content = <p role="status">Загружаем карточку…</p>;
  } else if (result.status === "error") {
    content = (
      <>
        <p role="alert">Не удалось загрузить карточку. {result.message}</p>
        <button type="button" onClick={reload}>
          Повторить
        </button>
      </>
    );
  } else if (card) {
    content = (
      <>
        <h2>{card.name}</h2>
        <Portrait card={card} />
        {card.catalogTypes.length > 0 && (
          <p>
            Тип: {card.catalogTypes.map((key) => typeNames[key]).join(", ")}
          </p>
        )}
      </>
    );
  } else {
    content = <h2>Соперник не найден</h2>;
  }
  return (
    <section className="catalog">
      {content}
      <Link to={type ? `/opponents?type=${type}` : "/opponents"}>
        К списку соперников
      </Link>
    </section>
  );
}
