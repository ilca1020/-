/**
 * Zero-API-Key Global Unlabeled Satellite Tile Router & Canvas Clue Stitcher
 * - Zoom <= 7 or inside China Mainland/Hainan/Taiwan inset polygon: Amap pure satellite (style=6, CORS: *)
 * - Zoom >= 8 overseas (or border blank-tile fallback): Bing VirtualEarth Aerial -> ArcGIS Wayback World Imagery
 */

// Tight polygon enclosing Mainland China, Hainan, and Taiwan while excluding Seoul, Tokyo, Hanoi, Ulaanbaatar, New Delhi
const CHINA_POLYGON = [
  [74.2, 39.2],
  [79.5, 34.5],
  [79.8, 30.8],
  [88.5, 27.6],
  [92.0, 27.9],
  [97.4, 28.3],
  [97.7, 24.1],
  [100.8, 21.5],
  [105.2, 22.8],
  [107.8, 21.6],
  [108.6, 18.1],
  [111.3, 18.2],
  [114.5, 21.8],
  [119.5, 22.0],
  [122.3, 21.8],
  [122.5, 25.6],
  [123.0, 30.8],
  [122.6, 35.5],
  [121.8, 37.6],
  [119.6, 39.8],
  [124.1, 40.1],
  [126.8, 41.8],
  [130.9, 42.8],
  [134.6, 48.3],
  [130.5, 49.5],
  [127.2, 51.8],
  [123.0, 53.4],
  [119.5, 50.1],
  [116.5, 49.6],
  [115.2, 47.8],
  [111.8, 45.0],
  [106.5, 42.3],
  [96.5, 42.8],
  [91.0, 45.2],
  [87.5, 49.1],
  [82.8, 47.1],
  [79.9, 42.3],
  [74.2, 39.2],
];

export function isPointInChina(lng, lat) {
  if (lng < 73.8 || lng > 134.8 || lat < 18.0 || lat > 53.6) return false;
  let inside = false;
  for (let i = 0, j = CHINA_POLYGON.length - 1; i < CHINA_POLYGON.length; j = i++) {
    const xi = CHINA_POLYGON[i][0], yi = CHINA_POLYGON[i][1];
    const xj = CHINA_POLYGON[j][0], yj = CHINA_POLYGON[j][1];
    const intersect = ((yi > lat) !== (yj > lat)) &&
      (lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function tileCenterLngLat(x, y, z) {
  const n = Math.pow(2, z);
  const lng = ((x + 0.5) / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lng, lat };
}

export function toQuadKey(x, y, z) {
  let quadKey = '';
  for (let i = z; i > 0; i--) {
    let digit = 0;
    const mask = 1 << (i - 1);
    if ((x & mask) !== 0) digit += 1;
    if ((y & mask) !== 0) digit += 2;
    quadKey += digit;
  }
  return quadKey;
}

export function getCandidateTileUrls(rawX, y, z) {
  const n = Math.pow(2, z);
  const x = ((rawX % n) + n) % n;
  const sub = ((x + y) & 3) + 1;
  const amapUrl = `https://webst0${sub}.is.autonavi.com/appmaptile?style=6&x=${x}&y=${y}&z=${z}`;
  const bingSub = (x + y) & 3;
  const bingUrl = `https://ecn.t${bingSub}.tiles.virtualearth.net/tiles/a${toQuadKey(x, y, z)}.jpeg?g=14009`;
  const waybackUrl = `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/41468/${z}/${y}/${x}`;

  if (z <= 6) {
    return { urls: [amapUrl, waybackUrl, bingUrl], checkBlankFirst: false };
  }
  const { lng, lat } = tileCenterLngLat(x, y, z);
  if (z === 7 || isPointInChina(lng, lat)) {
    return { urls: [amapUrl, bingUrl, waybackUrl], checkBlankFirst: z >= 8 };
  }
  return { urls: [bingUrl, waybackUrl], checkBlankFirst: false };
}

// Shared 8x8 canvas to detect Amap's uniform blank gray overseas placeholder tile
const probeCanvas = document.createElement('canvas');
probeCanvas.width = 8;
probeCanvas.height = 8;
const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

function isUniformBlankPlaceholder(img) {
  try {
    probeCtx.clearRect(0, 0, 8, 8);
    probeCtx.drawImage(img, 0, 0, 8, 8);
    const data = probeCtx.getImageData(0, 0, 8, 8).data;
    const r0 = data[0], g0 = data[1], b0 = data[2];
    // Amap blank no-data tile is solid light neutral gray (~240-246) across all pixels
    if (r0 < 215 || g0 < 215 || b0 < 215) return false;
    let maxDiff = 0;
    for (let i = 4; i < data.length; i += 12) {
      const dr = Math.abs(data[i] - r0);
      const dg = Math.abs(data[i + 1] - g0);
      const db = Math.abs(data[i + 2] - b0);
      maxDiff = Math.max(maxDiff, dr, dg, db);
      if (maxDiff > 4) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Load a single verified 256x256 satellite tile Image with automatic blank-tile & error fallback
 */
export function loadVerifiedTileImage(x, y, z) {
  return new Promise((resolve, reject) => {
    const n = Math.pow(2, z);
    if (y < 0 || y >= n) {
      reject(new Error('Tile Y out of bounds'));
      return;
    }
    const { urls, checkBlankFirst } = getCandidateTileUrls(x, y, z);
    let idx = 0;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    const tryNext = () => {
      idx += 1;
      if (idx < urls.length) {
        img.src = urls[idx];
      } else {
        reject(new Error('All satellite tile sources failed'));
      }
    };

    img.onload = () => {
      if (idx === 0 && checkBlankFirst && isUniformBlankPlaceholder(img)) {
        tryNext();
        return;
      }
      // Bing returns a tiny uniform placeholder on rare ultra-high ocean zoom
      if (img.naturalWidth < 64) {
        tryNext();
        return;
      }
      resolve(img);
    };

    img.onerror = () => {
      tryNext();
    };

    img.src = urls[0];
  });
}

/**
 * Create a Leaflet TileLayer with seamless China Amap + Global Satellite routing
 */
export function createHybridSatelliteLayer(L) {
  const HybridLayer = L.TileLayer.extend({
    createTile(coords, done) {
      const tile = document.createElement('img');
      tile.alt = '';
      tile.setAttribute('role', 'presentation');
      tile.crossOrigin = 'anonymous';
      tile.className = 'leaflet-tile';

      const n = Math.pow(2, coords.z);
      if (coords.y < 0 || coords.y >= n) {
        setTimeout(() => done(null, tile), 0);
        return tile;
      }

      const { urls, checkBlankFirst } = getCandidateTileUrls(coords.x, coords.y, coords.z);
      let idx = 0;

      const tryNext = () => {
        idx += 1;
        if (idx < urls.length) {
          tile.src = urls[idx];
        } else {
          done(new Error('Satellite tile unavailable'), tile);
        }
      };

      tile.onload = () => {
        if (idx === 0 && checkBlankFirst && isUniformBlankPlaceholder(tile)) {
          tryNext();
          return;
        }
        done(null, tile);
      };

      tile.onerror = () => {
        tryNext();
      };

      tile.src = urls[0];
      return tile;
    },
  });

  return new HybridLayer('', {
    minZoom: 2,
    maxZoom: 18,
    zIndex: 1,
    keepBuffer: 3,
    updateWhenZooming: false,
  });
}

export function getOverlayLabelUrls(rawX, y, z) {
  const n = Math.pow(2, z);
  const x = ((rawX % n) + n) % n;
  const sub = ((x + y) & 3) + 1;
  // Amap style=8 transparent overlay: national/provincial borders + Chinese country/province/city names
  const amapOverlayUrl = `https://webst0${sub}.is.autonavi.com/appmaptile?style=8&x=${x}&y=${y}&z=${z}`;
  // Overseas high-zoom transparent overlay: national/state borders + city/place names aligned to WGS-84
  const esriBoundariesUrl = `https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}`;
  const cartoSub = ['a', 'b', 'c', 'd'][(x + y) & 3];
  const cartoLabelsUrl = `https://${cartoSub}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/${z}/${x}/${y}@2x.png`;

  if (z <= 8) {
    return [amapOverlayUrl, esriBoundariesUrl, cartoLabelsUrl];
  }
  const { lng, lat } = tileCenterLngLat(x, y, z);
  if (isPointInChina(lng, lat)) {
    return [amapOverlayUrl, esriBoundariesUrl];
  }
  return [esriBoundariesUrl, cartoLabelsUrl];
}

/**
 * Create a toggleable transparent TileLayer showing national/provincial borders and country/place names.
 * Note: Clue Scope (<canvas>) never uses this layer so hiding-spot snapshots remain pure unlabeled puzzles.
 */
export function createBoundariesLabelsLayer(L) {
  const LabelsLayer = L.TileLayer.extend({
    createTile(coords, done) {
      const tile = document.createElement('img');
      tile.alt = '';
      tile.setAttribute('role', 'presentation');
      tile.crossOrigin = 'anonymous';
      tile.className = 'leaflet-tile';

      const n = Math.pow(2, coords.z);
      if (coords.y < 0 || coords.y >= n) {
        setTimeout(() => done(null, tile), 0);
        return tile;
      }

      const urls = getOverlayLabelUrls(coords.x, coords.y, coords.z);
      let idx = 0;

      const tryNext = () => {
        idx += 1;
        if (idx < urls.length) {
          tile.src = urls[idx];
        } else {
          done(null, tile);
        }
      };

      tile.onload = () => {
        done(null, tile);
      };

      tile.onerror = () => {
        tryNext();
      };

      tile.src = urls[0];
      return tile;
    },
  });

  return new LabelsLayer('', {
    minZoom: 2,
    maxZoom: 18,
    zIndex: 2,
    opacity: 0.94,
    keepBuffer: 2,
    updateWhenZooming: false,
    interactive: false,
  });
}

/**
 * Convert (lat, lng, zoom) to global Web Mercator pixel coordinates
 */
export function latLngToWorldPixel(lat, lng, z) {
  const scale = 256 * Math.pow(2, z);
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

/**
 * Stitch a centered satellite clue snapshot onto a <canvas> without exposing coordinates in DOM.
 * Also returns terrain feature richness metrics so ocean/cloud hiding spots can be detected.
 */
export async function renderClueCanvas(canvas, options) {
  const {
    lat,
    lng,
    zoom = 16,
    rotateDeg = 0,
    monochrome = false,
    size = 384,
  } = options;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  ctx.fillStyle = '#0b131d';
  ctx.fillRect(0, 0, size, size);

  const center = latLngToWorldPixel(lat, lng, zoom);
  // Extra margin when rotated by non-90 multiples; 90/180/270 fit exact square
  const half = size / 2;
  const minPxX = center.x - half;
  const minPxY = center.y - half;
  const maxPxX = center.x + half;
  const maxPxY = center.y + half;

  const minTileX = Math.floor(minPxX / 256);
  const maxTileX = Math.floor((maxPxX - 0.001) / 256);
  const minTileY = Math.floor(minPxY / 256);
  const maxTileY = Math.floor((maxPxY - 0.001) / 256);

  const jobs = [];
  for (let ty = minTileY; ty <= maxTileY; ty++) {
    for (let tx = minTileX; tx <= maxTileX; tx++) {
      jobs.push(
        loadVerifiedTileImage(tx, ty, zoom)
          .then((img) => ({ img, tx, ty }))
          .catch(() => null)
      );
    }
  }

  const results = await Promise.all(jobs);

  // Offscreen buffer before rotation/filter
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = size;
  rawCanvas.height = size;
  const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
  rawCtx.fillStyle = '#0b131d';
  rawCtx.fillRect(0, 0, size, size);

  let loadedCount = 0;
  for (const item of results) {
    if (!item) continue;
    loadedCount += 1;
    const dx = Math.round(item.tx * 256 - minPxX);
    const dy = Math.round(item.ty * 256 - minPxY);
    rawCtx.drawImage(item.img, dx, dy, 256, 256);
  }

  const featureStats = evaluateTerrainTexture(rawCtx, size);

  ctx.save();
  ctx.translate(size / 2, size / 2);
  if (rotateDeg) {
    ctx.rotate((rotateDeg * Math.PI) / 180);
  }
  if (monochrome) {
    ctx.filter = 'grayscale(100%) contrast(116%) brightness(98%)';
  }
  ctx.drawImage(rawCanvas, -size / 2, -size / 2);
  ctx.restore();

  drawReconReticleOverlay(ctx, size, lat, zoom);

  return {
    loadedCount,
    ...featureStats,
  };
}

function evaluateTerrainTexture(ctx, size) {
  try {
    // Sample central 64% region on a coarse step grid
    const margin = Math.floor(size * 0.16);
    const span = size - margin * 2;
    const imgData = ctx.getImageData(margin, margin, span, span).data;
    let sumLum = 0;
    let sumSqLum = 0;
    let blueDominant = 0;
    let count = 0;

    for (let i = 0; i < imgData.length; i += 32) {
      const r = imgData[i];
      const g = imgData[i + 1];
      const b = imgData[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      sumLum += lum;
      sumSqLum += lum * lum;
      if (b > r + 14 && b >= g - 4 && r < 110) {
        blueDominant += 1;
      }
      count += 1;
    }

    if (count === 0) return { stdDev: 20, isFeaturelessWater: false };
    const mean = sumLum / count;
    const variance = Math.max(0, sumSqLum / count - mean * mean);
    const stdDev = Math.sqrt(variance);
    const waterRatio = blueDominant / count;
    const isFeaturelessWater = (stdDev < 7.2) || (waterRatio > 0.84 && stdDev < 13.5);

    return { stdDev, waterRatio, isFeaturelessWater };
  } catch {
    return { stdDev: 25, waterRatio: 0, isFeaturelessWater: false };
  }
}

function pickNiceScaleMeters(maxMeters) {
  const steps = [25, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000];
  let best = steps[0];
  for (const s of steps) {
    if (s <= maxMeters) best = s;
  }
  return best;
}

function drawReconReticleOverlay(ctx, size, lat = 30, zoom = 16) {
  ctx.save();

  // Subtle corner lens framing vignette so HUD badges stay crisp on bright desert/snow tiles
  const topGrad = ctx.createLinearGradient(0, 0, 0, size * 0.24);
  topGrad.addColorStop(0, 'rgba(6, 12, 20, 0.55)');
  topGrad.addColorStop(1, 'rgba(6, 12, 20, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, size, size * 0.24);

  const botGrad = ctx.createLinearGradient(0, size * 0.78, 0, size);
  botGrad.addColorStop(0, 'rgba(6, 12, 20, 0)');
  botGrad.addColorStop(1, 'rgba(6, 12, 20, 0.62)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, size * 0.78, size, size * 0.22);

  // Precision optical corner aperture brackets
  const pad = Math.round(size * 0.055);
  const leg = Math.round(size * 0.065);
  ctx.strokeStyle = 'rgba(238, 245, 252, 0.55)';
  ctx.lineWidth = Math.max(1.5, size * 0.005);
  ctx.lineCap = 'square';
  ctx.beginPath();
  // Top-left
  ctx.moveTo(pad, pad + leg); ctx.lineTo(pad, pad); ctx.lineTo(pad + leg, pad);
  // Top-right
  ctx.moveTo(size - pad - leg, pad); ctx.lineTo(size - pad, pad); ctx.lineTo(size - pad, pad + leg);
  // Bottom-left
  ctx.moveTo(pad, size - pad - leg); ctx.lineTo(pad, size - pad); ctx.lineTo(pad + leg, size - pad);
  // Bottom-right
  ctx.moveTo(size - pad - leg, size - pad); ctx.lineTo(size - pad, size - pad); ctx.lineTo(size - pad, size - pad - leg);
  ctx.stroke();

  // Delicate center optical target ring (unobtrusive)
  const c = size / 2;
  const r = Math.round(size * 0.062);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.78)';
  ctx.lineWidth = Math.max(1.5, size * 0.0045);
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.stroke();

  const arm = Math.round(size * 0.026);
  const gap = r + 5;
  ctx.strokeStyle = 'rgba(238, 245, 252, 0.62)';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c - gap - arm, c); ctx.lineTo(c - gap, c);
  ctx.moveTo(c + gap, c); ctx.lineTo(c + gap + arm, c);
  ctx.moveTo(c, c - gap - arm); ctx.lineTo(c, c - gap);
  ctx.moveTo(c, c + gap); ctx.lineTo(c, c + gap + arm);
  ctx.stroke();

  // Real-time cartographic ground scale bar (bottom-right)
  const metersPerPx = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
  const maxBarPx = size * 0.28;
  const scaleMeters = pickNiceScaleMeters(metersPerPx * maxBarPx);
  const barPx = Math.max(28, Math.round(scaleMeters / metersPerPx));
  const label = scaleMeters >= 1000 ? `${scaleMeters / 1000} km` : `${scaleMeters} m`;

  const bx2 = size - pad - 6;
  const bx1 = bx2 - barPx;
  const by = size - pad - 8;

  ctx.strokeStyle = 'rgba(238, 245, 252, 0.88)';
  ctx.lineWidth = Math.max(1.8, size * 0.0055);
  ctx.beginPath();
  ctx.moveTo(bx1, by - 5);
  ctx.lineTo(bx1, by);
  ctx.lineTo(bx2, by);
  ctx.lineTo(bx2, by - 5);
  ctx.stroke();

  ctx.font = `600 ${Math.max(11, Math.round(size * 0.036))}px "HarmonyOS Sans SC", "PingFang SC", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(238, 245, 252, 0.92)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, bx2, by - 7);

  ctx.restore();
}
