import { describe, expect, test } from "vitest";
import { GameEngine } from "../src/core/GameEngine.js";
import { STAGE_ORDER } from "../src/config/gameConfig.js";

describe("20-week classroom scenario", () => {
  test.each(STAGE_ORDER)("%s completes 20 weeks and can replay", (role) => {
    const game = new GameEngine(role);
    for (let week = 1; week <= 20; week += 1) {
      expect(game.getState().week).toBe(week);
      game.playTurn(week <= 4 ? 4 : 8);
    }
    const final = game.getState();
    expect(final.status).toBe("finished");
    expect(final.demandHistory).toEqual([...Array(4).fill(4), ...Array(16).fill(8)]);
    expect(final.chainCostHistory).toHaveLength(20);
    expect(final.chainTotalCost).toBe(STAGE_ORDER.reduce((sum, id) => sum + final.stages[id].totalCost, 0));
    expect(() => game.playTurn(4)).toThrow();
    expect(game.restart()).toMatchObject({ playerStageId: role, week: 1, status: "playing", demandHistory: [] });
  });
});
