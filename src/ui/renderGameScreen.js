import { ROLE_INFO, STAGE_ORDER, STAGE_IDS } from "../config/gameConfig.js";
import { isDebugEnabled } from "../utils/debug.js";
import { renderHistoryChart } from "./charts.js";

function inboundPipeline(stage) {
  return stage.id === STAGE_IDS.FACTORY
    ? stage.productionPipeline
    : stage.shipmentPipeline;
}

function renderDebugPanel(state) {
  if (!isDebugEnabled()) return "";
  const debugState = Object.fromEntries(STAGE_ORDER.map((id) => {
    const stage = state.stages[id];
    return [id, {
      inventory: stage.inventory,
      backlog: stage.backlog,
      orderPipeline: stage.orderPipeline,
      shipmentPipeline: stage.shipmentPipeline,
      productionPipeline: stage.productionPipeline,
      decision: stage.decisionThisWeek,
    }];
  }));
  return `<details class="debug-panel" open><summary>Debug: 全役状態</summary><pre>${JSON.stringify(debugState, null, 2)}</pre></details>`;
}

export function renderGameScreen(root, state, { onDecision, onReset }) {
  const stage = state.stages[state.playerStageId];
  const role = ROLE_INFO[state.playerStageId];
  const pipeline = inboundPipeline(stage);
  const inputLabel = stage.id === STAGE_IDS.FACTORY ? "今週の生産量" : "今週の発注量";
  const buttonLabel = stage.id === STAGE_IDS.FACTORY
    ? "生産指示を確定して次の週へ"
    : "発注して次の週へ";
  const receivedLabel = stage.id === STAGE_IDS.RETAILER ? "顧客需要" : "今週の受注";
  const suggestedValue = stage.decisionHistory.at(-1) ?? 4;
  const latestDecision = stage.decisionHistory.at(-1);
  const isFactory = stage.id === STAGE_IDS.FACTORY;
  const pipelineTotal = pipeline.reduce((sum, value) => sum + value, 0);
  const summary = stage.turnSummary;

  root.innerHTML = `
    <main class="game-shell role-theme-${stage.id}">
      <header class="game-header">
        <div class="brand-mini"><span>SUPPLY LINE</span><strong>20 WEEKS</strong></div>
        <div class="week-display"><span>WEEK</span><strong>${String(state.week).padStart(2, "0")}</strong><small>/ ${state.totalWeeks}</small></div>
        <div class="header-role"><span>担当</span><strong>${role.name}</strong><small>${role.english}</small></div>
        <div class="header-cost" data-field="total-cost"><span>累計コスト</span><strong>${stage.totalCost} pt</strong><small>↓ 低いほど良い · CHAIN ${state.chainTotalCost} pt</small></div>
        <button class="text-button" type="button" data-action="reset">リセット</button>
      </header>

      <div class="chain-map" aria-label="サプライチェーン">
        ${STAGE_ORDER.map((id, index) => `
          <span class="${id === stage.id ? "active" : ""}">${ROLE_INFO[id].name}</span>${index < STAGE_ORDER.length - 1 ? "<i>→</i>" : ""}
        `).join("")}
      </div>

      <section class="decision-board">
        <div class="kpi-grid">
          <article class="kpi demand"><span>${receivedLabel}</span><strong>${stage.receivedOrder}</strong><small>units</small></article>
          <article class="kpi inventory"><span>現在庫</span><strong>${stage.inventory}</strong><small>units</small></article>
          <article class="kpi backlog ${stage.backlog > 0 ? "alert" : ""}"><span>${stage.backlog > 0 ? "! " : "✓ "}バックオーダー</span><strong>${stage.backlog}</strong><small>units</small></article>
          <article class="kpi arrival"><span>今週入荷</span><strong>+${stage.incomingThisWeek}</strong><small>units</small></article>
        </div>

        <aside class="pipeline-panel">
          <div class="panel-title"><span>${isFactory ? "PRODUCTION" : "ORDER STATUS"}</span><h2>${isFactory ? "生産の状況" : "発注の状況"}</h2></div>
          <dl class="flow-summary">
            <div><dt>直近の${isFactory ? "生産指示" : "発注"}量</dt><dd data-field="latest-decision">${latestDecision ?? "未確定"}</dd></div>
            ${isFactory
              ? ""
              : `<div><dt>上流から今週発送された量</dt><dd data-field="upstream-shipment">${stage.upstreamShipmentThisWeek}</dd></div>`}
            <div><dt>現在${isFactory ? "生産中" : "輸送中"}</dt><dd data-field="inbound-total">${pipelineTotal}</dd></div>
          </dl>
          <div class="pipeline-track">
            <div data-field="inbound-week-1"><span>1週後</span><strong>${pipeline[0] ?? 0}</strong></div>
            <i></i>
            <div data-field="inbound-week-2"><span>2週後</span><strong>${pipeline[1] ?? 0}</strong></div>
          </div>
          <p>${isFactory
            ? `合計 <strong>${pipelineTotal}</strong> units が生産中で、まだ在庫には含まれていません。`
            : "発注した商品がすぐ発送されるとは限りません。上流が実際に発送できた数量だけが輸送中在庫になります。"}</p>
        </aside>

        <section class="order-panel">
          <div>
            <span class="order-kicker">DECISION</span>
            <h2>${inputLabel}</h2>
            <p>到着予定と現在庫を確認して、0〜999で入力してください。</p>
          </div>
          <div class="stepper">
            <button type="button" data-step="-1" aria-label="1減らす">−</button>
            <input type="number" id="decision-input" min="0" max="999" step="1" value="${suggestedValue}" aria-label="${inputLabel}">
            <button type="button" data-step="1" aria-label="1増やす">＋</button>
          </div>
          <button class="primary-button decision-button" type="button" data-action="next">${buttonLabel}</button>
        </section>
      </section>

      <section class="lower-grid">
        <article class="operations-panel">
          <div class="panel-title"><span>THIS WEEK</span><h2>今週の処理</h2></div>
          <dl>
            <div><dt>期首在庫</dt><dd>${summary.inventoryBeforeArrival}</dd></div>
            <div><dt>入荷</dt><dd class="positive">+${summary.arrived}</dd></div>
            <div><dt>出荷</dt><dd>−${summary.shipped}</dd></div>
            <div><dt>現在庫</dt><dd>${summary.inventoryAfter}</dd></div>
            <div><dt>バックオーダー</dt><dd>${summary.backlogBefore} → ${summary.backlogAfter}</dd></div>
            <div class="cost-total"><dt>今週コスト</dt><dd data-field="weekly-cost">${stage.weeklyCost} pt</dd></div>
            <div><dt>在庫保有 <small>1pt / 個 / 週</small></dt><dd data-field="weekly-holding-cost">${stage.holdingCost} pt</dd></div>
            <div><dt>欠品・未処理 <small>2pt / 個 / 週</small></dt><dd data-field="weekly-backlog-cost">${stage.backlogCost} pt</dd></div>
            <div><dt>累計内訳</dt><dd data-field="cumulative-cost-breakdown">在庫 ${stage.totalHoldingCost} / 未処理 ${stage.totalBacklogCost} pt</dd></div>
          </dl>
        </article>
        <article class="chart-panel">
          <div class="panel-title"><span>HISTORY</span><h2>あなたの推移</h2></div>
          <p class="sr-only">週ごとの需要または受注、在庫、発注または生産、バックオーダーを折れ線で表示します。</p>
          <div class="chart-wrap"><canvas id="history-chart" role="img" aria-label="需要、在庫、発注、バックオーダー履歴"></canvas></div>
        </article>
      </section>
      ${renderDebugPanel(state)}
    </main>
    <dialog class="reset-dialog">
      <h2>ゲームを終了しますか？</h2>
      <p>現在の20週間の進行は失われます。</p>
      <div><button class="secondary-button" data-action="cancel-reset">続ける</button><button class="danger-button" data-action="confirm-reset">役割選択へ戻る</button></div>
    </dialog>
  `;

  const input = root.querySelector("#decision-input");
  const submit = () => onDecision(input.value);
  root.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      const value = Number(input.value) || 0;
      input.value = Math.min(999, Math.max(0, value + Number(button.dataset.step)));
      input.focus();
    });
  });
  root.querySelector('[data-action="next"]').addEventListener("click", submit);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") submit();
  });

  const dialog = root.querySelector(".reset-dialog");
  root.querySelector('[data-action="reset"]').addEventListener("click", () => dialog.showModal());
  root.querySelector('[data-action="cancel-reset"]').addEventListener("click", () => dialog.close());
  root.querySelector('[data-action="confirm-reset"]').addEventListener("click", onReset);

  renderHistoryChart(root.querySelector("#history-chart"), stage);
}
