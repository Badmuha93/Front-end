import { useState } from "react";
import type { OpponentCard } from "../api";
import pikachu from "../assets/pikachu.png";
import { CHOICES, WIN_SCORE } from "../rules";
import type { Choice, GameState, Outcome, Winner } from "../types";

function gesture(choice: Choice) {
  const { emoji, label } = CHOICES[choice];
  return `${emoji} ${label}`;
}

type PortraitData = Pick<OpponentCard, "name" | "image">;
const playerPortrait = { name: "Пикачу", image: pikachu };

function Portrait({ card }: { card: PortraitData }) {
  const [failedCard, setFailedCard] = useState<PortraitData>();
  if (!card.image || failedCard === card) return null;
  return (
    <img
      className="portrait"
      src={card.image}
      alt={card.name}
      width="64"
      height="64"
      onError={() => setFailedCard(card)}
    />
  );
}

type Props = {
  state: GameState;
  winner: Winner;
  opponent: OpponentCard | null;
};

export default function MatchInfo({ state, winner, opponent }: Props) {
  const name = state.playerName.trim() || "Игрок";
  const rival = opponent?.name ?? "Компьютер";
  const last = state.lastRound;
  let outcome = last?.outcome;
  const messages: Record<Outcome, string> = {
    win: "Вы выиграли раунд!",
    loss: `${rival} выиграл раунд`,
    draw: "Ничья в раунде",
  };
  let message = last
    ? messages[last.outcome]
    : "Сделайте первый ход, чтобы начать партию";

  if (winner === "player") {
    message = `Победа в матче! ${name} набрал ${WIN_SCORE} очка.`;
    outcome = "win";
  } else if (winner === "computer") {
    message = `Поражение в матче. ${rival} набрал ${WIN_SCORE} очка.`;
    outcome = "loss";
  }

  return (
    <>
      <section className="scoreboard" aria-label="Счёт матча">
        <div className="score-card" role="group" aria-label="Очки игрока">
          <span className="score-card__label" id="player-label">
            {name}
          </span>
          <Portrait card={playerPortrait} />
          <strong className="score-card__value" id="player-score">
            {state.playerScore}
          </strong>
        </div>
        <div className="score-card">
          <span className="score-card__label">Раунд</span>
          <strong className="score-card__value" id="round-number">
            {state.round}
          </strong>
        </div>
        <div className="score-card" role="group" aria-label="Очки соперника">
          <span className="score-card__label">{rival}</span>
          {opponent && <Portrait key={opponent.image} card={opponent} />}
          <strong className="score-card__value" id="computer-score">
            {state.computerScore}
          </strong>
        </div>
      </section>

      <section className="arena" aria-live="polite">
        <p
          id="status-message"
          className={
            outcome
              ? `status-message status-message--${outcome}`
              : "status-message"
          }
        >
          {message}
        </p>

        {last && (
          <div className="duel" id="duel-display">
            <div className="duel__side">
              <span className="duel__caption">Ваш ход</span>
              <span className="duel__choice">{gesture(last.playerChoice)}</span>
            </div>
            <span className="duel__vs">VS</span>
            <div className="duel__side">
              <span className="duel__caption">
                {opponent ? `Ход соперника (${rival})` : "Ход компьютера"}
              </span>
              <span className="duel__choice">
                {gesture(last.computerChoice)}
              </span>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
