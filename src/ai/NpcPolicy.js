import { STAGE_IDS } from "../config/gameConfig.js";
import { NPC_CONFIG } from "../config/npcConfig.js";

export function decideForNpc(stage, config = NPC_CONFIG) {
  const recentOrders = [...stage.receivedOrderHistory, stage.receivedOrder]
    .slice(-config.historyWindow);
  const average = recentOrders.reduce((sum, value) => sum + value, 0) /
    recentOrders.length;
  const expectedDemand = Math.round(average);
  const inboundPipeline = stage.id === STAGE_IDS.FACTORY
    ? stage.productionPipeline
    : stage.shipmentPipeline;
  const inventoryPosition = stage.inventory +
    inboundPipeline.reduce((sum, value) => sum + value, 0) - stage.backlog;
  const targetInventoryPosition = expectedDemand * config.targetWeeks;
  const gap = targetInventoryPosition - inventoryPosition;
  const decision = Math.round(expectedDemand + gap * config.correctionRate);

  return Math.min(config.maxDecision, Math.max(0, decision));
}
