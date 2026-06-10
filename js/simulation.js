// State Global dari Kode Lama (Ditambahkan untuk mendukung UI Grid Card)
const state = {
  cuaca: "CERAH",
  iradiasiKustom: null,
  luasArea: 24.0,
  tipePanel: "MONOCRYSTALLINE",
  suhu: 32.0,
  performanceRatio: 0.8,
  isRunning: true,
  animationProgress: 0,

  // Database Referensi Standar
  db: {
    cuaca: {
      CERAH: { iradiasi: 5.5 },
      BERAWAN: { iradiasi: 3.0 },
      HUJAN: { iradiasi: 1.2 },
    },
    tipePanel: {
      MONOCRYSTALLINE: { efisiensi: 0.2 },
      POLYCRYSTALLINE: { efisiensi: 0.16 },
    },
  },
};

// Formatter UI
const f1 = (v) => Number(v).toFixed(1);
const f2 = (v) => Number(v).toFixed(2);
const formatRp = (v) => "Rp " + Math.round(v).toLocaleString("id-ID");

// Kalkulator Fisika dan Energi
function calculateSimulation() {
  const currentCuaca = state.db.cuaca[state.cuaca];
  const currentPanel = state.db.tipePanel[state.tipePanel];

  const h =
    state.iradiasiKustom !== null
      ? state.iradiasiKustom
      : currentCuaca.iradiasi;
  const deltaT = Math.max(0.0, state.suhu - 25.0);
  const deratingSuhu = deltaT * 0.004;
  const efisiensiAkhir = currentPanel.efisiensi * (1.0 - deratingSuhu);

  // E = A * efisiensi * H * PR
  const energiHarian =
    state.luasArea * efisiensiAkhir * h * state.performanceRatio;
  const penghematanBulanan = energiHarian * 30.0 * 1524.0;
  const reduksiCo2Harian = energiHarian * 0.87;
  const isCharging = h >= 2.5;

  return {
    h,
    deltaT,
    deratingSuhu,
    efisiensiAkhir,
    energiHarian,
    penghematanBulanan,
    reduksiCo2Harian,
    isCharging,
  };
}

// Sinkronisasi View Controller
function syncUI() {
  const res = calculateSimulation();

  // 1. Sync Grid Values & Progress
  document.getElementById("val-gcard-0").innerText = f1(res.h);
  document.getElementById("val-gcard-1").innerText = f1(state.luasArea);
  document.getElementById("val-gcard-2").innerText = f1(state.suhu);
  document.getElementById("val-gcard-3").innerText =
    Math.round(state.performanceRatio * 100) + "%";

  document.getElementById("prog-gcard-0").style.width =
    Math.min(100, (res.h / 8.0) * 100) + "%";
  document.getElementById("prog-gcard-1").style.width =
    Math.min(100, (state.luasArea / 200.0) * 100) + "%";
  document.getElementById("prog-gcard-2").style.width =
    Math.min(100, (state.suhu / 60.0) * 100) + "%";
  document.getElementById("prog-gcard-3").style.width =
    Math.min(100, ((state.performanceRatio - 0.5) / 0.5) * 100) + "%";
  document.getElementById("prog-gcard-2").style.backgroundColor =
    state.suhu > 40.0 ? "var(--danger-red)" : "var(--solar-yellow)";

  // 2. Sync Slider Label Displays
  document.getElementById("slider-val-text-0").innerText =
    f2(res.h) + " kWh/m²/hari";
  document.getElementById("slider-val-text-1").innerText =
    f1(state.luasArea) + " m²";
  document.getElementById("slider-val-text-2").innerText =
    f1(state.suhu) + " °C";
  document.getElementById("slider-val-text-3").innerText =
    Math.round(state.performanceRatio * 100) + `% (${state.performanceRatio})`;

  // 3. Thermal Badge Alert Indicator
  const thermalAlert = document.getElementById("thermal-alert");
  if (state.suhu > 25.0) {
    thermalAlert.style.display = "flex";
    document.getElementById("thermal-alert-text").innerText =
      `Penurunan Efisiensi: -${f1(res.deratingSuhu * 100)}% akibat suhu melebihi standard STP.`;
  } else {
    thermalAlert.style.display = "none";
  }

  // 4. Output Card Sync
  document.getElementById("out-main-energy").innerText = f2(res.energiHarian);
  document.getElementById("out-sub-co2").innerText =
    f1(res.reduksiCo2Harian) + " kg";
  document.getElementById("out-sub-money").innerText = formatRp(
    res.penghematanBulanan / 30.0,
  );
}

// Interaksi Tab Parameter
window.selectParam = function (idx) {
  for (let i = 0; i < 4; i++) {
    const card = document.getElementById(`gcard-${i}`);
    const view = document.getElementById(`tview-${i}`);
    if (i === idx) {
      card.classList.add("selected");
      view.classList.add("active");
    } else {
      card.classList.remove("selected");
      view.classList.remove("active");
    }
  }
};

window.setWeatherPreset = function (type) {
  state.cuaca = type;
  state.iradiasiKustom = null;
  document
    .querySelectorAll("#tview-0 .preset-btn")
    .forEach((b) => b.classList.remove("active"));
  document.getElementById(`pbtn-${type.toLowerCase()}`).classList.add("active");
  document.getElementById("slider-input-0").value =
    state.db.cuaca[type].iradiasi;
  syncUI();
};

window.setPanelPreset = function (type) {
  state.tipePanel = type;
  document
    .querySelectorAll("#tview-1 .preset-btn")
    .forEach((b) => b.classList.remove("active"));
  if (type === "MONOCRYSTALLINE")
    document.getElementById("pbtn-mono").classList.add("active");
  if (type === "POLYCRYSTALLINE")
    document.getElementById("pbtn-poly").classList.add("active");
  syncUI();
};

window.handleSliderChange = function (paramIdx, value) {
  const val = parseFloat(value);
  if (paramIdx === 0) {
    state.iradiasiKustom = val;
    document
      .querySelectorAll("#tview-0 .preset-btn")
      .forEach((b) => b.classList.remove("active"));
  }
  if (paramIdx === 1) state.luasArea = val;
  if (paramIdx === 2) state.suhu = val;
  if (paramIdx === 3) state.performanceRatio = val;
  syncUI();
};

// Canvas Animasi Off-Grid
const physicsCanvas = document.getElementById("physics-canvas");
const pCtx = physicsCanvas.getContext("2d");

function resizeCanvas() {
  const box = physicsCanvas.parentElement;
  physicsCanvas.width = box.clientWidth;
  physicsCanvas.height = box.clientHeight;
}
window.addEventListener("resize", resizeCanvas);

function getPointOnSegments(points, progress) {
  if (points.length <= 1) return points[0] || { x: 0, y: 0 };
  const totalSegments = points.length - 1;
  const scaled = progress * totalSegments;
  const idx = Math.min(totalSegments - 1, Math.floor(scaled));
  const segProgress = scaled - idx;
  return {
    x: points[idx].x + (points[idx + 1].x - points[idx].x) * segProgress,
    y: points[idx].y + (points[idx + 1].y - points[idx].y) * segProgress,
  };
}

function animationFrameTick() {
  if (state.isRunning) {
    const res = calculateSimulation();
    const tempDegradationFactor = 1.0 - res.deratingSuhu;
    state.animationProgress =
      (state.animationProgress + 0.004 * tempDegradationFactor) % 1.0;
  }
  renderPhysicsConduits();
  requestAnimationFrame(animationFrameTick);
}

function renderPhysicsConduits() {
  const w = physicsCanvas.width;
  const h = physicsCanvas.height;
  pCtx.clearRect(0, 0, w, h);

  const res = calculateSimulation();
  const p = state.animationProgress;

  // ============ REFERENCE IMAGE LAYOUT ============
  // Positioning to match the reference mobile image
  const sunPos = { x: w * 0.16, y: h * 0.22 };
  const panelPos = { x: w * 0.3, y: h * 0.65 };
  const inverterPos = { x: w * 0.52, y: h * 0.5 };
  const batteryPos = { x: w * 0.78, y: h * 0.28 };
  const housePos = { x: w * 0.78, y: h * 0.7 };

  // ============ WIRING CONNECTIONS ============
  pCtx.lineWidth = 2.5;
  pCtx.lineCap = "round";
  pCtx.lineJoin = "round";

  // Photon path (Sun to Panel) - Yellow/Orange
  pCtx.strokeStyle = "#F59E0B";
  pCtx.setLineDash([]);
  pCtx.beginPath();
  pCtx.moveTo(sunPos.x + 22, sunPos.y + 18);
  pCtx.quadraticCurveTo(w * 0.22, h * 0.42, panelPos.x - 30, panelPos.y - 28);
  pCtx.stroke();

  // DC Wire (Panel to Inverter) - Red
  pCtx.strokeStyle = "#EF4444";
  pCtx.beginPath();
  pCtx.moveTo(panelPos.x + 35, panelPos.y - 28);
  pCtx.quadraticCurveTo(
    w * 0.4,
    h * 0.55,
    inverterPos.x - 32,
    inverterPos.y + 12,
  );
  pCtx.stroke();

  // Battery Wire (Inverter to Battery) - Green
  pCtx.strokeStyle = "#10B981";
  pCtx.beginPath();
  pCtx.moveTo(inverterPos.x + 35, inverterPos.y - 8);
  pCtx.quadraticCurveTo(w * 0.7, h * 0.32, batteryPos.x - 32, batteryPos.y);
  pCtx.stroke();

  // AC Wire (Inverter to House) - Cyan/Blue
  pCtx.strokeStyle = "#00E5FF";
  pCtx.beginPath();
  pCtx.moveTo(inverterPos.x + 35, inverterPos.y + 12);
  pCtx.quadraticCurveTo(w * 0.7, h * 0.62, housePos.x - 20, housePos.y - 32);
  pCtx.stroke();

  // ============ DYNAMIC ENERGY PARTICLES (Cleaner) ============

  // Photon particles (Sun to Panel) - only if sunny
  if (res.h > 2.0) {
    const rayCount = res.h >= 5.0 ? 6 : res.h >= 3.0 ? 4 : 2;
    for (let i = 0; i < rayCount; i++) {
      const offset = (p + i / rayCount) % 1.0;
      const t = offset;
      const ptX = sunPos.x + 22 + (panelPos.x - 30 - (sunPos.x + 22)) * t;
      const ptY = sunPos.y + 18 + (panelPos.y - 28 - (sunPos.y + 18)) * t;
      pCtx.fillStyle = `rgba(255, 158, 11, ${0.4 + 0.5 * Math.sin(offset * Math.PI)})`;
      pCtx.beginPath();
      pCtx.arc(ptX, ptY, 5, 0, Math.PI * 2);
      pCtx.fill();
    }
  }

  // DC Electrons (Panel to Inverter) - Red glow
  if (res.energiHarian > 2.0) {
    const dcCount = res.h >= 5.0 ? 4 : res.h >= 2.5 ? 2 : 1;
    const dcPoints = [
      { x: panelPos.x + 35, y: panelPos.y - 28 },
      { x: w * 0.4, y: h * 0.55 },
      { x: inverterPos.x - 32, y: inverterPos.y + 12 },
    ];
    for (let i = 0; i < dcCount; i++) {
      const offset = (p + i / dcCount) % 1.0;
      const coord = getPointOnSegments(dcPoints, offset);
      pCtx.fillStyle = "rgba(239, 68, 68, 0.5)";
      pCtx.beginPath();
      pCtx.arc(coord.x, coord.y, 5, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.fillStyle = "#EF4444";
      pCtx.beginPath();
      pCtx.arc(coord.x, coord.y, 3, 0, Math.PI * 2);
      pCtx.fill();
    }
  }

  // Battery charge indicator particles
  if (res.isCharging && res.energiHarian > 1.5) {
    const battColor = "#10B981";
    const battCount = res.h >= 4.0 ? 4 : 2;
    const batteryPoints = [
      { x: inverterPos.x + 35, y: inverterPos.y - 8 },
      { x: w * 0.7, y: h * 0.32 },
      { x: batteryPos.x - 32, y: batteryPos.y },
    ];
    for (let i = 0; i < battCount; i++) {
      const offset = (p + i / battCount) % 1.0;
      const coord = getPointOnSegments(batteryPoints, offset);
      pCtx.fillStyle = "rgba(16, 185, 129, 0.4)";
      pCtx.beginPath();
      pCtx.arc(coord.x, coord.y, 4, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.fillStyle = battColor;
      pCtx.beginPath();
      pCtx.arc(coord.x, coord.y, 2, 0, Math.PI * 2);
      pCtx.fill();
    }
  }

  // AC current (House load) - Cyan glow
  if (res.energiHarian > 1.0) {
    const acCount = res.h >= 4.0 ? 4 : res.h >= 2.0 ? 2 : 1;
    const acPoints = [
      { x: inverterPos.x + 35, y: inverterPos.y + 12 },
      { x: w * 0.7, y: h * 0.62 },
      { x: housePos.x - 20, y: housePos.y - 32 },
    ];
    for (let i = 0; i < acCount; i++) {
      const offset = (p + i / acCount) % 1.0;
      const coord = getPointOnSegments(acPoints, offset);
      pCtx.fillStyle = "rgba(0, 229, 255, 0.5)";
      pCtx.beginPath();
      pCtx.arc(coord.x, coord.y, 4, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.fillStyle = "#00E5FF";
      pCtx.beginPath();
      pCtx.arc(coord.x, coord.y, 2, 0, Math.PI * 2);
      pCtx.fill();
    }
  }

  // ============ COMPONENT DRAWINGS (Reference Image Style) ============

  // 1. SUN - Large with glow
  const sunGradient = pCtx.createRadialGradient(
    sunPos.x,
    sunPos.y,
    0,
    sunPos.x,
    sunPos.y,
    24,
  );
  sunGradient.addColorStop(0, "#FFD700");
  sunGradient.addColorStop(0.7, "#FFA500");
  sunGradient.addColorStop(1, "rgba(255, 165, 0, 0)");
  pCtx.fillStyle = sunGradient;
  pCtx.beginPath();
  pCtx.arc(sunPos.x, sunPos.y, 24, 0, Math.PI * 2);
  pCtx.fill();

  // Sun rays
  pCtx.strokeStyle = "#FFA500";
  pCtx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + p * Math.PI * 0.5;
    const x1 = sunPos.x + Math.cos(angle) * 28;
    const y1 = sunPos.y + Math.sin(angle) * 28;
    const x2 = sunPos.x + Math.cos(angle) * 36;
    const y2 = sunPos.y + Math.sin(angle) * 36;
    pCtx.beginPath();
    pCtx.moveTo(x1, y1);
    pCtx.lineTo(x2, y2);
    pCtx.stroke();
  }

  // Sun label
  pCtx.fillStyle = "#FFFFFF";
  pCtx.font = "bold 11px Arial";
  pCtx.textAlign = "center";
  pCtx.fillText("MATAHARI", sunPos.x, sunPos.y + 44);

  // 2. SOLAR PANEL
  pCtx.save();
  pCtx.translate(panelPos.x, panelPos.y);

  // Panel color based on temperature
  const panelColor = state.suhu > 40.0 ? "#7D3C3C" : "#1E3A8A";
  const panelBorder = state.suhu > 40.0 ? "#A85252" : "#3B82F6";

  pCtx.fillStyle = panelColor;
  pCtx.beginPath();
  pCtx.roundRect(-40, -26, 80, 52, 6);
  pCtx.fill();

  // Panel grid (3x2 cells)
  pCtx.strokeStyle = panelBorder;
  pCtx.lineWidth = 1;
  const cellW = 16;
  const cellH = 13;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const cx = -36 + col * cellW;
      const cy = -22 + row * cellH;
      pCtx.fillStyle =
        res.h > 3 ? "rgba(66, 133, 244, 0.3)" : "rgba(66, 133, 244, 0.1)";
      pCtx.beginPath();
      pCtx.rect(cx, cy, cellW - 2, cellH - 2);
      pCtx.fill();
      pCtx.beginPath();
      pCtx.rect(cx, cy, cellW - 2, cellH - 2);
      pCtx.stroke();
    }
  }

  pCtx.restore();

  // Panel label
  pCtx.fillStyle = "#FFFFFF";
  pCtx.font = "bold 11px Arial";
  pCtx.textAlign = "center";
  pCtx.fillText("PANEL SURYA", panelPos.x, panelPos.y + 40);
  pCtx.font = "9px Arial";
  pCtx.fillStyle = "#CBD5E1";
  pCtx.fillText(
    `${f1(state.luasArea)}m² @ ${f1(state.suhu)}°C`,
    panelPos.x,
    panelPos.y + 52,
  );

  // 3. INVERTER
  pCtx.fillStyle = "#2D3748";
  pCtx.beginPath();
  pCtx.roundRect(inverterPos.x - 30, inverterPos.y - 20, 60, 40, 5);
  pCtx.fill();

  // Inverter sinewave indicator
  pCtx.strokeStyle = "#00E5FF";
  pCtx.lineWidth = 1.5;
  pCtx.beginPath();
  for (let i = 0; i < 20; i++) {
    const x = inverterPos.x - 25 + (i / 19) * 50;
    const y =
      inverterPos.y + 3 * Math.sin((i / 19) * Math.PI * 2 + p * Math.PI * 2);
    if (i === 0) pCtx.moveTo(x, y);
    else pCtx.lineTo(x, y);
  }
  pCtx.stroke();

  // LED indicators
  for (let i = 0; i < 3; i++) {
    const ledX = inverterPos.x - 18 + i * 18;
    pCtx.fillStyle =
      i === 0
        ? "#10B981"
        : i === 1
          ? "#F59E0B"
          : res.energiHarian > 5
            ? "#3B82F6"
            : "#475569";
    pCtx.beginPath();
    pCtx.arc(ledX, inverterPos.y - 12, 2.5, 0, Math.PI * 2);
    pCtx.fill();
  }

  pCtx.fillStyle = "#FFFFFF";
  pCtx.font = "bold 10px Arial";
  pCtx.textAlign = "center";
  pCtx.fillText("INVERTER", inverterPos.x, inverterPos.y + 32);

  // 4. BATTERY
  pCtx.fillStyle = "#1E40AF";
  pCtx.beginPath();
  pCtx.roundRect(batteryPos.x - 28, batteryPos.y - 22, 56, 44, 5);
  pCtx.fill();

  // Battery terminals
  pCtx.fillStyle = "#FFD700";
  pCtx.beginPath();
  pCtx.rect(batteryPos.x - 22, batteryPos.y - 26, 8, 5);
  pCtx.fill();
  pCtx.fillStyle = "#000000";
  pCtx.beginPath();
  pCtx.rect(batteryPos.x + 14, batteryPos.y - 26, 8, 5);
  pCtx.fill();

  // Charge indicator bar
  const chargeLevel = Math.min(100, (res.energiHarian / 15) * 100);
  pCtx.fillStyle = "rgba(0, 0, 0, 0.3)";
  pCtx.beginPath();
  pCtx.roundRect(batteryPos.x - 24, batteryPos.y - 12, 48, 16, 2);
  pCtx.fill();

  const chargeColor =
    chargeLevel > 70 ? "#10B981" : chargeLevel > 40 ? "#F59E0B" : "#EF4444";
  pCtx.fillStyle = chargeColor;
  pCtx.beginPath();
  pCtx.roundRect(
    batteryPos.x - 24,
    batteryPos.y - 12,
    (48 * chargeLevel) / 100,
    16,
    2,
  );
  pCtx.fill();

  pCtx.fillStyle = "#FFFFFF";
  pCtx.font = "bold 10px Arial";
  pCtx.textAlign = "center";
  pCtx.fillText("BATERAI", batteryPos.x, batteryPos.y + 32);
  pCtx.font = "8px Arial";
  pCtx.fillStyle = chargeColor;
  pCtx.fillText(`${Math.round(chargeLevel)}%`, batteryPos.x, batteryPos.y + 6);

  // 5. HOUSE
  // Roof
  pCtx.fillStyle = "#DC2626";
  pCtx.beginPath();
  pCtx.moveTo(housePos.x - 30, housePos.y - 35);
  pCtx.lineTo(housePos.x, housePos.y - 55);
  pCtx.lineTo(housePos.x + 30, housePos.y - 35);
  pCtx.closePath();
  pCtx.fill();

  // Walls
  pCtx.fillStyle = "#F3F4F6";
  pCtx.beginPath();
  pCtx.roundRect(housePos.x - 30, housePos.y - 35, 60, 55, [0, 0, 3, 3]);
  pCtx.fill();

  // Door
  pCtx.fillStyle = "#8B4513";
  pCtx.beginPath();
  pCtx.roundRect(housePos.x - 8, housePos.y - 5, 16, 25, 2);
  pCtx.fill();

  // Door handle
  pCtx.fillStyle = "#FFD700";
  pCtx.beginPath();
  pCtx.arc(housePos.x + 6, housePos.y + 8, 1.5, 0, Math.PI * 2);
  pCtx.fill();

  // Windows (lights based on energy)
  const windowColor = res.energiHarian > 4 ? "#FDE047" : "#94A3B8";
  pCtx.fillStyle = windowColor;
  pCtx.beginPath();
  pCtx.roundRect(housePos.x - 24, housePos.y - 25, 10, 10, 2);
  pCtx.fill();

  pCtx.fillStyle = windowColor;
  pCtx.beginPath();
  pCtx.roundRect(housePos.x + 14, housePos.y - 25, 10, 10, 2);
  pCtx.fill();

  pCtx.fillStyle = "#FFFFFF";
  pCtx.font = "bold 10px Arial";
  pCtx.textAlign = "center";
  pCtx.fillText("RUMAH", housePos.x, housePos.y + 32);
}

// Inisialisasi Event Handlers Start
document.addEventListener("DOMContentLoaded", () => {
  resizeCanvas();
  syncUI();
  animationFrameTick();

  // Event Listener untuk Tombol 'Simpan & Lihat Laporan'
  document.getElementById("btn-save-report").addEventListener("click", () => {
    // Melakukan kalkulasi final dan menyimpannya di localStorage untuk dirender di file reports
    const finalResults = calculateSimulation();
    const exportData = {
      ...state,
      calculatedEnergiHarian: finalResults.energiHarian,
      calculatedPenghematan: finalResults.penghematanBulanan,
      calculatedReduksiCo2: finalResults.reduksiCo2Harian,
    };

    localStorage.setItem("plts_data", JSON.stringify(exportData));
    window.location.href = "reports/index.html";
  });
});

// --- ANIMASI KEDUA: EFEK FOTOVOLTAIK (P-N JUNCTION) ---
const pvCanvas = document.getElementById("pv-canvas");
const pvCtx = pvCanvas.getContext("2d");
let pvFrame = 0;

function resizePvCanvas() {
  const box = pvCanvas.parentElement;
  pvCanvas.width = box.clientWidth;
  pvCanvas.height = box.clientHeight;
}
window.addEventListener("resize", resizePvCanvas);

function animationPvFrameTick() {
  if (state.isRunning) {
    pvFrame++;
  }
  renderPhotovoltaicPhysics();
  requestAnimationFrame(animationPvFrameTick);
}

function renderPhotovoltaicPhysics() {
  const w = pvCanvas.width;
  const h = pvCanvas.height;
  pvCtx.clearRect(0, 0, w, h);

  const res = calculateSimulation();

  // Layout dimensions
  const cellWidth = w * 0.6;
  const cellHeight = 50;
  const cellX = w * 0.1;
  const nY = h * 0.25;
  const pY = nY + cellHeight;
  const depletionY = pY - 2;

  // ============ MAIN P-N JUNCTION VISUALIZATION ============

  // Title
  pvCtx.fillStyle = "#FFFFFF";
  pvCtx.font = "bold 14px Arial";
  pvCtx.textAlign = "left";
  pvCtx.fillText("Mekanisme Fotolistrik: P-N Junction", w * 0.1, h * 0.08);

  // ============ 1. N-TYPE LAYER (ATAS) ============
  const nGradient = pvCtx.createLinearGradient(
    cellX,
    nY,
    cellX,
    nY + cellHeight,
  );
  nGradient.addColorStop(0, "rgba(59, 130, 246, 0.25)");
  nGradient.addColorStop(1, "rgba(30, 58, 138, 0.4)");
  pvCtx.fillStyle = nGradient;
  pvCtx.beginPath();
  pvCtx.roundRect(cellX, nY, cellWidth, cellHeight, [6, 6, 0, 0]);
  pvCtx.fill();
  pvCtx.strokeStyle = "#3B82F6";
  pvCtx.lineWidth = 2;
  pvCtx.stroke();

  pvCtx.fillStyle = "#93C5FD";
  pvCtx.font = "bold 12px Arial";
  pvCtx.textAlign = "center";
  pvCtx.fillText("N-Type Semiconductor", cellX + cellWidth / 2, nY + 15);
  pvCtx.font = "10px Arial";
  pvCtx.fillStyle = "#60A5FA";
  pvCtx.fillText("Excess Electrons (e⁻)", cellX + cellWidth / 2, nY + 32);

  // Draw electron symbols in N-Type
  for (let i = 0; i < 5; i++) {
    const ex = cellX + 30 + (i * (cellWidth - 60)) / 4;
    const ey = nY + 20;
    pvCtx.fillStyle = "#2563EB";
    pvCtx.beginPath();
    pvCtx.arc(ex, ey, 3.5, 0, Math.PI * 2);
    pvCtx.fill();
    pvCtx.fillStyle = "#93C5FD";
    pvCtx.font = "9px Arial";
    pvCtx.textAlign = "center";
    pvCtx.fillText("e⁻", ex, ey + 10);
  }

  // ============ 2. DEPLETION REGION (JUNCTION) ============
  const depletionHeight = 6;
  const depletionGradient = pvCtx.createLinearGradient(
    cellX,
    depletionY - depletionHeight / 2,
    cellX,
    depletionY + depletionHeight / 2,
  );
  depletionGradient.addColorStop(0, "rgba(255, 255, 255, 0.5)");
  depletionGradient.addColorStop(0.5, "rgba(147, 197, 253, 0.3)");
  depletionGradient.addColorStop(1, "rgba(248, 113, 113, 0.3)");

  pvCtx.fillStyle = depletionGradient;
  pvCtx.fillRect(
    cellX,
    depletionY - depletionHeight / 2,
    cellWidth,
    depletionHeight,
  );

  // Electric field indicator in depletion region
  pvCtx.strokeStyle = "rgba(249, 115, 22, 0.6)";
  pvCtx.lineWidth = 1;
  pvCtx.setLineDash([4, 4]);
  pvCtx.beginPath();
  pvCtx.moveTo(cellX + 20, depletionY - 12);
  pvCtx.lineTo(cellX + cellWidth - 20, depletionY - 12);
  pvCtx.stroke();
  pvCtx.setLineDash([]);

  pvCtx.fillStyle = "#FB923C";
  pvCtx.font = "10px Arial";
  pvCtx.textAlign = "center";

  // ============ 3. P-TYPE LAYER (BAWAH) ============
  const pGradient = pvCtx.createLinearGradient(
    cellX,
    pY,
    cellX,
    pY + cellHeight,
  );
  pGradient.addColorStop(0, "rgba(248, 113, 113, 0.25)");
  pGradient.addColorStop(1, "rgba(153, 27, 27, 0.4)");
  pvCtx.fillStyle = pGradient;
  pvCtx.beginPath();
  pvCtx.roundRect(cellX, pY, cellWidth, cellHeight, [0, 0, 6, 6]);
  pvCtx.fill();
  pvCtx.strokeStyle = "#EF4444";
  pvCtx.lineWidth = 2;
  pvCtx.stroke();

  pvCtx.fillStyle = "#FCA5A5";
  pvCtx.font = "bold 12px Arial";
  pvCtx.textAlign = "center";
  pvCtx.fillText("P-Type Semiconductor", cellX + cellWidth / 2, pY + 15);
  pvCtx.font = "10px Arial";
  pvCtx.fillStyle = "#F87171";
  pvCtx.fillText("Excess Holes (h⁺)", cellX + cellWidth / 2, pY + 32);

  // Draw hole symbols in P-Type
  for (let i = 0; i < 5; i++) {
    const hx = cellX + 30 + (i * (cellWidth - 60)) / 4;
    const hy = pY + 20;
    pvCtx.fillStyle = "#DC2626";
    pvCtx.beginPath();
    pvCtx.arc(hx, hy, 3.5, 0, Math.PI * 2);
    pvCtx.fill();
    pvCtx.fillStyle = "#FCA5A5";
    pvCtx.font = "9px Arial";
    pvCtx.textAlign = "center";
    pvCtx.fillText("h⁺", hx, hy + 10);
  }

  // ============ 4. EXTERNAL CIRCUIT & LOAD ============
  const wireX = cellX + cellWidth + 30;
  const wireTopY = nY + cellHeight / 2;
  const wireBottomY = pY + cellHeight / 2;
  const loadX = w * 0.88;

  // Top wire (from N to load)
  pvCtx.strokeStyle = "#EF4444";
  pvCtx.lineWidth = 3;
  pvCtx.setLineDash([]);
  pvCtx.beginPath();
  pvCtx.moveTo(cellX + cellWidth, wireTopY);
  pvCtx.lineTo(wireX - 10, wireTopY);
  pvCtx.lineTo(wireX + 10, wireTopY);
  pvCtx.lineTo(loadX - 15, wireTopY);
  pvCtx.stroke();

  // Bottom wire (from P to load)
  pvCtx.strokeStyle = "#3B82F6";
  pvCtx.beginPath();
  pvCtx.moveTo(cellX + cellWidth, wireBottomY);
  pvCtx.lineTo(wireX - 10, wireBottomY);
  pvCtx.lineTo(wireX + 10, wireBottomY);
  pvCtx.lineTo(loadX - 15, wireBottomY);
  pvCtx.stroke();

  // Wire labels
  pvCtx.fillStyle = "#EF4444";
  pvCtx.font = "bold 10px Arial";
  pvCtx.textAlign = "center";
  pvCtx.fillText("(-) Elektron", wireX, wireTopY - 8);

  pvCtx.fillStyle = "#3B82F6";
  pvCtx.fillText("(+) Lubang", wireX, wireBottomY + 14);

  // ============ 5. PHOTON ANIMATION ============
  if (res.h > 0.5) {
    // Incoming photons from top
    for (let i = 0; i < 3; i++) {
      const photonY = ((pvFrame + i * 10) % 80) - 30;
      const photonX = cellX + 50 + (i * (cellWidth - 100)) / 2;

      if (photonY < nY + cellHeight) {
        // Photon before hitting junction
        pvCtx.fillStyle = "rgba(255, 193, 7, 0.8)";
        pvCtx.beginPath();
        pvCtx.arc(photonX, photonY, 5, 0, Math.PI * 2);
        pvCtx.fill();
        pvCtx.fillStyle = "#FFD700";
        pvCtx.beginPath();
        pvCtx.arc(photonX, photonY, 2.5, 0, Math.PI * 2);
        pvCtx.fill();

        // Photon trajectory
        pvCtx.strokeStyle = "rgba(255, 193, 7, 0.4)";
        pvCtx.lineWidth = 1;
        pvCtx.setLineDash([2, 2]);
        pvCtx.beginPath();
        pvCtx.moveTo(photonX, photonY - 20);
        pvCtx.lineTo(photonX, photonY + 20);
        pvCtx.stroke();
      }
    }
  }

  // ============ 6. ELECTRON-HOLE PAIR GENERATION ============
  // Show excited carriers ONLY when photon intensity is sufficient
  // Number and intensity of carriers correlates with irradiation
  if (res.h > 1.5) {
    const pairCount = res.h >= 5.0 ? 4 : res.h >= 3.0 ? 2 : 1;
    const pairAlpha = (res.h / 8.0).toFixed(2); // Alpha increases with irradiation

    for (let i = 0; i < pairCount; i++) {
      const phase = ((pvFrame + i * 15) % 60) / 60;
      const eX = cellX + cellWidth / 3 + (i % 2) * (cellWidth / 3);
      const eY = depletionY + Math.sin(phase * Math.PI * 2) * 15;

      // Separated electron (moves toward N)
      const electronGlow = pvCtx.createRadialGradient(
        eX - 40,
        eY,
        2,
        eX - 40,
        eY,
        12,
      );
      electronGlow.addColorStop(0, `rgba(59, 130, 246, ${0.8 * pairAlpha})`);
      electronGlow.addColorStop(1, "rgba(59, 130, 246, 0)");
      pvCtx.fillStyle = electronGlow;
      pvCtx.beginPath();
      pvCtx.arc(eX - 40, eY, 12, 0, Math.PI * 2);
      pvCtx.fill();

      pvCtx.fillStyle = `rgba(37, 99, 235, ${pairAlpha})`;
      pvCtx.beginPath();
      pvCtx.arc(eX - 40, eY, 4, 0, Math.PI * 2);
      pvCtx.fill();

      // Separated hole (moves toward P)
      const holeGlow = pvCtx.createRadialGradient(
        eX + 40,
        eY,
        2,
        eX + 40,
        eY,
        12,
      );
      holeGlow.addColorStop(0, `rgba(248, 113, 113, ${0.8 * pairAlpha})`);
      holeGlow.addColorStop(1, "rgba(248, 113, 113, 0)");
      pvCtx.fillStyle = holeGlow;
      pvCtx.beginPath();
      pvCtx.arc(eX + 40, eY, 12, 0, Math.PI * 2);
      pvCtx.fill();

      pvCtx.fillStyle = `rgba(220, 38, 38, ${pairAlpha})`;
      pvCtx.beginPath();
      pvCtx.arc(eX + 40, eY, 4, 0, Math.PI * 2);
      pvCtx.fill();
    }
  }

  // ============ 7. CURRENT FLOW ANIMATION ============
  // Electrons flowing through top wire - ONLY if photons are hitting junction
  // Electron count and speed should correlate with irradiation level
  if (res.h > 1.0) {
    const electronCountInWire = res.h >= 5.0 ? 4 : res.h >= 2.5 ? 2 : 1;
    const flowSpeed = res.h * 0.08; // Speed increases with irradiation

    for (let i = 0; i < electronCountInWire; i++) {
      const progress = ((pvFrame * flowSpeed + i * 20) % 60) / 60;
      const ex = cellX + cellWidth + (loadX - cellX - cellWidth) * progress;
      const ey = wireTopY;

      pvCtx.fillStyle = "rgba(59, 130, 246, 0.9)";
      pvCtx.beginPath();
      pvCtx.arc(ex, ey, 4, 0, Math.PI * 2);
      pvCtx.fill();
      pvCtx.fillStyle = "rgba(59, 130, 246, 0.3)";
      pvCtx.beginPath();
      pvCtx.arc(ex, ey, 9, 0, Math.PI * 2);
      pvCtx.fill();
    }
  }

  // ============ 8. LOAD BULB (IMPROVED) ============
  const bulbY = (wireTopY + wireBottomY) / 2;

  // Bulb glow (brightness depends on energy)
  const bulbGradient = pvCtx.createRadialGradient(
    loadX,
    bulbY,
    3,
    loadX,
    bulbY,
    22,
  );

  let bulbBrightness = 0;
  let bulbIntensityText = "Mati";
  if (res.energiHarian > 15.0 && state.suhu < 45) {
    bulbGradient.addColorStop(0, "rgba(253, 224, 71, 0.9)");
    bulbGradient.addColorStop(1, "rgba(253, 224, 71, 0)");
    bulbBrightness = 1.0;
    bulbIntensityText = "Sangat Terang";
  } else if (res.energiHarian > 8.0) {
    bulbGradient.addColorStop(0, "rgba(245, 158, 11, 0.7)");
    bulbGradient.addColorStop(1, "rgba(245, 158, 11, 0)");
    bulbBrightness = 0.6;
    bulbIntensityText = "Terang";
  } else if (res.energiHarian > 4.0) {
    bulbGradient.addColorStop(0, "rgba(245, 158, 11, 0.4)");
    bulbGradient.addColorStop(1, "rgba(245, 158, 11, 0)");
    bulbBrightness = 0.3;
    bulbIntensityText = "Redup";
  } else {
    bulbGradient.addColorStop(0, "rgba(107, 114, 128, 0.2)");
    bulbGradient.addColorStop(1, "rgba(107, 114, 128, 0)");
    bulbBrightness = 0;
    bulbIntensityText = "Mati";
  }

  pvCtx.fillStyle = bulbGradient;
  pvCtx.beginPath();
  pvCtx.arc(loadX, bulbY, 22, 0, Math.PI * 2);
  pvCtx.fill();

  // Bulb body
  const bulbColor =
    bulbBrightness > 0.5
      ? "#FDE047"
      : bulbBrightness > 0
        ? "#FDE047"
        : "#64748B";
  pvCtx.fillStyle = bulbColor;
  pvCtx.beginPath();
  pvCtx.arc(loadX, bulbY - 3, 8, 0, Math.PI * 2);
  pvCtx.fill();

  // Bulb base
  pvCtx.fillStyle = "#475569";
  pvCtx.beginPath();
  pvCtx.roundRect(loadX - 6, bulbY + 5, 12, 8, 1);
  pvCtx.fill();

  // Bulb label
  pvCtx.fillStyle = "#FFFFFF";
  pvCtx.font = "bold 11px Arial";
  pvCtx.textAlign = "center";
  pvCtx.fillText("BEBAN", loadX, bulbY + 28);

  // Status below bulb
  pvCtx.font = "10px Arial";
  pvCtx.fillStyle =
    bulbBrightness > 0.5
      ? "#FDE047"
      : bulbBrightness > 0
        ? "#F59E0B"
        : "#94A3B8";
  pvCtx.fillText(bulbIntensityText, loadX, bulbY + 42);

  // ============ 9. BOTTOM INFO PANEL ============
  pvCtx.fillStyle = "rgba(15, 23, 42, 0.8)";
  pvCtx.fillRect(0, h * 0.85, w, h * 0.15);

  pvCtx.fillStyle = "#E2E8F0";
  pvCtx.font = "11px Arial";
  pvCtx.textAlign = "left";
  pvCtx.fillText(`Iradiasi: ${f1(res.h)} kWh/m²`, w * 0.05, h * 0.92);
  pvCtx.fillText(
    `Efisiensi: ${f1(res.efisiensiAkhir * 100)}%`,
    w * 0.05,
    h * 0.99,
  );
  pvCtx.fillText(
    `Energi Harian: ${f2(res.energiHarian)} kWh`,
    w * 0.35,
    h * 0.92,
  );
  pvCtx.fillText(
    `Status: ${res.isCharging ? "Mengisi ⚡" : "Pasokan"}`,
    w * 0.65,
    h * 0.92,
  );
}

// Tambahkan trigger inisialisasinya di dalam event listener DOMContentLoaded yang sudah ada
document.addEventListener("DOMContentLoaded", () => {
  // ... kode inisialisasi awalmu yang sudah ada ...

  resizePvCanvas();
  animationPvFrameTick();
});
