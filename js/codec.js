/**
 * Serverless Challenge Codec & Geodesic Math
 * Encodes a hiding spot into an obfuscated, URL-safe hash token (#c=...) with zero backend server.
 */

const EARTH_RADIUS_KM = 6371.0088;

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function computeBearing(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function bearingToLabel(deg) {
  const dirs = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北'];
  return dirs[Math.round(deg / 45) % 8];
}

export function bearingToArrow(deg) {
  const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  return arrows[Math.round(deg / 45) % 8];
}

export function classifyThermal(distKm, captureKm, bullseyeKm) {
  if (distKm <= bullseyeKm) {
    return { key: 'hit', label: '正中靶心', band: 'bullseye', color: '#10b981' };
  }
  if (distKm <= captureKm) {
    return { key: 'hit', label: '成功收网', band: 'captured', color: '#10b981' };
  }
  if (distKm <= 260) {
    return { key: 'hot', label: '滚烫逼近', band: 'hot', color: '#f43f5e' };
  }
  if (distKm <= 1100) {
    return { key: 'warm', label: '地貌温热', band: 'warm', color: '#fb923c' };
  }
  if (distKm <= 3800) {
    return { key: 'cool', label: '远洋微凉', band: 'cool', color: '#2dd4bf' };
  }
  return { key: 'ice', label: '极寒冰封', band: 'ice', color: '#38bdf8' };
}

export function formatDistance(distKm) {
  const d = Math.max(0, Number(distKm) || 0);
  const meters = Math.round(d * 1000);
  if (meters < 1000) return `${meters} m`;
  const tenths = Math.round(d * 10) / 10;
  if (tenths < 20) return `${tenths.toFixed(1)} km`;
  return `${Math.round(d).toLocaleString('zh-CN')} km`;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const MAGIC_MASK = [0x5a, 0x9d, 0x37, 0xe1, 0x64, 0xb8, 0x2f, 0xc3];

/**
 * Encode challenge object into salted XOR Base64URL token (`whs1.<token>`)
 */
export function encodeChallenge(payload) {
  const clean = {
    v: 1,
    a: +Number(payload.lat).toFixed(5),
    o: +Number(payload.lng).toFixed(5),
    z: Number(payload.clueZoom) || 16,
    r: Number(payload.captureKm) || 25,
    d: Number(payload.rotateDeg) || 0,
    m: payload.monochrome ? 1 : 0,
    g: payload.allowGeoHints === false ? 0 : 1,
    t: String(payload.featureTag || '').trim().slice(0, 8),
    h: String(payload.hint || '').trim().slice(0, 24),
    n: String(payload.author || '').trim().slice(0, 12),
  };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(clean));
  const salt = Math.floor(Math.random() * 251) + 3;
  const out = new Uint8Array(jsonBytes.length + 1);
  out[0] = salt;
  for (let i = 0; i < jsonBytes.length; i++) {
    out[i + 1] = jsonBytes[i] ^ salt ^ MAGIC_MASK[i % MAGIC_MASK.length];
  }
  return `whs1.${bytesToBase64Url(out)}`;
}

/**
 * Decode challenge token from raw code, URL, or pasted WeChat text paragraph
 */
export function decodeChallengeInput(rawText) {
  if (!rawText) return null;
  const text = String(rawText).trim();
  const match = text.match(/whs1\.[A-Za-z0-9_-]{16,}/);
  if (!match) return null;

  try {
    const token = match[0].slice(5);
    const bytes = base64UrlToBytes(token);
    if (bytes.length < 4) return null;
    const salt = bytes[0];
    const plain = new Uint8Array(bytes.length - 1);
    for (let i = 0; i < plain.length; i++) {
      plain[i] = bytes[i + 1] ^ salt ^ MAGIC_MASK[i % MAGIC_MASK.length];
    }
    const obj = JSON.parse(new TextDecoder().decode(plain));
    if (
      typeof obj.a !== 'number' ||
      typeof obj.o !== 'number' ||
      Number.isNaN(obj.a) ||
      Number.isNaN(obj.o) ||
      obj.a < -85 ||
      obj.a > 85 ||
      obj.o < -180 ||
      obj.o > 180
    ) {
      return null;
    }
    const captureKm = Math.max(2, Math.min(100, Number(obj.r) || 25));
    return {
      id: `custom-${Date.now()}`,
      isCustom: true,
      title: obj.n ? `${obj.n} 的秘密藏身点` : '好友秘密藏身点',
      region: '神秘地球坐标',
      lat: obj.a,
      lng: obj.o,
      clueZoom: Math.max(10, Math.min(18, Number(obj.z) || 16)),
      captureKm,
      bullseyeKm: Math.max(0.8, +(captureKm * 0.14).toFixed(1)),
      rotateDeg: [0, 90, 180, 270].includes(Number(obj.d)) ? Number(obj.d) : 0,
      monochrome: Boolean(obj.m),
      allowGeoHints: obj.g !== 0,
      featureTag: String(obj.t || '').trim().slice(0, 8),
      hint: obj.h || '仔细观察屋顶、河道或地貌纹理',
      author: obj.n || '神秘躲藏者',
      rawCode: match[0],
    };
  } catch {
    return null;
  }
}
