import { CHOICES, WIN_SCORE, getMatchWinner } from "./rules.js";

const OUTCOME_TEXT = {
  win: { status: "Вы выиграли раунд!", badge: "Победа", className: "win" },
  loss: { status: "Компьютер выиграл раунд", badge: "Поражение", className: "loss" },
  draw: { status: "Ничья в раунде", badge: "Ничья", className: "draw" },
};

function getStatus(winner, lastRound) {
  if (winner === "player") {
    return {
      status: `Победа в матче! Вы первым набрали ${WIN_SCORE} очка.`,
      className: "win",
    };
  }
  if (winner === "computer") {
    return {
      status: `Поражение в матче. Компьютер первым набрал ${WIN_SCORE} очка.`,
      className: "loss",
    };
  }
  if (lastRound) return OUTCOME_TEXT[lastRound.outcome];
  return { status: "Сделайте первый ход, чтобы начать партию", className: "" };
}

function formatChoice(choice) {
  const { emoji, label } = CHOICES[choice];
  return `${emoji} ${label}`;
}

function formatRound(entry) {
  const player = CHOICES[entry.playerChoice];
  const computer = CHOICES[entry.computerChoice];
  return `Раунд ${entry.round}: ${player.emoji} против ${computer.emoji}`;
}

function createHistoryItem(entry) {
  const li = document.createElement("li");
  li.className = "history__item";

  const info = OUTCOME_TEXT[entry.outcome];
  const summary = document.createElement("span");
  summary.textContent = formatRound(entry);

  const badge = document.createElement("strong");
  badge.className = `history__badge--${info.className}`;
  badge.textContent = info.badge;

  li.append(summary, badge);
  return li;
}

function updateHistoryList(history, ui) {
  ui.historyEmpty.hidden = history.length > 0;
  const currentCount = ui.historyList.children.length;
  const newEntriesCount = history.length - currentCount;
  const previousEntry = ui.lastEntry;
  ui.lastEntry = history[0];

  if (currentCount > 0 && history[newEntriesCount] !== previousEntry) {
    ui.historyList.replaceChildren(...history.map(createHistoryItem));
    return;
  }

  for (let i = newEntriesCount - 1; i >= 0; i -= 1) {
    ui.historyList.prepend(createHistoryItem(history[i]));
  }
}

export function render(state, ui) {
  const winner = getMatchWinner(state);
  const isFinished = winner !== null;

  ui.playerScore.textContent = String(state.playerScore);
  ui.computerScore.textContent = String(state.computerScore);
  ui.roundNumber.textContent = String(state.round);

  const info = getStatus(winner, state.lastRound);
  ui.statusMessage.textContent = info.status;
  ui.statusMessage.className = "status-message";
  if (info.className) {
    ui.statusMessage.classList.add(`status-message--${info.className}`);
  }

  ui.duelDisplay.hidden = state.lastRound === null;
  if (state.lastRound) {
    ui.playerChoiceDisplay.textContent = formatChoice(state.lastRound.playerChoice);
    ui.computerChoiceDisplay.textContent = formatChoice(state.lastRound.computerChoice);
  }

  for (const button of ui.choiceButtons) {
    button.disabled = isFinished;
  }

  ui.newGameBtn.classList.toggle("reset-btn--highlight", isFinished);
  updateHistoryList(state.history, ui);
}
