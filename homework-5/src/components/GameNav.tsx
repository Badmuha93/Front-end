import { useEffect, useState } from "react";
import { matchPath, NavLink, useLocation } from "react-router";

export default function GameNav() {
  const { pathname, search } = useLocation();
  const [gameSearch, setGameSearch] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");

  useEffect(() => {
    if (matchPath("/", pathname)) setGameSearch(search);
    if (matchPath("/opponents", pathname)) setCatalogSearch(search);
  }, [pathname, search]);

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
