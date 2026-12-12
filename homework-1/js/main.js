import { createInitialState, getChoiceByRoll, playRound } from "./rules.js";
import { loadState, saveState } from "./storage.js";
import { render } from "./render.js";

const KEY_TO_CHOICE = {
  Digit1: "rock",
  Numpad1: "rock",
  KeyR: "rock",
  Digit2: "scissors",
  Numpad2: "scissors",
  KeyS: "scissors",
  Digit3: "paper",
  Numpad3: "paper",
  KeyP: "paper",
};

const ui = {
  playerScore: document.querySelector("#player-score"),
  computerScore: document.querySelector("#computer-score"),
  roundNumber: document.querySelector("#round-number"),
  statusMessage: document.querySelector("#status-message"),
  duelDisplay: document.querySelector("#duel-display"),
  playerChoiceDisplay: document.querySelector("#player-choice-display"),
  computerChoiceDisplay: document.querySelector("#computer-choice-display"),
  choiceButtons: document.querySelectorAll(".choice-btn"),
  newGameBtn: document.querySelector("#new-game-btn"),
  historyEmpty: document.querySelector("#history-empty"),
  historyList: document.querySelector("#history-list"),
};

let state = loadState() ?? createInitialState();
let renderPending = false;

function renderGame() {
  const focused = document.activeElement;
  render(state, ui);

  if (focused?.matches(".choice-btn:disabled")) {
    ui.newGameBtn.focus();
  }
}

function scheduleRender() {
  if (renderPending) {
    return;
  }

  renderPending = true;
  requestAnimationFrame(() => {
    renderPending = false;
    renderGame();
  });
}

function setState(nextState) {
  if (nextState === state) {
    return;
  }

  state = nextState;
  saveState(state);
  scheduleRender();
}

function makeMove(playerChoice) {
  const computerChoice = getChoiceByRoll(Math.random());
  setState(playRound(state, playerChoice, computerChoice));
}

function startNewGame() {
  setState(createInitialState());
}

for (const button of ui.choiceButtons) {
  button.addEventListener("click", () => {
    makeMove(button.dataset.choice);
  });
}

ui.newGameBtn.addEventListener("click", startNewGame);

document.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  if (event.code === "KeyN") {
    startNewGame();
    return;
  }

  const choice = KEY_TO_CHOICE[event.code];
  if (choice !== undefined) {
    makeMove(choice);
  }
});

renderGame();
