export const STAGE_IDS = {
  RETAILER: "retailer",
  WHOLESALER: "wholesaler",
  DISTRIBUTOR: "distributor",
  FACTORY: "factory",
};

export const STAGE_ORDER = Object.values(STAGE_IDS);

export const GAME_CONFIG = {
  totalWeeks: 20,
  initialInventory: 12,
  initialFlow: 4,
  orderLeadTime: 1,
  shipmentLeadTime: 2,
  productionLeadTime: 2,
  holdingCostPerUnit: 1,
  backlogCostPerUnit: 2,
  maxDecision: 999,
  demandByWeek(week) {
    return week <= 4 ? 4 : 8;
  },
};

export const ROLE_INFO = {
  retailer: {
    name: "小売",
    english: "Retailer",
    description: "顧客需要を直接受け、卸売へ商品を発注します。",
  },
  wholesaler: {
    name: "卸売",
    english: "Wholesaler",
    description: "小売から注文を受け、流通へ商品を発注します。",
  },
  distributor: {
    name: "流通",
    english: "Distributor",
    description: "卸売から注文を受け、工場へ商品を発注します。",
  },
  factory: {
    name: "工場",
    english: "Factory",
    description: "流通から注文を受け、商品の生産量を決めます。",
  },
};
