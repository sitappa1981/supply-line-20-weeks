import { ROLE_INFO, STAGE_IDS } from "../config/gameConfig.js";
import { renderHistoryChart } from "./charts.js";

function max(values) {
  return values.length ? Math.max(...values) : 0;
}

export function renderResultScreen(root, state, { onReplay, onRoleSelect }) {
  const stage = state.stages[state.playerStageId];
  const role = ROLE_INFO[state.playerStageId];
  const finalIndex = stage.inventoryHistory.length - 1;

  root.innerHTML = `
    <main class="result-shell role-theme-${stage.id}">
      <header class="result-header">
        <p class="eyebrow">20 WEEKS COMPLETE</p>
        <h1>サプライチェーン<br><span>最終レポート</span></h1>
        <p>${role.name} / ${role.english} として20週間を完走しました。</p>
      </header>
      <p class="result-guidance">在庫を多く持ちすぎても、欠品・未処理を多く発生させてもコストが増えます。両方を抑えることが目標です。</p>
      <section class="result-score">
        <article data-field="player-result-cost">
          <span>あなたの総コスト</span><strong>${stage.totalCost} pt</strong><small>↓ 低いほど良い</small>
          <dl class="result-cost-breakdown">
            <div><dt>在庫保有コスト合計</dt><dd data-field="result-holding-cost">${stage.totalHoldingCost} pt</dd></div>
            <div><dt>バックオーダーコスト合計</dt><dd data-field="result-backlog-cost">${stage.totalBacklogCost} pt</dd></div>
            <div><dt>合計</dt><dd data-field="result-total-cost">${stage.totalCost} pt</dd></div>
          </dl>
        </article>
        <article data-field="chain-result-cost"><span>チェーン全体コスト</span><strong>${state.chainTotalCost} pt</strong><small>↓ 低いほど良い</small></article>
      </section>
      <section class="result-metrics">
        <article><span>最大在庫</span><strong>${max(stage.inventoryHistory)}</strong></article>
        <article><span>最大バックオーダー</span><strong>${max(stage.backlogHistory)}</strong></article>
        <article><span>最大${stage.id === STAGE_IDS.FACTORY ? "生産" : "発注"}量</span><strong>${max(stage.decisionHistory)}</strong></article>
        <article><span>最終在庫</span><strong>${stage.inventoryHistory[finalIndex]}</strong></article>
        <article><span>最終バックオーダー</span><strong>${stage.backlogHistory[finalIndex]}</strong></article>
      </section>
      <section class="result-chart chart-panel">
        <div class="panel-title"><span>FULL HISTORY</span><h2>20週間の推移</h2></div>
        <p class="sr-only">20週間の顧客需要、在庫、発注または生産、バックオーダーを折れ線で表示します。</p>
        <div class="chart-wrap result-chart-wrap"><canvas id="result-chart" role="img" aria-label="20週間の顧客需要、在庫、発注、バックオーダー履歴"></canvas></div>
      </section>
      <div class="result-actions">
        <button class="primary-button" type="button" data-action="replay">同じ役割でもう一度</button>
        <button class="secondary-button" type="button" data-action="roles">役割選択へ戻る</button>
      </div>
    </main>
  `;

  root.querySelector('[data-action="replay"]').addEventListener("click", onReplay);
  root.querySelector('[data-action="roles"]').addEventListener("click", onRoleSelect);
  renderHistoryChart(root.querySelector("#result-chart"), stage, state.demandHistory);
}
