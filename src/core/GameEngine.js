import { createInitialState } from "../state/createInitialState.js";
import { prepareWeek, processTurn } from "./TurnProcessor.js";

export class GameEngine {
  constructor(playerStageId) {
    this.playerStageId = playerStageId;
    this.state = prepareWeek(createInitialState(playerStageId));
  }

  playTurn(decision) {
    this.state = processTurn(this.state, decision);
    return this.state;
  }

  restart() {
    this.state = prepareWeek(createInitialState(this.playerStageId));
    return this.state;
  }

  getState() {
    return this.state;
  }
}
