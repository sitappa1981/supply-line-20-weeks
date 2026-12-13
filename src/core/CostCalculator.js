import { GAME_CONFIG } from "../config/gameConfig.js";

export function calculateCost(inventory, backlog, config = GAME_CONFIG) {
  const holdingCost = inventory * config.holdingCostPerUnit;
  const backlogCost = backlog * config.backlogCostPerUnit;
  return {
    holdingCost,
    backlogCost,
    weeklyCost: holdingCost + backlogCost,
  };
}
