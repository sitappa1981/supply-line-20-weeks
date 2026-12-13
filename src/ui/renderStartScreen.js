import { ROLE_INFO, STAGE_ORDER } from "../config/gameConfig.js";
import { destroyChart } from "./charts.js";

export function renderStartScreen(root, onStart) {
  destroyChart();
  root.innerHTML = `
    <main class="start-shell">
      <section class="start-intro">
        <p class="eyebrow">SUPPLY CHAIN SIMULATION</p>
        <h1>Supply Line:<br><span>20 Weeks</span></h1>
        <p class="lead">届くまでの時間を読み、在庫と欠品の間で決断する。<br>あなたの発注は、数週間後の現場を救うか、圧迫するか。</p>
        <div class="objective-card" data-field="game-objective">
          <strong>目標: サプライチェーンの総コストをできるだけ低く抑える</strong>
          <span>コストは低いほど良い。在庫1個につき1pt / 週、未処理1個につき2pt / 週。</span>
        </div>
        <div class="rule-strip" aria-label="ゲーム概要">
          <span><strong>20</strong> 週間</span>
          <span><strong>1</strong> 商品</span>
          <span><strong>3</strong> NPC</span>
        </div>
      </section>
      <section class="role-select" aria-labelledby="role-heading">
        <div class="section-heading">
          <span>01</span>
          <div><p>YOUR POSITION</p><h2 id="role-heading">担当する役割を選択</h2></div>
        </div>
        <div class="role-grid">
          ${STAGE_ORDER.map((id, index) => {
            const role = ROLE_INFO[id];
            return `
              <label class="role-card role-${id}">
                <input type="radio" name="role" value="${id}" ${index === 0 ? "checked" : ""}>
                <span class="role-index">0${index + 1}</span>
                <strong>${role.name}</strong>
                <small>${role.english}</small>
                <p>${role.description}</p>
              </label>
            `;
          }).join("")}
        </div>
        <button class="primary-button start-button" type="button" data-action="start">この役割で開始</button>
      </section>
    </main>
  `;

  root.querySelector('[data-action="start"]').addEventListener("click", () => {
    const selected = root.querySelector('input[name="role"]:checked');
    onStart(selected.value);
  });
}
