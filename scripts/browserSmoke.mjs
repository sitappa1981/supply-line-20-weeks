import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

const browserPaths = process.platform === "win32"
  ? [
      "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    ]
  : ["/usr/bin/google-chrome", "/usr/bin/chromium"];
const executablePath = browserPaths.find(existsSync);
const baseUrl = "http://localhost:5173";

if (!executablePath) {
  throw new Error("Edge, Chrome, or Chromium is required for the browser smoke test");
}

const vitePath = new URL("../node_modules/vite/bin/vite.js", import.meta.url);
const server = spawn(process.execPath, [vitePath.pathname.slice(process.platform === "win32" ? 1 : 0), "--host", "127.0.0.1", "--port", "5173"], {
  stdio: "ignore",
});

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // The development server may still be starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Vite development server did not start");
}

async function measureLayout(page, { name, width, height, selector, allowVerticalOverflow = 4 }) {
  await page.setViewportSize({ width, height });
  await page.waitForSelector(selector);
  await page.waitForTimeout(150);
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }));
  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth + 1,
    `${name} has horizontal overflow: ${metrics.scrollWidth}px > ${metrics.innerWidth}px`,
  );
  assert.ok(
    metrics.scrollHeight <= metrics.innerHeight + allowVerticalOverflow,
    `${name} is too tall: ${metrics.scrollHeight}px > ${metrics.innerHeight}px + ${allowVerticalOverflow}px`,
  );
  return metrics;
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 900 } });
  const pageErrors = [];
  const layoutReport = { start: {}, game: {}, result: {}, mobile: {} };
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".role-select");
  layoutReport.start["1920x900"] = await measureLayout(page, {
    name: "Start 1920x900",
    width: 1920,
    height: 900,
    selector: ".start-shell",
  });
  assert.match(await page.locator('[data-field="game-objective"]').innerText(), /総コストをできるだけ低く/);
  assert.match(await page.locator('[data-field="game-objective"]').innerText(), /在庫1個につき1pt \/ 週/);

  for (const role of ["wholesaler", "distributor", "factory", "retailer"]) {
    await page.check(`input[value="${role}"]`);
    await page.click('[data-action="start"]');
    await page.waitForSelector(".game-shell");
    assert.match(await page.locator(".week-display").innerText(), /01/);
    assert.equal(await page.locator("#history-chart").count(), 1);
    assert.match(await page.locator('[data-field="total-cost"]').innerText(), /低いほど良い/);
    assert.equal(await page.locator('[data-field="weekly-holding-cost"]').count(), 1);
    assert.equal(await page.locator('[data-field="weekly-backlog-cost"]').count(), 1);
    assert.equal(await page.locator('[data-field="inbound-total"]').count(), 1);
    assert.equal(await page.locator(".debug-panel").count(), 0);
    assert.equal(
      await page.locator('[data-field="upstream-shipment"]').count(),
      role === "factory" ? 0 : 1,
    );

    if (role !== "retailer") {
      await page.click('[data-action="reset"]');
      await page.click('[data-action="confirm-reset"]');
      await page.waitForSelector(".role-select");
    }
  }

  for (const [width, height] of [[1920, 900], [1920, 950], [1600, 900]]) {
    layoutReport.game[`${width}x${height}`] = await measureLayout(page, {
      name: `Game ${width}x${height}`,
      width,
      height,
      selector: ".game-shell",
    });
  }

  await page.click('[data-action="next"]');
  await page.waitForFunction(() => document.querySelector(".week-display")?.textContent.includes("02"));
  assert.equal(await page.locator('[data-field="inbound-week-1"]').count(), 1);
  assert.equal(await page.locator('[data-field="inbound-week-2"]').count(), 1);

  for (let week = 2; week <= 20; week += 1) {
    await page.click('[data-action="next"]');
  }
  await page.waitForSelector(".result-shell");
  assert.match(await page.locator(".result-header").innerText(), /20 WEEKS COMPLETE/);
  assert.equal(await page.locator("#result-chart").count(), 1);
  assert.match(await page.locator('[data-field="player-result-cost"]').innerText(), /低いほど良い/);
  assert.match(await page.locator('[data-field="chain-result-cost"]').innerText(), /低いほど良い/);
  const holdingCost = Number.parseInt(await page.locator('[data-field="result-holding-cost"]').innerText(), 10);
  const backlogCost = Number.parseInt(await page.locator('[data-field="result-backlog-cost"]').innerText(), 10);
  const totalCost = Number.parseInt(await page.locator('[data-field="result-total-cost"]').innerText(), 10);
  assert.equal(holdingCost + backlogCost, totalCost);

  for (const [width, height] of [[1920, 900], [1920, 950], [1600, 900]]) {
    layoutReport.result[`${width}x${height}`] = await measureLayout(page, {
      name: `Result ${width}x${height}`,
      width,
      height,
      selector: ".result-shell",
    });
  }

  await page.click('[data-action="replay"]');
  await page.waitForSelector(".game-shell");
  assert.match(await page.locator(".week-display").innerText(), /01/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  const overflowingElements = await page.evaluate(() => [...document.querySelectorAll("body *")]
    .filter((element) => element.getBoundingClientRect().right > window.innerWidth)
    .map((element) => `${element.tagName.toLowerCase()}.${element.className}`));
  assert.deepEqual(overflowingElements, []);
  layoutReport.mobile["390x844"] = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }));

  await page.click('[data-action="reset"]');
  await page.click('[data-action="confirm-reset"]');
  await page.waitForSelector(".role-select");
  assert.deepEqual(pageErrors, []);
  console.log(JSON.stringify(layoutReport, null, 2));
  console.log("Browser smoke passed: 4 roles, week progression, result, replay, and role select.");
} finally {
  await browser?.close();
  server.kill();
}
