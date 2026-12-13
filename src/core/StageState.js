import { GAME_CONFIG, STAGE_IDS } from "../config/gameConfig.js";
import { createPipeline } from "./Pipeline.js";

export function createStageState(id) {
  const isFactory = id === STAGE_IDS.FACTORY;
  const isRetailer = id === STAGE_IDS.RETAILER;

  return {
    id,
    inventory: GAME_CONFIG.initialInventory,
    backlog: 0,
    receivedOrder: 0,
    incomingThisWeek: 0,
    shippedThisWeek: 0,
    upstreamShipmentThisWeek: 0,
    decisionThisWeek: 0,
    holdingCost: 0,
    backlogCost: 0,
    weeklyCost: 0,
    totalHoldingCost: 0,
    totalBacklogCost: 0,
    totalCost: 0,
    shipmentPipeline: isFactory
      ? []
      : createPipeline(GAME_CONFIG.shipmentLeadTime, GAME_CONFIG.initialFlow),
    orderPipeline: isRetailer
      ? []
      : createPipeline(GAME_CONFIG.orderLeadTime, GAME_CONFIG.initialFlow),
    productionPipeline: isFactory
      ? createPipeline(GAME_CONFIG.productionLeadTime, GAME_CONFIG.initialFlow)
      : [],
    receivedOrderHistory: [],
    inventoryHistory: [],
    backlogHistory: [],
    shippedHistory: [],
    decisionHistory: [],
    inboundPipelineHistory: [],
    weeklyCostHistory: [],
    totalCostHistory: [],
    turnSummary: null,
  };
}
