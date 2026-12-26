import { useEffect, useState } from "react";
import { matchPath, NavLink, useLocation } from "react-router";

type Props = {
  catalogSearch: string;
  onCatalogSearch: (search: string) => void;
};

export default function GameNav({ catalogSearch, onCatalogSearch }: Props) {
  const { pathname, search } = useLocation();
  const [gameSearch, setGameSearch] = useState("");

  useEffect(() => {
    if (matchPath("/", pathname)) setGameSearch(search);
    if (matchPath("/opponents", pathname)) onCatalogSearch(search);
  }, [pathname, search, onCatalogSearch]);

  return (
    <nav className="game-nav" aria-label="Разделы игры">
      <NavLink to={{ pathname: "/", search: gameSearch }} end>
        Игра
      </NavLink>
      <NavLink to={{ pathname: "/opponents", search: catalogSearch }}>
        Соперники
      </NavLink>
    </nav>
  );
}
