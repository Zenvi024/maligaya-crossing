// =========================================================================
// PROCEDURAL PIXEL-ART CANVASTEXTURE GENERATORS (Three.js r128 NearestFilter)
// =========================================================================

const _wallCache = new Map();
const _roofCache = new Map();

export function makePixelTexture(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawFn(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

export function makeSignTexture(text, bg = '#141829', fg = '#ffd166', border = '#ffd166') {
  return makePixelTexture(256, 48, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = border;
    g.lineWidth = 4;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = fg;
    g.font = 'bold 21px VT323, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 1, w - 18);
  });
}

const _aiSignCache = new Map();
export function loadAiSignTexture(key, fallbackText = '', bg = '#141829', fg = '#ffd166', border = '#ffd166') {
  if (_aiSignCache.has(key)) return _aiSignCache.get(key);
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(6, 6, 500, 244);
  g.fillStyle = fg; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(fallbackText || key.toUpperCase(), 256, 128, 460);

  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;

  const src = (typeof window !== 'undefined' && window.__MALIGAYA_SIGN_URIS__ && window.__MALIGAYA_SIGN_URIS__[key])
    ? window.__MALIGAYA_SIGN_URIS__[key]
    : `./assets/signs/${key}.webp`;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    g.clearRect(0, 0, 512, 256);
    g.drawImage(img, 0, 0, 512, 256);
    tex.needsUpdate = true;
    tex.userData = { loaded: true, key };
  };
  img.src = src;
  tex.userData = { loaded: false, key };
  _aiSignCache.set(key, tex);
  return tex;
}

export function makePinoyTarpTexture(title, subtitle = '', bg1 = '#b91c1c', bg2 = '#1d4ed8', accent = '#fde047', textCol = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 144;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 144);
  grad.addColorStop(0, bg1); grad.addColorStop(0.68, bg1); grad.addColorStop(0.68, bg2); grad.addColorStop(1, bg2);
  g.fillStyle = grad; g.fillRect(0, 0, 384, 144);
  // Fiesta triangle bunting along top border
  const bCols = ['#fde047', '#38bdf8', '#4ade80', '#f472b6', '#fb923c'];
  for (let i = 0; i < 16; i++) {
    g.fillStyle = bCols[i % bCols.length];
    g.beginPath(); g.moveTo(i * 24, 0); g.lineTo(i * 24 + 24, 0); g.lineTo(i * 24 + 12, 16); g.closePath(); g.fill();
  }
  // Bold golden frame + 4 corner tarp grommets
  g.strokeStyle = accent; g.lineWidth = 5; g.strokeRect(5, 5, 374, 134);
  [[14, 14], [370, 14], [14, 130], [370, 130]].forEach(([gx, gy]) => {
    g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(gx, gy, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0f172a'; g.beginPath(); g.arc(gx, gy, 2.5, 0, Math.PI * 2); g.fill();
  });
  // Double-outlined Pinoy sign lettering
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 32px Impact, Arial Black, sans-serif';
  g.lineWidth = 6; g.strokeStyle = '#0f172a';
  g.strokeText(title, 192, 56, 344);
  g.fillStyle = accent;
  g.fillText(title, 192, 56, 344);
  if (subtitle) {
    g.font = 'bold 18px sans-serif';
    g.fillStyle = textCol;
    g.fillText(subtitle, 192, 118, 352);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

export function makePlazaMosaicTex() {
  return makePixelTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#c8b69b';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9e8a6e';
    g.lineWidth = 2;
    for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const cx = w / 2, cy = h / 2;
    [[56, '#b85d3b'], [46, '#e0cfa9'], [34, '#2a9d8f'], [26, '#ffd166']].forEach(([r, col]) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    });
    g.strokeStyle = '#f8f9fa';
    g.lineWidth = 2;
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(ang) * 56, cy + Math.sin(ang) * 56);
      g.stroke();
    }
  });
}

export function makeMuralTex(variant = 0) {
  return makePixelTexture(96, 48, (g, w, h) => {
    const bgs = ['#1d4ed8', '#be123c', '#0f766e'];
    g.fillStyle = bgs[variant % 3];
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd166';
    g.beginPath();
    g.arc(w / 2, h, 26, Math.PI, 0);
    g.fill();
    const stripes = ['#f43f5e', '#38bdf8', '#facc15', '#34d399'];
    for (let i = 0; i < 6; i++) {
      g.fillStyle = stripes[(i + variant) % 4];
      g.fillRect(4 + i * 15, 6 + (i % 2) * 8, 11, 12);
    }
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
  });
}

export function makeRoadTex(vertical = false) {
  const tex = makePixelTexture(64, 64, (g) => {
    g.fillStyle = '#2c3142';
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 45; i++) {
      g.fillStyle = i % 2 ? '#363c52' : '#232736';
      g.fillRect((i * 17) % 64, (i * 29) % 64, 3, 3);
    }
    g.fillStyle = '#ffd166';
    if (vertical) g.fillRect(30, 8, 4, 28);
    else g.fillRect(8, 30, 28, 4);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(vertical ? 1 : 38, vertical ? 16 : 1);
  return tex;
}

export function makeAsphaltTex() {
  const tex = makePixelTexture(64, 64, (g) => {
    g.fillStyle = '#2c3142';
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 45; i++) {
      g.fillStyle = i % 2 ? '#363c52' : '#232736';
      g.fillRect((i * 17) % 64, (i * 29) % 64, 3, 3);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeSidewalkRibbonTex() {
  const tex = makePixelTexture(32, 32, (g) => {
    g.fillStyle = '#77818f';
    g.fillRect(0, 0, 32, 32);
    g.strokeStyle = '#606a78';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 30, 30);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(4, 4, 6, 6);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeTileTex(base, line, repX, repY) {
  const tex = makePixelTexture(32, 32, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 32, 32);
    g.strokeStyle = line;
    g.lineWidth = 2;
    g.strokeRect(1, 1, 30, 30);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(4, 4, 6, 6);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  return tex;
}

export function makeWallTex(hex) {
  if (_wallCache.has(hex)) return _wallCache.get(hex);
  const tex = makePixelTexture(32, 32, (g) => {
    g.fillStyle = hex;
    g.fillRect(0, 0, 32, 32);
    g.fillStyle = 'rgba(0,0,0,0.14)';
    g.fillRect(0, 0, 32, 3);
    g.fillRect(0, 28, 32, 4);
    g.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 6; y < 28; y += 7) g.fillRect(0, y, 32, 1);
    g.fillStyle = 'rgba(0,0,0,0.07)';
    g.fillRect(5, 3, 2, 11);
    g.fillRect(22, 2, 2, 14);
    g.fillStyle = 'rgba(255,255,255,0.09)';
    g.fillRect(3, 8, 8, 4);
    g.fillRect(17, 16, 9, 4);
  });
  _wallCache.set(hex, tex);
  return tex;
}

export function makeRoofTex(hex) {
  if (_roofCache.has(hex)) return _roofCache.get(hex);
  const tex = makePixelTexture(32, 32, (g) => {
    g.fillStyle = hex;
    g.fillRect(0, 0, 32, 32);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    for (let x = 0; x < 32; x += 4) g.fillRect(x, 0, 2, 32);
    g.fillStyle = 'rgba(0,0,0,0.20)';
    for (let x = 2; x < 32; x += 4) g.fillRect(x, 0, 1, 32);
    g.fillStyle = 'rgba(138, 62, 24, 0.24)';
    g.fillRect(4, 6, 6, 8);
    g.fillRect(20, 18, 7, 9);
  });
  _roofCache.set(hex, tex);
  return tex;
}

export function makeWaterRippleTex() {
  const tex = makePixelTexture(64, 64, (g) => {
    g.fillStyle = '#0284c7';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#38bdf8';
    for (let i = 0; i < 18; i++) g.fillRect((i * 19) % 60, (i * 13) % 60, 12, 3);
    g.fillStyle = '#bae6fd';
    for (let i = 0; i < 8; i++) g.fillRect((i * 23) % 56, (i * 29) % 60, 8, 2);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(32, 1);
  return tex;
}

export function replaceMaterialTexture(material, newTex) {
  if (material.map && material.map !== newTex) {
    material.map.dispose();
  }
  material.map = newTex;
  material.needsUpdate = true;
}
