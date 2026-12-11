import { createHybridSatelliteLayer, renderClueCanvas } from './tiles.js';
import { SATELLITE_WONDERS, wgs84ToGcj02 } from './wonders.js';
import {
  haversineKm,
  computeBearing,
  bearingToLabel,
  classifyThermal,
  formatDistance,
  encodeChallenge,
  decodeChallengeInput,
} from './codec.js';

const MAX_PINS = 6;
const MAX_FOG = 2;
const STORAGE_SOLVED_KEY = 'whs_solved_wonders_v1';

const INSPIRATION_SPOTS = [
  { name: '山西平遥古城龟城肌理', ...wgs84ToGcj02(37.2016, 112.1765), zoom: 15 },
  { name: '广东肇庆八卦村黎槎古村', ...wgs84ToGcj02(23.0218, 112.5673), zoom: 17 },
  { name: '上海滴水湖正圆人工湖', ...wgs84ToGcj02(30.8975, 121.9355), zoom: 14 },
  { name: '西班牙巴塞罗那扩展区八角街块', lat: 41.3948, lng: 2.1665, zoom: 16 },
  { name: '法国巴黎凯旋门十二放射大道', lat: 48.8738, lng: 2.2950, zoom: 16 },
  { name: '沙特瓦迪达瓦西尔沙漠圆形农场', lat: 20.3245, lng: 44.8432, zoom: 13 },
  { name: '意大利维苏威火山巨型火山口', lat: 40.8213, lng: 14.4260, zoom: 15 },
  { name: '澳大利亚乌鲁鲁巨型红色独石', lat: -25.3444, lng: 131.0369, zoom: 14 },
  { name: '墨西哥瓜纳华托圆形农田', lat: 20.4150, lng: -101.1480, zoom: 14 },
  { name: '马尔代夫环礁珊瑚泻湖链', lat: 4.2105, lng: 73.5410, zoom: 14 },
];

function normalizeLng(lng) {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

function formatLatLng(lat, lng, zoom) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns} ${Math.abs(lng).toFixed(2)}°${ew} · Z${zoom}`;
}

function triggerHaptic(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported devices
  }
}

function loadSolvedSet() {
  try {
    const raw = localStorage.getItem(STORAGE_SOLVED_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveSolvedSet(set) {
  try {
    localStorage.setItem(STORAGE_SOLVED_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore private mode storage restriction
  }
}

async function copyTextSafe(text) {
  if (window.AndroidBridge && typeof window.AndroidBridge.copyText === 'function') {
    try {
      if (window.AndroidBridge.copyText(String(text))) return true;
    } catch {
      // Continue to web clipboard fallback
    }
  }
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

// Application State
const state = {
  mode: 'seek', // 'seek' | 'hide'
  wonderIndex: 0,
  currentTarget: null,
  activeAltitudeIdx: 0,
  unlockedAltitudeIdx: 0,
  pins: [],
  fogLeft: MAX_FOG,
  roundOver: false,
  roundWon: false,
  solvedSet: loadSolvedSet(),
  inspirationIdx: 0,
  draftHide: {
    lat: 35.0,
    lng: 105.0,
    clueZoom: 16,
    captureKm: 25,
    rotateDeg: 0,
    monochrome: false,
  },
};

// DOM References
const el = {
  shell: document.getElementById('app-shell'),
  tabSeek: document.getElementById('tab-seek'),
  tabHide: document.getElementById('tab-hide'),
  tabCode: document.getElementById('tab-code'),
  btnOpenHelp: document.getElementById('btn-open-help'),

  reconScope: document.getElementById('recon-scope'),
  scopeToggleArea: document.getElementById('scope-toggle-area'),
  clueCanvas: document.getElementById('clue-canvas'),
  scopeLoading: document.getElementById('scope-loading'),
  scopeZoomPill: document.getElementById('scope-zoom-pill'),
  scopeHintText: document.getElementById('scope-hint-text'),
  scopeCamoTags: document.getElementById('scope-camo-tags'),
  scopeTapCue: document.getElementById('scope-tap-cue'),
  altDots: document.getElementById('alt-dots'),
  altBtns: [
    document.getElementById('alt-btn-0'),
    document.getElementById('alt-btn-1'),
    document.getElementById('alt-btn-2'),
  ],

  radarPulseRing: document.getElementById('radar-pulse-ring'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnResetGlobe: document.getElementById('btn-reset-globe'),
  toast: document.getElementById('status-toast'),

  btnOpenWonders: document.getElementById('btn-open-wonders'),
  currentStageLabel: document.getElementById('current-stage-label'),
  ammoPips: document.getElementById('ammo-pips'),
  coordReadout: document.getElementById('coord-readout'),
  deltaBadge: document.getElementById('delta-badge'),

  seekDeckBody: document.getElementById('seek-deck-body'),
  hideDeckBody: document.getElementById('hide-deck-body'),
  pingStrip: document.getElementById('ping-strip'),
  sliceBar: document.getElementById('slice-bar'),
  btnSliceNS: document.getElementById('btn-slice-ns'),
  btnSliceEW: document.getElementById('btn-slice-ew'),
  btnFogSkill: document.getElementById('btn-fog-skill'),
  fogBtnText: document.getElementById('fog-btn-text'),
  btnDropPin: document.getElementById('btn-drop-pin'),
  pinBtnText: document.getElementById('pin-btn-text'),

  btnRandomSpot: document.getElementById('btn-random-spot'),
  btnLockHide: document.getElementById('btn-lock-hide'),

  sheetHideSetup: document.getElementById('sheet-hide-setup'),
  terrainWarning: document.getElementById('terrain-warning'),
  hidePreviewCanvas: document.getElementById('hide-preview-canvas'),
  hidePreviewCoord: document.getElementById('hide-preview-coord'),
  inputHideHint: document.getElementById('input-hide-hint'),
  hintCharCounter: document.getElementById('hint-char-counter'),
  inputHideAuthor: document.getElementById('input-hide-author'),
  radiusGroup: document.getElementById('radius-group'),
  toggleRotate: document.getElementById('toggle-rotate'),
  rotateLabel: document.getElementById('rotate-label'),
  toggleMono: document.getElementById('toggle-mono'),
  monoLabel: document.getElementById('mono-label'),
  btnPassPlay: document.getElementById('btn-pass-play'),
  btnCopyChallenge: document.getElementById('btn-copy-challenge'),
  shareResultBox: document.getElementById('share-result-box'),
  shareCodePreview: document.getElementById('share-code-preview'),

  sheetCodeEntry: document.getElementById('sheet-code-entry'),
  inputPasteCode: document.getElementById('input-paste-code'),
  btnStartCodeHunt: document.getElementById('btn-start-code-hunt'),

  sheetWonders: document.getElementById('sheet-wonders'),
  wondersProgressText: document.getElementById('wonders-progress-text'),
  wondersProgressFill: document.getElementById('wonders-progress-fill'),
  wondersGrid: document.getElementById('wonders-grid'),

  sheetResult: document.getElementById('sheet-result'),
  resultTitle: document.getElementById('result-sheet-title'),
  resultEmblem: document.getElementById('result-emblem'),
  resultDistance: document.getElementById('result-distance'),
  resultSteps: document.getElementById('result-steps'),
  resultTrail: document.getElementById('result-trail'),
  resultStory: document.getElementById('result-story'),
  btnNextRound: document.getElementById('btn-next-round'),
  btnCopyScore: document.getElementById('btn-copy-score'),
  btnGoHideCounter: document.getElementById('btn-go-hide-counter'),

  sheetHelp: document.getElementById('sheet-help'),
};

const ALL_SHEET_IDS = [
  'sheet-hide-setup',
  'sheet-code-entry',
  'sheet-wonders',
  'sheet-result',
  'sheet-help',
];

// Initialize Leaflet Map
const L = window.L;
const map = L.map('map', {
  zoomControl: false,
  attributionControl: false,
  center: [25, 35],
  zoom: 3,
  minZoom: 2,
  maxZoom: 18,
  worldCopyJump: true,
  maxBounds: [
    [-85, -540],
    [85, 540],
  ],
  maxBoundsViscosity: 0.85,
});

createHybridSatelliteLayer(L).addTo(map);

const fogLayerGroup = L.layerGroup().addTo(map);
const pingLayerGroup = L.layerGroup().addTo(map);
const pathPolyline = L.polyline([], {
  color: '#f59e0b',
  weight: 2,
  opacity: 0.72,
  dashArray: '6 6',
}).addTo(map);

let toastTimer = null;
function showToast(msg, durationMs = 3000) {
  el.toast.textContent = msg;
  el.toast.classList.remove('is-hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add('is-hidden');
  }, durationMs);
}

function fireRadarShockwave(colorHex) {
  const ring = el.radarPulseRing;
  ring.style.borderColor = colorHex;
  ring.classList.remove('is-firing');
  void ring.offsetWidth; // Force reflow for repeatable pulse
  ring.classList.add('is-firing');
}

function openSheet(id) {
  document.getElementById(id)?.classList.remove('is-hidden');
}

function closeSheet(id) {
  document.getElementById(id)?.classList.add('is-hidden');
}

function closeAllSheets() {
  ALL_SHEET_IDS.forEach(closeSheet);
}

// Coordinate Readout & Smooth Tap-to-Center
function syncCenterReadout() {
  const c = map.getCenter();
  const lng = normalizeLng(c.lng);
  el.coordReadout.textContent = formatLatLng(c.lat, lng, Math.round(map.getZoom()));
}

map.on('movestart', () => {
  el.shell.classList.add('is-panning');
});

map.on('move', syncCenterReadout);

map.on('moveend', () => {
  el.shell.classList.remove('is-panning');
  syncCenterReadout();
});

map.on('click', (e) => {
  if (el.reconScope.classList.contains('is-expanded')) {
    el.reconScope.classList.remove('is-expanded');
    el.scopeTapCue.textContent = '点图放大';
    return;
  }
  map.panTo(e.latlng, { animate: true, duration: 0.25 });
});

function getTargetZoomForAltitude(target, altIdx) {
  const base = target.clueZoom || 16;
  if (altIdx === 1) return Math.max(8, base - 3);
  if (altIdx === 2) return Math.max(6, base - 6);
  return base;
}

let clueRenderSeq = 0;
async function refreshClueScope() {
  const target = state.currentTarget;
  if (!target || state.mode !== 'seek') return;

  const seq = ++clueRenderSeq;
  const z = getTargetZoomForAltitude(target, state.activeAltitudeIdx);
  const altNames = ['近景', '街区', '地貌'];
  el.scopeZoomPill.textContent = `${altNames[state.activeAltitudeIdx]} Z${z}`;
  el.scopeHintText.textContent = target.hint || '观察地表肌理与河道走势锁定位点';

  // Altitude dots indicator
  const dots = el.altDots.querySelectorAll('.alt-dot');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-unlocked', idx <= state.unlockedAltitudeIdx);
    dot.classList.toggle('is-active', idx === state.activeAltitudeIdx);
  });

  // Camouflage badges
  el.scopeCamoTags.innerHTML = '';
  if (target.rotateDeg) {
    const tag = document.createElement('span');
    tag.className = 'camo-tag';
    tag.textContent = '方向已打乱';
    el.scopeCamoTags.appendChild(tag);
  }
  if (target.monochrome) {
    const tag = document.createElement('span');
    tag.className = 'camo-tag';
    tag.textContent = '黑白侦察照';
    el.scopeCamoTags.appendChild(tag);
  }

  // Altitude button states
  el.altBtns.forEach((btn, idx) => {
    const unlocked = idx <= state.unlockedAltitudeIdx;
    btn.disabled = !unlocked;
    btn.classList.toggle('is-active', idx === state.activeAltitudeIdx);
    const zLevel = getTargetZoomForAltitude(target, idx);
    if (idx === 0) btn.textContent = `近景 Z${zLevel}`;
    if (idx === 1) btn.textContent = unlocked ? `街区 Z${zLevel}` : '街区 (1针)';
    if (idx === 2) btn.textContent = unlocked ? `地貌 Z${zLevel}` : '地貌 (3针)';
  });

  el.scopeLoading.classList.remove('is-hidden');
  try {
    await renderClueCanvas(el.clueCanvas, {
      lat: target.lat,
      lng: target.lng,
      zoom: z,
      rotateDeg: target.rotateDeg || 0,
      monochrome: Boolean(target.monochrome),
      size: 384,
    });
  } finally {
    if (seq === clueRenderSeq) {
      el.scopeLoading.classList.add('is-hidden');
    }
  }
}

function renderAmmoPips() {
  el.ammoPips.classList.toggle('is-hidden', state.mode !== 'seek');
  el.ammoPips.innerHTML = '';
  for (let i = 0; i < MAX_PINS; i++) {
    const pip = document.createElement('span');
    const pin = state.pins[i];
    if (pin) {
      pip.className = 'ammo-pip is-spent';
      pip.style.background = pin.thermal.color;
    } else {
      pip.className = 'ammo-pip is-ready';
    }
    el.ammoPips.appendChild(pip);
  }
}

function renderDeltaBadge() {
  if (state.mode !== 'seek' || state.pins.length === 0) {
    el.deltaBadge.classList.add('is-hidden');
    return;
  }
  const latest = state.pins[state.pins.length - 1];
  el.deltaBadge.classList.remove('is-hidden', 'is-warmer', 'is-colder', 'is-hit');

  if (latest.thermal.key === 'hit') {
    el.deltaBadge.classList.add('is-hit');
    el.deltaBadge.textContent = `${latest.thermal.label} · ${formatDistance(latest.distKm)}`;
    return;
  }

  if (state.pins.length === 1) {
    el.deltaBadge.classList.add(latest.distKm <= 950 ? 'is-warmer' : 'is-colder');
    el.deltaBadge.textContent = `首针 ${formatDistance(latest.distKm)} · ${latest.thermal.label}`;
    return;
  }

  const prev = state.pins[state.pins.length - 2];
  const diff = prev.distKm - latest.distKm;
  if (diff >= 0) {
    el.deltaBadge.classList.add('is-warmer');
    el.deltaBadge.textContent = `升温 · 拉近 ${formatDistance(diff)}`;
  } else {
    el.deltaBadge.classList.add('is-colder');
    el.deltaBadge.textContent = `降温 · 偏远 ${formatDistance(Math.abs(diff))}`;
  }
}

function updateSeekControlsUI() {
  const pinsLeft = Math.max(0, MAX_PINS - state.pins.length);
  el.fogBtnText.textContent = `迷雾切割 (${state.fogLeft})`;
  el.btnFogSkill.disabled = state.roundOver || state.fogLeft <= 0;

  if (state.roundOver) {
    el.pinBtnText.textContent = '查看本局揭秘';
    el.btnDropPin.disabled = false;
  } else {
    el.pinBtnText.textContent = `发射雷达针 (${pinsLeft})`;
    el.btnDropPin.disabled = pinsLeft <= 0;
  }

  renderAmmoPips();
  renderDeltaBadge();

  el.pingStrip.innerHTML = '';
  if (state.pins.length === 0) {
    el.pingStrip.classList.add('is-empty');
  } else {
    el.pingStrip.classList.remove('is-empty');
    state.pins.forEach((p, i) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'ping-chip tabular';
      chip.innerHTML = `<span class="ping-dot" style="background:${p.thermal.color}"></span><span>#${i + 1} ${formatDistance(p.distKm)} · ${p.thermal.label}</span>`;
      chip.addEventListener('click', () => {
        map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 7), { duration: 0.6 });
      });
      el.pingStrip.appendChild(chip);
    });
    el.pingStrip.scrollLeft = el.pingStrip.scrollWidth;
  }
}

function startSeekRound(target, wonderIdx = null) {
  closeAllSheets();
  state.mode = 'seek';
  if (typeof wonderIdx === 'number') {
    state.wonderIndex = wonderIdx;
  }
  state.currentTarget = target;
  state.activeAltitudeIdx = 0;
  state.unlockedAltitudeIdx = 0;
  state.pins = [];
  state.fogLeft = MAX_FOG;
  state.roundOver = false;
  state.roundWon = false;

  fogLayerGroup.clearLayers();
  pingLayerGroup.clearLayers();
  pathPolyline.setLatLngs([]);
  el.sliceBar.classList.add('is-hidden');
  el.reconScope.classList.remove('is-hidden', 'is-expanded', 'has-new-unlock');
  el.scopeTapCue.textContent = '点图放大';

  el.tabSeek.setAttribute('aria-selected', target.isCustom ? 'false' : 'true');
  el.tabHide.setAttribute('aria-selected', 'false');
  el.tabCode.setAttribute('aria-selected', target.isCustom ? 'true' : 'false');

  el.seekDeckBody.style.display = 'block';
  el.hideDeckBody.style.display = 'none';

  if (target.isCustom) {
    el.currentStageLabel.textContent = `${target.title} (±${target.captureKm}km)`;
  } else {
    const shortName = target.title.split('·').pop().trim();
    el.currentStageLabel.textContent = `关卡 ${state.wonderIndex + 1}/${SATELLITE_WONDERS.length} · ${shortName}`;
  }

  map.setView([24, 28], 3, { animate: true });
  syncCenterReadout();
  updateSeekControlsUI();
  refreshClueScope();
}

function switchToHideMode() {
  closeAllSheets();
  state.mode = 'hide';
  el.tabSeek.setAttribute('aria-selected', 'false');
  el.tabHide.setAttribute('aria-selected', 'true');
  el.tabCode.setAttribute('aria-selected', 'false');

  el.reconScope.classList.add('is-hidden');
  el.seekDeckBody.style.display = 'none';
  el.hideDeckBody.style.display = 'block';
  el.currentStageLabel.textContent = '自由潜伏选点模式';

  fogLayerGroup.clearLayers();
  pingLayerGroup.clearLayers();
  pathPolyline.setLatLngs([]);
  renderAmmoPips();
  renderDeltaBadge();
  showToast('滑动缩放地球，把准星对准你想藏身的地方');
}

function handleDropPin() {
  if (state.roundOver) {
    openSheet('sheet-result');
    return;
  }
  const target = state.currentTarget;
  if (!target || state.pins.length >= MAX_PINS) return;

  const center = map.getCenter();
  const lat = +center.lat.toFixed(5);
  const lng = +normalizeLng(center.lng).toFixed(5);

  const distKm = haversineKm(lat, lng, target.lat, target.lng);
  const bearing = computeBearing(lat, lng, target.lat, target.lng);
  const dirLabel = bearingToLabel(bearing);
  const thermal = classifyThermal(distKm, target.captureKm, target.bullseyeKm);

  const pinNum = state.pins.length + 1;
  const record = { num: pinNum, lat, lng, distKm, dirLabel, thermal };
  state.pins.push(record);

  fireRadarShockwave(thermal.color);

  const icon = L.divIcon({
    className: '',
    html: `<div class="radar-marker tabular" style="background:${thermal.color}">${pinNum}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
  L.marker([lat, lng], { icon }).addTo(pingLayerGroup);
  pathPolyline.addLatLng([lat, lng]);

  const isHit = distKm <= target.captureKm;

  if (!isHit && distKm <= 160) {
    triggerHaptic([20, 55, 32]);
    L.circle([lat, lng], {
      radius: distKm * 1000,
      color: thermal.color,
      weight: 1.8,
      dashArray: '5 5',
      fillColor: thermal.color,
      fillOpacity: 0.07,
      interactive: false,
    }).addTo(pingLayerGroup);
  } else if (!isHit) {
    triggerHaptic(18);
  }

  let unlockedNotice = '';
  if (!isHit && state.pins.length === 1 && state.unlockedAltitudeIdx < 1) {
    state.unlockedAltitudeIdx = 1;
    el.reconScope.classList.add('has-new-unlock');
    el.scopeTapCue.textContent = '新视野解锁';
    unlockedNotice = ' · 已解锁街区视野';
    refreshClueScope();
  } else if (!isHit && state.pins.length === 3 && state.unlockedAltitudeIdx < 2) {
    state.unlockedAltitudeIdx = 2;
    el.reconScope.classList.add('has-new-unlock');
    el.scopeTapCue.textContent = '地貌已解锁';
    unlockedNotice = ' · 已解锁高空地貌视野';
    refreshClueScope();
  }

  if (isHit) {
    triggerHaptic([24, 45, 24, 45, 65]);
    finishRound(true, record);
    return;
  }

  if (state.pins.length >= MAX_PINS) {
    triggerHaptic([45, 50, 45]);
    finishRound(false, record);
    return;
  }

  updateSeekControlsUI();
  if (distKm <= 160) {
    showToast(`#${pinNum} 距离 ${formatDistance(distKm)} (${thermal.label}) · 已绘出测距环！`, 3600);
  } else {
    showToast(`#${pinNum} 距离 ${formatDistance(distKm)} · ${thermal.label}${unlockedNotice}`, 3200);
  }
}

function applyFogSlice(axis) {
  if (state.roundOver || state.fogLeft <= 0 || !state.currentTarget) return;
  const center = map.getCenter();
  const aimLat = center.lat;
  const aimLng = normalizeLng(center.lng);
  const target = state.currentTarget;

  state.fogLeft -= 1;
  el.sliceBar.classList.add('is-hidden');
  triggerHaptic(22);

  const fogStyle = {
    color: '#38bdf8',
    weight: 1.5,
    dashArray: '6 5',
    fillColor: '#040910',
    fillOpacity: 0.72,
    interactive: false,
  };

  if (axis === 'ns') {
    const targetIsNorth = target.lat >= aimLat;
    const bounds = targetIsNorth
      ? [
          [-89, -540],
          [aimLat, -540],
          [aimLat, 540],
          [-89, 540],
        ]
      : [
          [aimLat, -540],
          [89, -540],
          [89, 540],
          [aimLat, 540],
        ];
    L.polygon(bounds, fogStyle).addTo(fogLayerGroup);
    showToast(
      targetIsNorth
        ? '雷达扫描：目标在准星偏北，已迷雾封锁南侧区域'
        : '雷达扫描：目标在准星偏南，已迷雾封锁北侧区域',
      3400
    );
  } else {
    const deltaLng = ((target.lng - aimLng + 540) % 360) - 180;
    const targetIsEast = deltaLng >= 0;
    [-360, 0, 360].forEach((offset) => {
      const westEdge = targetIsEast ? aimLng - 180 + offset : aimLng + offset;
      const eastEdge = targetIsEast ? aimLng + offset : aimLng + 180 + offset;
      L.polygon(
        [
          [-89, westEdge],
          [89, westEdge],
          [89, eastEdge],
          [-89, eastEdge],
        ],
        fogStyle
      ).addTo(fogLayerGroup);
    });
    showToast(
      targetIsEast
        ? '雷达扫描：目标在准星东侧半区，已迷雾封锁西侧'
        : '雷达扫描：目标在准星西侧半区，已迷雾封锁东侧',
      3400
    );
  }

  updateSeekControlsUI();
}

function finishRound(won, lastPin) {
  state.roundOver = true;
  state.roundWon = won;
  state.unlockedAltitudeIdx = 2;
  el.reconScope.classList.remove('has-new-unlock');
  refreshClueScope();

  const target = state.currentTarget;
  if (won && !target.isCustom) {
    state.solvedSet.add(target.id);
    saveSolvedSet(state.solvedSet);
  }

  const targetIcon = L.divIcon({
    className: '',
    html: '<div class="target-reveal-marker"></div>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
  L.marker([target.lat, target.lng], { icon: targetIcon }).addTo(pingLayerGroup);

  L.circle([target.lat, target.lng], {
    radius: target.captureKm * 1000,
    color: '#10b981',
    weight: 2,
    fillColor: '#10b981',
    fillOpacity: 0.14,
    interactive: false,
  }).addTo(pingLayerGroup);

  const bestPin = state.pins.reduce((best, cur) => (cur.distKm < best.distKm ? cur : best), lastPin);
  L.polyline(
    [
      [bestPin.lat, bestPin.lng],
      [target.lat, target.lng],
    ],
    { color: '#10b981', weight: 2.5, dashArray: '4 6' }
  ).addTo(pingLayerGroup);

  updateSeekControlsUI();

  const isBullseye = bestPin.distKm <= target.bullseyeKm;
  el.resultEmblem.classList.toggle('is-miss', !won);

  if (won) {
    el.resultTitle.textContent = isBullseye
      ? `正中靶心 · ${target.title}`
      : `成功抓获 · ${target.title}`;
  } else {
    el.resultTitle.textContent = `雷达耗尽 · 揭晓 ${target.title}`;
  }

  el.resultDistance.textContent = `最近误差 ${formatDistance(bestPin.distKm)}`;
  const fogUsed = MAX_FOG - state.fogLeft;
  el.resultSteps.textContent = won
    ? `第 ${state.pins.length}/${MAX_PINS} 针锁定 · 迷雾切割 ${fogUsed} 次`
    : `${MAX_PINS} 针未进包围圈 · 迷雾切割 ${fogUsed} 次`;

  // Populate thermal trail pills
  el.resultTrail.innerHTML = '';
  state.pins.forEach((p, i) => {
    const pill = document.createElement('span');
    pill.className = 'trail-pill tabular';
    pill.innerHTML = `<span class="ping-dot" style="background:${p.thermal.color}"></span><span>#${i + 1} ${formatDistance(p.distKm)}</span>`;
    el.resultTrail.appendChild(pill);
  });

  if (target.story) {
    el.resultStory.textContent = `${target.region} — ${target.story}`;
  } else {
    el.resultStory.textContent = `真实藏身坐标：${formatLatLng(target.lat, target.lng, target.clueZoom)}。暗号提示：“${target.hint}”`;
  }

  el.btnNextRound.textContent = target.isCustom ? '去挑战全球卫星奇观' : '挑战下一处卫星奇观';

  const revealZoom = Math.min(16, Math.max(11, (target.clueZoom || 16) - 1));
  map.flyTo([target.lat, target.lng], revealZoom, { duration: 1.35 });

  setTimeout(() => {
    if (state.roundOver) openSheet('sheet-result');
  }, 1150);
}

async function updateHideDraftPreview() {
  const d = state.draftHide;
  el.hidePreviewCoord.textContent = `Z${d.clueZoom} 局部侦察窗`;
  el.rotateLabel.textContent = `${d.rotateDeg}°`;
  el.toggleRotate.setAttribute('aria-pressed', d.rotateDeg !== 0 ? 'true' : 'false');
  el.monoLabel.textContent = d.monochrome ? '开' : '关';
  el.toggleMono.setAttribute('aria-pressed', d.monochrome ? 'true' : 'false');

  const stats = await renderClueCanvas(el.hidePreviewCanvas, {
    lat: d.lat,
    lng: d.lng,
    zoom: d.clueZoom,
    rotateDeg: d.rotateDeg,
    monochrome: d.monochrome,
    size: 256,
  });

  el.terrainWarning.classList.toggle('is-hidden', !stats.isFeaturelessWater);
}

function buildCustomTargetFromDraft() {
  const d = state.draftHide;
  const hint = el.inputHideHint.value.trim() || '仔细观察屋顶、河道或地貌纹理';
  const author = el.inputHideAuthor.value.trim() || '神秘躲藏者';
  const code = encodeChallenge({
    lat: d.lat,
    lng: d.lng,
    clueZoom: d.clueZoom,
    captureKm: d.captureKm,
    rotateDeg: d.rotateDeg,
    monochrome: d.monochrome,
    hint,
    author,
  });
  return decodeChallengeInput(code);
}

function getDiffBadgeClass(diff) {
  if (diff === '入门') return 'diff-easy';
  if (diff === '进阶') return 'diff-mid';
  return 'diff-hard';
}

function renderWondersList() {
  const solvedCount = SATELLITE_WONDERS.filter((w) => state.solvedSet.has(w.id)).length;
  el.wondersProgressText.textContent = `${solvedCount} / ${SATELLITE_WONDERS.length}`;
  el.wondersProgressFill.style.width = `${Math.round((solvedCount / SATELLITE_WONDERS.length) * 100)}%`;

  el.wondersGrid.innerHTML = '';
  SATELLITE_WONDERS.forEach((w, idx) => {
    const solved = state.solvedSet.has(w.id);
    const isCurrent = !state.currentTarget?.isCustom && state.wonderIndex === idx;
    const item = document.createElement('button');
    item.type = 'button';
    item.className = `wonder-item${isCurrent ? ' is-current' : ''}`;
    const badgeClass = solved ? 'is-solved' : getDiffBadgeClass(w.difficulty);
    const badgeInner = solved
      ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>已抓获'
      : w.difficulty;
    item.innerHTML = `
      <div>
        <p class="wonder-item-title">${idx + 1}. ${w.title}</p>
        <p class="wonder-item-sub">${w.region}</p>
      </div>
      <span class="wonder-badge ${badgeClass}">${badgeInner}</span>
    `;
    item.addEventListener('click', () => {
      startSeekRound(w, idx);
    });
    el.wondersGrid.appendChild(item);
  });
}

// Event Bindings
el.tabSeek.addEventListener('click', () => {
  startSeekRound(SATELLITE_WONDERS[state.wonderIndex], state.wonderIndex);
});

el.tabHide.addEventListener('click', () => {
  switchToHideMode();
});

el.tabCode.addEventListener('click', () => {
  el.inputPasteCode.value = '';
  if (window.AndroidBridge && typeof window.AndroidBridge.readClipboard === 'function') {
    try {
      const clip = window.AndroidBridge.readClipboard() || '';
      if (clip.includes('whs1.')) {
        el.inputPasteCode.value = clip;
      }
    } catch {
      // Ignore clipboard read restrictions
    }
  }
  openSheet('sheet-code-entry');
});

el.btnOpenHelp.addEventListener('click', () => {
  openSheet('sheet-help');
});

el.scopeToggleArea.addEventListener('click', () => {
  const expanded = el.reconScope.classList.toggle('is-expanded');
  el.reconScope.classList.remove('has-new-unlock');
  el.scopeTapCue.textContent = expanded ? '点图收起' : '点图放大';
});

el.altBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.alt);
    if (idx <= state.unlockedAltitudeIdx && idx !== state.activeAltitudeIdx) {
      state.activeAltitudeIdx = idx;
      el.reconScope.classList.remove('has-new-unlock');
      refreshClueScope();
    }
  });
});

el.btnZoomIn.addEventListener('click', () => map.zoomIn());
el.btnZoomOut.addEventListener('click', () => map.zoomOut());
el.btnResetGlobe.addEventListener('click', () => {
  map.flyTo([24, 30], 3, { duration: 0.75 });
});

el.btnOpenWonders.addEventListener('click', () => {
  if (state.mode === 'hide') {
    showToast('当前处于躲藏选点模式，点击顶部“奇观抓捕”可闯关');
    return;
  }
  renderWondersList();
  openSheet('sheet-wonders');
});

el.btnFogSkill.addEventListener('click', () => {
  if (state.fogLeft <= 0 || state.roundOver) return;
  el.sliceBar.classList.toggle('is-hidden');
});

el.btnSliceNS.addEventListener('click', () => applyFogSlice('ns'));
el.btnSliceEW.addEventListener('click', () => applyFogSlice('ew'));
el.btnDropPin.addEventListener('click', handleDropPin);

el.btnRandomSpot.addEventListener('click', () => {
  const spot = INSPIRATION_SPOTS[state.inspirationIdx % INSPIRATION_SPOTS.length];
  state.inspirationIdx += 1;
  map.flyTo([spot.lat, spot.lng], spot.zoom, { duration: 1.1 });
  showToast(`灵感地标：${spot.name}`);
});

el.btnLockHide.addEventListener('click', () => {
  const curZoom = Math.round(map.getZoom());
  if (curZoom < 11) {
    map.flyTo(map.getCenter(), 15, { duration: 0.8 });
    showToast('已为你拉近至地面高度，微调准星后再次点击锁定即可');
    return;
  }
  const c = map.getCenter();
  state.draftHide.lat = +c.lat.toFixed(5);
  state.draftHide.lng = +normalizeLng(c.lng).toFixed(5);
  state.draftHide.clueZoom = Math.max(13, Math.min(17, curZoom));
  el.shareResultBox.classList.add('is-hidden');
  openSheet('sheet-hide-setup');
  updateHideDraftPreview();
});

el.inputHideHint.addEventListener('input', () => {
  if (el.hintCharCounter) {
    el.hintCharCounter.textContent = `${el.inputHideHint.value.length} / 24`;
  }
});

el.radiusGroup.querySelectorAll('.seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    el.radiusGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    state.draftHide.captureKm = Number(btn.dataset.radius);
  });
});

el.toggleRotate.addEventListener('click', () => {
  const steps = [0, 90, 180, 270];
  const next = steps[(steps.indexOf(state.draftHide.rotateDeg) + 1) % steps.length];
  state.draftHide.rotateDeg = next;
  updateHideDraftPreview();
});

el.toggleMono.addEventListener('click', () => {
  state.draftHide.monochrome = !state.draftHide.monochrome;
  updateHideDraftPreview();
});

el.btnPassPlay.addEventListener('click', () => {
  const customTarget = buildCustomTargetFromDraft();
  if (!customTarget) return;
  startSeekRound(customTarget);
  showToast('藏身点已加密锁定！把手机递给朋友开始搜捕吧', 3800);
});

el.btnCopyChallenge.addEventListener('click', async () => {
  const customTarget = buildCustomTargetFromDraft();
  if (!customTarget) return;

  const baseUrl = window.location.href.split('#')[0].split('?')[0];
  const isPublicHttp =
    (baseUrl.startsWith('http://') || baseUrl.startsWith('https://')) &&
    !baseUrl.includes('appassets.local') &&
    !baseUrl.includes('127.0.0.1') &&
    !baseUrl.includes('localhost');
  const shareLink = isPublicHttp ? `${baseUrl}#c=${customTarget.rawCode}` : '';
  const shareText = shareLink
    ? `我在地球卫星图上藏好了！暗号：“${customTarget.hint}”（误差 ${customTarget.captureKm}km 内算抓到）。点开免注册抓我：${shareLink}`
    : `我在【卫星躲猫猫】藏好了！暗号：“${customTarget.hint}”（误差 ${customTarget.captureKm}km 内算抓到），复制本条口令打开游戏点【暗号对战】粘贴即玩：${customTarget.rawCode}`;

  const copied = await copyTextSafe(shareText);
  el.shareResultBox.classList.remove('is-hidden');
  el.shareCodePreview.textContent = shareText;
  if (window.AndroidBridge && typeof window.AndroidBridge.shareText === 'function') {
    try {
      window.AndroidBridge.shareText(shareText);
    } catch {
      // Fallback to toast only
    }
  }
  showToast(copied ? '已复制挑战口令，快去发给微信好友吧！' : '已生成挑战口令，请长按下方文字复制');
});

el.btnStartCodeHunt.addEventListener('click', () => {
  const parsed = decodeChallengeInput(el.inputPasteCode.value);
  if (!parsed) {
    showToast('未识别到有效 whs1 暗号码，请检查粘贴内容');
    return;
  }
  startSeekRound(parsed);
  showToast(`已载入「${parsed.title}」，开始搜捕！`);
});

el.btnNextRound.addEventListener('click', () => {
  const nextIdx = state.currentTarget?.isCustom
    ? state.wonderIndex
    : (state.wonderIndex + 1) % SATELLITE_WONDERS.length;
  startSeekRound(SATELLITE_WONDERS[nextIdx], nextIdx);
});

el.btnCopyScore.addEventListener('click', async () => {
  const target = state.currentTarget;
  if (!target) return;
  const tags = state.pins.map((p) => `[${p.thermal.label}]`).join(' → ');
  const best = state.pins.reduce((a, b) => (a.distKm < b.distKm ? a : b), state.pins[0]);
  const summary = `【卫星躲猫猫】${target.title}\n轨迹：${tags}\n最近距离：${formatDistance(best.distKm)}（${state.roundWon ? `${state.pins.length}针成功抓获` : '遗憾擦肩'}）`;
  const ok = await copyTextSafe(summary);
  if (window.AndroidBridge && typeof window.AndroidBridge.shareText === 'function') {
    try {
      window.AndroidBridge.shareText(summary);
    } catch {
      // Ignore share intent error
    }
  }
  showToast(ok ? '本局抓捕战绩已复制！' : '浏览器限制自动复制，请截图分享');
});

el.btnGoHideCounter.addEventListener('click', () => {
  switchToHideMode();
});

document.querySelectorAll('[data-close-sheet]').forEach((btn) => {
  btn.addEventListener('click', () => closeSheet(btn.dataset.closeSheet));
});

document.querySelectorAll('.sheet-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.classList.add('is-hidden');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllSheets();
});

function bootFromUrlOrDefault() {
  const hashDecoded = decodeURIComponent(window.location.hash || '');
  const searchDecoded = decodeURIComponent(window.location.search || '');
  const sharedTarget = decodeChallengeInput(hashDecoded) || decodeChallengeInput(searchDecoded);

  if (sharedTarget) {
    startSeekRound(sharedTarget);
    showToast(`收到来自「${sharedTarget.author}」的躲猫猫挑战！`, 3800);
    return;
  }

  const firstUnsolvedIdx = SATELLITE_WONDERS.findIndex((w) => !state.solvedSet.has(w.id));
  const startIdx = firstUnsolvedIdx >= 0 ? firstUnsolvedIdx : 0;
  startSeekRound(SATELLITE_WONDERS[startIdx], startIdx);
}

window.addEventListener('hashchange', () => {
  const parsed = decodeChallengeInput(decodeURIComponent(window.location.hash || ''));
  if (parsed) {
    startSeekRound(parsed);
    showToast(`已切换至好友挑战：${parsed.title}`);
  }
});

window.__handleAndroidBack = () => {
  const openModal = ALL_SHEET_IDS.find(
    (id) => !document.getElementById(id)?.classList.contains('is-hidden')
  );
  if (openModal) {
    closeSheet(openModal);
    return 'handled';
  }
  if (el.reconScope.classList.contains('is-expanded')) {
    el.reconScope.classList.remove('is-expanded');
    el.scopeTapCue.textContent = '点图放大';
    return 'handled';
  }
  if (!el.sliceBar.classList.contains('is-hidden')) {
    el.sliceBar.classList.add('is-hidden');
    return 'handled';
  }
  if (state.mode === 'hide') {
    startSeekRound(SATELLITE_WONDERS[state.wonderIndex], state.wonderIndex);
    return 'handled';
  }
  return 'exit';
};

bootFromUrlOrDefault();
