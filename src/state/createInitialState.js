import { GAME_CONFIG, STAGE_ORDER } from "../config/gameConfig.js";
import { createStageState } from "../core/StageState.js";

export function createInitialState(playerStageId) {
  if (!STAGE_ORDER.includes(playerStageId)) {
    throw new Error(`Unknown player stage: ${playerStageId}`);
  }

  return {
    week: 1,
    totalWeeks: GAME_CONFIG.totalWeeks,
    playerStageId,
    stages: Object.fromEntries(
      STAGE_ORDER.map((stageId) => [stageId, createStageState(stageId)]),
    ),
    customerDemand: GAME_CONFIG.demandByWeek(1),
    demandHistory: [],
    chainTotalCost: 0,
    chainCostHistory: [],
    status: "playing",
    phase: "unprepared",
  };
}
