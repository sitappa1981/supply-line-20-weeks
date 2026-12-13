import { GameEngine } from "./core/GameEngine.js";
import { renderGameScreen } from "./ui/renderGameScreen.js";
import { renderResultScreen } from "./ui/renderResultScreen.js";
import { renderStartScreen } from "./ui/renderStartScreen.js";
import "./styles/main.css";

const root = document.querySelector("#app");
let engine = null;

function showStart() {
  engine = null;
  renderStartScreen(root, startGame);
}

function startGame(stageId) {
  engine = new GameEngine(stageId);
  showGame();
}

function showGame() {
  const state = engine.getState();
  if (state.status === "finished") {
    renderResultScreen(root, state, {
      onReplay: () => {
        engine.restart();
        showGame();
      },
      onRoleSelect: showStart,
    });
    return;
  }

  renderGameScreen(root, state, {
    onDecision: (decision) => {
      engine.playTurn(decision);
      showGame();
    },
    onReset: showStart,
  });
}

showStart();
