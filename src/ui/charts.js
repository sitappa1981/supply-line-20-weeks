import Chart from "chart.js/auto";

Chart.defaults.color = "#9eacba";
Chart.defaults.font.family = 'Inter, "Segoe UI", sans-serif';

let activeChart = null;

export function destroyChart() {
  if (activeChart) {
    activeChart.destroy();
    activeChart = null;
  }
}

const ROLE_COLORS = {
  retailer: "#4dd394",
  wholesaler: "#5da9ff",
  distributor: "#f3a34d",
  factory: "#ff6577",
};

export function renderHistoryChart(canvas, stage, demandData = stage.receivedOrderHistory) {
  destroyChart();
  const labels = stage.inventoryHistory.map((_, index) => `W${index + 1}`);
  activeChart = new Chart(canvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: demandData === stage.receivedOrderHistory ? "需要 / 受注" : "顧客需要",
          data: demandData,
          borderColor: "#d9e4f0",
          backgroundColor: "#d9e4f0",
          tension: 0.2,
        },
        {
          label: "在庫",
          data: stage.inventoryHistory,
          borderColor: "#4dd394",
          backgroundColor: "#4dd394",
          tension: 0.2,
        },
        {
          label: stage.id === "factory" ? "生産量" : "発注量",
          data: stage.decisionHistory,
          borderColor: ROLE_COLORS[stage.id],
          backgroundColor: ROLE_COLORS[stage.id],
          tension: 0.2,
        },
        {
          label: "バックオーダー",
          data: stage.backlogHistory,
          borderColor: "#ff6577",
          backgroundColor: "#ff6577",
          tension: 0.2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 200 },
      interaction: { mode: "index", intersect: false },
      scales: {
        x: { grid: { color: "rgba(255,255,255,0.06)" } },
        y: {
          beginAtZero: true,
          ticks: { precision: 0 },
          grid: { color: "rgba(255,255,255,0.08)" },
        },
      },
      plugins: {
        legend: { labels: { usePointStyle: true, boxWidth: 8 } },
      },
    },
  });
}
