import { decideForNpc } from "../ai/NpcPolicy.js";
import {
  GAME_CONFIG,
  STAGE_IDS,
  STAGE_ORDER,
} from "../config/gameConfig.js";
import { debugLog } from "../utils/debug.js";
import { calculateCost } from "./CostCalculator.js";
import { advancePipeline, enqueuePipeline } from "./Pipeline.js";

function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export function validateDecision(value, config = GAME_CONFIG) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return 0;
  return Math.min(config.maxDecision, Math.max(0, Math.round(numericValue)));
}

export function resolveShipment(inventory, receivedOrder, previousBacklog) {
  const requiredQuantity = receivedOrder + previousBacklog;
  const shipped = Math.min(inventory, requiredQuantity);
  return {
    shipped,
    inventory: inventory - shipped,
    backlog: requiredQuantity - shipped,
  };
}

function advanceInboundPipeline(stage) {
  const pipelineName = stage.id === STAGE_IDS.FACTORY
    ? "productionPipeline"
    : "shipmentPipeline";
  const { arrived, nextPipeline } = advancePipeline(stage[pipelineName], 0);
  stage[pipelineName] = nextPipeline;
  return arrived;
}

function advanceOrderPipeline(stage) {
  if (stage.id === STAGE_IDS.RETAILER) return null;
  const { arrived, nextPipeline } = advancePipeline(stage.orderPipeline, 0);
  stage.orderPipeline = nextPipeline;
  return arrived;
}

export function prepareWeek(currentState) {
  if (currentState.status !== "playing" || currentState.phase === "decision") {
    return currentState;
  }

  const state = cloneState(currentState);
  debugLog("[TURN START]", { week: state.week, state });

  for (const stageId of STAGE_ORDER) {
    state.stages[stageId].upstreamShipmentThisWeek = 0;
  }

  for (const stageId of STAGE_ORDER) {
    const stage = state.stages[stageId];
    const inventoryBeforeArrival = stage.inventory;
    const backlogBefore = stage.backlog;
    const arrivingShipment = advanceInboundPipeline(stage);
    const arrivingOrder = advanceOrderPipeline(stage);

    stage.incomingThisWeek = arrivingShipment;
    stage.inventory += arrivingShipment;
    stage.receivedOrder = stageId === STAGE_IDS.RETAILER
      ? GAME_CONFIG.demandByWeek(state.week)
      : arrivingOrder;
    state.customerDemand = GAME_CONFIG.demandByWeek(state.week);

    const shipment = resolveShipment(
      stage.inventory,
      stage.receivedOrder,
      stage.backlog,
    );
    stage.inventory = shipment.inventory;
    stage.backlog = shipment.backlog;
    stage.shippedThisWeek = shipment.shipped;
    const cost = calculateCost(stage.inventory, stage.backlog);
    stage.holdingCost = cost.holdingCost;
    stage.backlogCost = cost.backlogCost;
    stage.weeklyCost = cost.weeklyCost;
    stage.turnSummary = {
      inventoryBeforeArrival,
      inventoryAfter: stage.inventory,
      backlogBefore,
      backlogAfter: stage.backlog,
      arrived: arrivingShipment,
      shipped: shipment.shipped,
    };

    debugLog("[ARRIVAL]", { stageId, arrivingShipment });
    debugLog("[ORDER RECEIVED]", {
      stageId,
      incomingOrder: stage.receivedOrder,
    });
    debugLog("[SHIPMENT]", {
      stageId,
      requested: stage.receivedOrder + backlogBefore,
      shipped: shipment.shipped,
    });
    debugLog("[BACKLOG]", {
      stageId,
      backlogBefore,
      backlogAfter: stage.backlog,
    });

    if (stageId !== STAGE_IDS.RETAILER) {
      const downstreamId = STAGE_ORDER[STAGE_ORDER.indexOf(stageId) - 1];
      const downstream = state.stages[downstreamId];
      downstream.shipmentPipeline = enqueuePipeline(
        downstream.shipmentPipeline,
        shipment.shipped,
      );
      downstream.upstreamShipmentThisWeek = shipment.shipped;
    }
  }

  state.phase = "decision";
  assertValidState(state);
  return state;
}

function registerDecisions(state) {
  const links = [
    [STAGE_IDS.RETAILER, STAGE_IDS.WHOLESALER],
    [STAGE_IDS.WHOLESALER, STAGE_IDS.DISTRIBUTOR],
    [STAGE_IDS.DISTRIBUTOR, STAGE_IDS.FACTORY],
  ];

  for (const [downstreamId, upstreamId] of links) {
    const decision = state.stages[downstreamId].decisionThisWeek;
    const upstream = state.stages[upstreamId];
    upstream.orderPipeline = enqueuePipeline(upstream.orderPipeline, decision);
  }

  const factory = state.stages[STAGE_IDS.FACTORY];
  factory.productionPipeline = enqueuePipeline(
    factory.productionPipeline,
    factory.decisionThisWeek,
  );
}

function appendHistoryAndCosts(state) {
  let chainTotalCost = 0;

  for (const stageId of STAGE_ORDER) {
    const stage = state.stages[stageId];
    const cost = calculateCost(stage.inventory, stage.backlog);
    stage.holdingCost = cost.holdingCost;
    stage.backlogCost = cost.backlogCost;
    stage.weeklyCost = cost.weeklyCost;
    stage.totalHoldingCost += cost.holdingCost;
    stage.totalBacklogCost += cost.backlogCost;
    stage.totalCost += cost.weeklyCost;
    stage.receivedOrderHistory.push(stage.receivedOrder);
    stage.inventoryHistory.push(stage.inventory);
    stage.backlogHistory.push(stage.backlog);
    stage.shippedHistory.push(stage.shippedThisWeek);
    stage.decisionHistory.push(stage.decisionThisWeek);
    const inboundPipeline = stage.id === STAGE_IDS.FACTORY
      ? stage.productionPipeline
      : stage.shipmentPipeline;
    stage.inboundPipelineHistory.push(
      inboundPipeline.reduce((sum, value) => sum + value, 0),
    );
    stage.weeklyCostHistory.push(stage.weeklyCost);
    stage.totalCostHistory.push(stage.totalCost);
    chainTotalCost += stage.totalCost;

    debugLog("[COST]", { stageId, ...cost });
    debugLog("[PIPELINE]", {
      stageId,
      shipmentPipeline: stage.shipmentPipeline,
      orderPipeline: stage.orderPipeline,
      productionPipeline: stage.productionPipeline,
    });
  }

  state.demandHistory.push(state.customerDemand);
  state.chainTotalCost = chainTotalCost;
  state.chainCostHistory.push(chainTotalCost);
}

export function processTurn(currentState, playerDecision) {
  if (currentState.status !== "playing") {
    throw new Error("Cannot play a turn after the game has finished");
  }
  if (currentState.phase !== "decision") {
    throw new Error("The week must be prepared before a decision is made");
  }

  const state = cloneState(currentState);
  for (const stageId of STAGE_ORDER) {
    const stage = state.stages[stageId];
    stage.decisionThisWeek = stageId === state.playerStageId
      ? validateDecision(playerDecision)
      : decideForNpc(stage);
    debugLog("[DECISION]", {
      stageId,
      orderPlaced: stage.decisionThisWeek,
      controller: stageId === state.playerStageId ? "PLAYER" : "NPC",
    });
  }

  registerDecisions(state);
  appendHistoryAndCosts(state);
  assertValidState(state);

  if (state.week >= state.totalWeeks) {
    state.status = "finished";
    state.phase = "complete";
    debugLog("[TURN END]", { week: state.week, state });
    return state;
  }

  state.week += 1;
  state.phase = "unprepared";
  const nextState = prepareWeek(state);
  debugLog("[TURN END]", { week: state.week - 1, state: nextState });
  return nextState;
}

export function assertValidState(state) {
  for (const stageId of STAGE_ORDER) {
    const stage = state.stages[stageId];
    const values = [
      stage.inventory,
      stage.backlog,
      stage.receivedOrder,
      stage.incomingThisWeek,
      stage.shippedThisWeek,
      stage.upstreamShipmentThisWeek,
      stage.decisionThisWeek,
      stage.holdingCost,
      stage.backlogCost,
      stage.weeklyCost,
      stage.totalHoldingCost,
      stage.totalBacklogCost,
      stage.totalCost,
    ];
    if (values.some((value) => !Number.isFinite(value))) {
      throw new Error(`Non-finite value detected for ${stageId}`);
    }
    if (stage.inventory < 0 || stage.backlog < 0) {
      throw new Error(`Negative inventory or backlog detected for ${stageId}`);
    }
  }
}
