import { createContext, useContext, type Dispatch } from "react";
import type { GameAction, GameState } from "./types";

type Game = { state: GameState; dispatch: Dispatch<GameAction> };
export const GameContext = createContext<Game | null>(null);

export function useGame() {
  const game = useContext(GameContext);
  if (!game) throw new Error("Игра ещё не запущена");
  return game;
}