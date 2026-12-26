import { BrowserRouter, HashRouter, Link, Route, Routes } from "react-router";
import GameNav from "./components/GameNav";
import OpponentsPage from "./components/OpponentsPage";
import OpponentPage from "./components/OpponentPage";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadOpponent } from "./api";
import { GameContext, useGame } from "./gameContext";
import { gameReducer, getMatchWinner, MAX_NAME_LENGTH } from "./rules";
import { loadState, SAVE_KEY, saveState } from "./storage";
import { ThemeProvider, useTheme } from "./theme";
import type { GameAction, GameState } from "./types";
import { useResource } from "./useResource";
import MatchInfo from "./components/MatchInfo";
import Controls from "./components/Controls";
import History from "./components/History";
import OpponentPicker from "./components/OpponentPicker";

const Router = import.meta.env.BASE_URL === "/" ? BrowserRouter : HashRouter;

function Header({ saveFailed }: { saveFailed: boolean }) {
  const { theme, toggle } = useTheme();
  return (
    <header className="game__header">
      <h1>Камень, ножницы, бумага</h1>
      <p className="subtitle">
        Матч до 3 побед{!saveFailed && " • прогресс сохраняется автоматически"}
      </p>
      {saveFailed && (
        <p role="alert">
          Не удалось сохранить прогресс. Можно играть дальше, но после
          перезагрузки последние изменения могут потеряться.
        </p>
      )}
      <button type="button" className="theme-toggle" onClick={toggle}>
        {theme === "light" ? "Тёмная тема" : "Светлая тема"}
      </button>
    </header>
  );
}

function PlayerName() {
  const { state, dispatch } = useGame();
  return (
    <section className="player-bar" aria-label="Настройки игрока">
      <label className="player-bar__label" htmlFor="player-name-input">
        Имя игрока
      </label>
      <input
        id="player-name-input"
        className="player-bar__input"
        value={state.playerName}
        maxLength={MAX_NAME_LENGTH}
        placeholder="Введите имя"
        onChange={(event) =>
          dispatch({ type: "rename", name: event.currentTarget.value })
        }
      />
    </section>
  );
}

function Match() {
  const { state, dispatch } = useGame();
  const {
    result,
    data: opponent = null,
    reload,
  } = useResource(state.opponentId, loadOpponent);
  const winner = getMatchWinner(state);
  return (
    <>
      <OpponentPicker
        opponent={opponent}
        loadingOpponent={
          state.opponentId !== undefined && result.status === "loading"
        }
      />
      <MatchInfo state={state} winner={winner} opponent={opponent} />
      {state.opponentId !== undefined && (
        <div className="opponent-status" aria-live="polite">
          {result.status === "loading" && "Загружаем карточку соперника…"}
          {result.status === "error" && (
            <>
              <p>Не удалось загрузить карточку. {result.message}</p>
              <button type="button" onClick={reload}>
                Повторить загрузку карточки
              </button>
            </>
          )}
          {result.status === "ready" &&
            !opponent &&
            "Соперник больше недоступен. Можно продолжить матч с компьютером."}
        </div>
      )}
      <Controls winner={winner} dispatch={dispatch} />
      <History
        entries={state.history}
        dispatch={dispatch}
        opponentName={opponent?.name}
      />
    </>
  );
}

export default function App({ initialState }: { initialState: GameState }) {
  const [state, setState] = useState(initialState);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const game = useRef(initialState);
  const unsaved = useRef(false);

  const dispatch = useCallback((action: GameAction) => {
    const latest = unsaved.current
      ? game.current
      : (loadState() ?? game.current);
    const next = gameReducer(latest, action);
    if (next !== latest) {
      unsaved.current = !saveState(next);
      setSaveFailed(unsaved.current);
    }
    game.current = next;
    setState(next);
  }, []);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== SAVE_KEY || unsaved.current) return;
      const saved = loadState();
      if (saved) {
        game.current = saved;
        setState(saved);
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  return (
    <Router>
      <ThemeProvider>
        <GameContext.Provider value={{ state, dispatch }}>
          <Header saveFailed={saveFailed} />
          <GameNav
            catalogSearch={catalogSearch}
            onCatalogSearch={setCatalogSearch}
          />
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <PlayerName />
                  <Match />
                </>
              }
            />
            <Route path="/opponents" element={<OpponentsPage />} />
            <Route
              path="/opponents/:id"
              element={<OpponentPage onCatalogSearch={setCatalogSearch} />}
            />
            <Route
              path="*"
              element={
                <section className="catalog">
                  <h2>Страница не найдена</h2>
                  <Link to="/">К игре</Link>
                </section>
              }
            />
          </Routes>
        </GameContext.Provider>
      </ThemeProvider>
    </Router>
  );
}
