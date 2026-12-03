// =========================================================================
// MODAL LIFECYCLE MANAGER (ZERO LEAKED TIMERS/RAFS)
// + ELABORATE 480x148 ANIMATED 2D SHOP VIGNETTES & CIRCULAR NPC PORTRAITS
// =========================================================================

import { ctx } from '../state.js';

let modalSessionId = 0;
let activeVignetteRaf = null;
let activeStageRaf = null;
let activeNpcPortraitRaf = null;
const activeIntervals = new Set();
const activeTimeouts = new Set();

export function getModalSessionId() {
  return modalSessionId;
}

export function bumpModalSession() {
  modalSessionId++;
  cleanupModalResources();
  return modalSessionId;
}

export function cleanupModalResources() {
  if (activeVignetteRaf !== null) { cancelAnimationFrame(activeVignetteRaf); activeVignetteRaf = null; }
  if (activeStageRaf !== null) { cancelAnimationFrame(activeStageRaf); activeStageRaf = null; }
  activeIntervals.forEach(id => clearInterval(id));
  activeIntervals.clear();
  activeTimeouts.forEach(id => clearTimeout(id));
  activeTimeouts.clear();
  window._rvHit = null;
}

export function registerModalRaf(drawFn) {
  if (activeStageRaf !== null) { cancelAnimationFrame(activeStageRaf); activeStageRaf = null; }
  const sid = modalSessionId;
  const tick = (now) => {
    if (!ctx.activeModal || sid !== modalSessionId) { activeStageRaf = null; return; }
    drawFn(now * 0.001);
    activeStageRaf = requestAnimationFrame(tick);
  };
  activeStageRaf = requestAnimationFrame(tick);
}

export function registerModalInterval(fn, ms) {
  const sid = modalSessionId;
  const id = setInterval(() => {
    if (!ctx.activeModal || sid !== modalSessionId) {
      clearInterval(id);
      activeIntervals.delete(id);
      return;
    }
    fn();
  }, ms);
  activeIntervals.add(id);
  return id;
}

export function registerModalTimeout(fn, ms) {
  const sid = modalSessionId;
  const id = setTimeout(() => {
    activeTimeouts.delete(id);
    if (!ctx.activeModal || sid !== modalSessionId) return;
    fn();
  }, ms);
  activeTimeouts.add(id);
  return id;
}

// =========================================================================
// CUTE ANIMATED CIRCULAR 2D NPC PORTRAIT RENDERER (For Cutscenes & Bubbles!)
// =========================================================================
const NPC_STYLES = {
  nanay:     { bg1: '#7c2d12', bg2: '#fb923c', skin: '#c68642', hair: '#292524', shirt: '#ec4899', bun: true,  acc: 'apron' },
  bea:       { bg1: '#1e3a8a', bg2: '#38bdf8', skin: '#d49a6a', hair: '#1e1b4b', shirt: '#f8fafc', bun: false, acc: 'glasses' },
  kuyabert:  { bg1: '#14532d', bg2: '#4ade80', skin: '#b5743c', hair: '#18181b', shirt: '#16a34a', bun: false, acc: 'cap_ylw' },
  kuyaboy:   { bg1: '#7f1d1d', bg2: '#f97316', skin: '#b47238', hair: '#111827', shirt: '#dc2626', bun: false, acc: 'bandana' },
  alingnena: { bg1: '#065f46', bg2: '#34d399', skin: '#c68642', hair: '#374151', shirt: '#facc15', bun: true,  acc: 'clip' },
  kapitan:   { bg1: '#1e3a8a', bg2: '#facc15', skin: '#bc7d42', hair: '#475569', shirt: '#fef3c7', bun: false, acc: 'barong' },
  marites:   { bg1: '#701a75', bg2: '#f472b6', skin: '#cc8f52', hair: '#1f2937', shirt: '#a855f7', bun: true,  acc: 'rollers' },
  kyle:      { bg1: '#0f172a', bg2: '#a855f7', skin: '#dca878', hair: '#1e293b', shirt: '#38bdf8', bun: false, acc: 'shades' }
};

export function startNpcPortraitLoop(canvas, npcKey, isTalkingFn) {
  if (activeNpcPortraitRaf !== null) { cancelAnimationFrame(activeNpcPortraitRaf); activeNpcPortraitRaf = null; }
  const g = canvas.getContext('2d');
  const st = NPC_STYLES[npcKey] || NPC_STYLES.nanay;
  let t = 0;

  const draw = () => {
    if (!canvas.isConnected || !document.getElementById('npc-bubble-dock')?.classList.contains('open')) {
      activeNpcPortraitRaf = null;
      return;
    }
    t += 0.05;
    const W = 120, H = 120;
    const bob = Math.sin(t * 2.6) * 2.6;
    const blink = (Math.sin(t * 0.95) > 0.96);
    const talking = isTalkingFn ? isTalkingFn() : true;
    const mouthH = talking ? (3 + Math.abs(Math.sin(t * 9.0)) * 5.5) : 2;

    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, st.bg1); bg.addColorStop(1, st.bg2);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // Subtle animated sunburst sparkles
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 6; i++) {
      const a = t * 0.6 + i * 1.05;
      g.beginPath(); g.arc(60 + Math.cos(a) * 44, 58 + Math.sin(a) * 40, 2.5, 0, Math.PI * 2); g.fill();
    }

    // Shoulders & shirt
    g.fillStyle = st.shirt;
    g.beginPath(); g.ellipse(60, 114 + bob * 0.4, 38, 26, 0, Math.PI, Math.PI * 2); g.fill();
    if (st.acc === 'apron') {
      g.fillStyle = '#fef08a'; g.fillRect(42, 96 + bob * 0.4, 36, 24);
    } else if (st.acc === 'barong') {
      g.strokeStyle = '#d97706'; g.lineWidth = 2; g.strokeRect(50, 94 + bob * 0.4, 20, 22);
    }
    // Neck
    g.fillStyle = st.skin; g.fillRect(52, 76 + bob, 16, 18);

    // Hair bun / back hair
    if (st.bun) {
      g.fillStyle = st.hair; g.beginPath(); g.arc(60, 24 + bob, 16, 0, Math.PI * 2); g.fill();
      if (st.acc === 'rollers') {
        g.fillStyle = '#f472b6'; g.fillRect(42, 20 + bob, 12, 8); g.fillRect(66, 20 + bob, 12, 8);
      }
    }

    // Head
    g.fillStyle = st.skin;
    g.beginPath(); g.arc(60, 56 + bob, 27, 0, Math.PI * 2); g.fill();

    // Ears
    g.beginPath(); g.arc(33, 58 + bob, 6, 0, Math.PI * 2); g.arc(87, 58 + bob, 6, 0, Math.PI * 2); g.fill();

    // Hair bangs
    g.fillStyle = st.hair;
    g.beginPath(); g.arc(60, 50 + bob, 28, Math.PI * 1.04, Math.PI * 1.96); g.fill();
    g.beginPath(); g.ellipse(46, 36 + bob, 14, 8, -0.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(74, 36 + bob, 13, 8, 0.3, 0, Math.PI * 2); g.fill();

    if (st.acc === 'cap_ylw') {
      g.fillStyle = '#facc15'; g.beginPath(); g.arc(60, 40 + bob, 28, Math.PI, Math.PI * 2); g.fill();
      g.fillStyle = '#15803d'; g.fillRect(36, 36 + bob, 54, 7);
    } else if (st.acc === 'bandana') {
      g.fillStyle = '#ef4444'; g.fillRect(33, 35 + bob, 54, 8);
    } else if (st.acc === 'clip') {
      g.fillStyle = '#f43f5e'; g.beginPath(); g.arc(78, 35 + bob, 5, 0, Math.PI * 2); g.fill();
    }

    // Rosy cheeks
    g.fillStyle = 'rgba(251, 113, 133, 0.45)';
    g.beginPath(); g.ellipse(43, 64 + bob, 6, 3.5, 0, 0, Math.PI * 2); g.ellipse(77, 64 + bob, 6, 3.5, 0, 0, Math.PI * 2); g.fill();

    // Eyes (blinking!)
    if (st.acc === 'shades') {
      g.fillStyle = '#0f172a';
      g.fillRect(39, 50 + bob, 19, 11); g.fillRect(62, 50 + bob, 19, 11); g.fillRect(57, 53 + bob, 6, 3);
      g.fillStyle = 'rgba(56,189,248,0.45)'; g.fillRect(42, 52 + bob, 6, 4); g.fillRect(65, 52 + bob, 6, 4);
    } else if (blink) {
      g.strokeStyle = '#111827'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(43, 56 + bob); g.lineTo(54, 56 + bob); g.moveTo(66, 56 + bob); g.lineTo(77, 56 + bob); g.stroke();
    } else {
      g.fillStyle = '#111827';
      g.beginPath(); g.ellipse(48.5, 55 + bob, 4.2, 5.2, 0, 0, Math.PI * 2); g.ellipse(71.5, 55 + bob, 4.2, 5.2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(50, 53 + bob, 1.8, 0, Math.PI * 2); g.arc(73, 53 + bob, 1.8, 0, Math.PI * 2); g.fill();
      if (st.acc === 'glasses') {
        g.strokeStyle = '#facc15'; g.lineWidth = 2;
        g.strokeRect(41, 49 + bob, 15, 12); g.strokeRect(64, 49 + bob, 15, 12);
        g.beginPath(); g.moveTo(56, 54 + bob); g.lineTo(64, 54 + bob); g.stroke();
      }
    }

    // Animated Smile / Talking Mouth
    g.fillStyle = '#991b1b';
    g.beginPath(); g.ellipse(60, 70 + bob, 7.5, mouthH, 0, 0, Math.PI * 2); g.fill();
    if (mouthH > 4) {
      g.fillStyle = '#fda4af'; g.beginPath(); g.arc(60, 72 + bob, 3.2, 0, Math.PI); g.fill();
    }

    activeNpcPortraitRaf = requestAnimationFrame(draw);
  };
  draw();
}

// =========================================================================
// ELABORATE 480x148 ANIMATED 2D SHOP VIGNETTE ENGINE (25+ VENUES!)
// =========================================================================
export function mountShopVignette(container, kind) {
  if (activeVignetteRaf !== null) { cancelAnimationFrame(activeVignetteRaf); activeVignetteRaf = null; }
  const sid = modalSessionId;
  const wrap = document.createElement('div');
  wrap.className = 'shop-vignette-wrap';
  const cv = document.createElement('canvas');
  const W = 480, H = 148;
  cv.width = W; cv.height = H;
  wrap.appendChild(cv);
  container.prepend(wrap);
  const g = cv.getContext('2d');
  let t = 0;

  const drawBanner = (title, accent = '#fde047', bg = 'rgba(10,14,28,0.84)') => {
    g.fillStyle = bg; g.fillRect(0, H - 26, W, 26);
    g.fillStyle = accent; g.fillRect(0, H - 26, W, 2);
    g.font = 'bold 13px monospace'; g.textAlign = 'center';
    g.fillStyle = accent; g.fillText(title, W / 2, H - 8);
    g.textAlign = 'left';
  };
  const drawLampBeam = (x, col = 'rgba(254, 240, 138, 0.14)') => {
    g.fillStyle = '#334155'; g.fillRect(x - 1, 0, 2, 12);
    g.fillStyle = '#facc15'; g.beginPath(); g.arc(x, 15, 6, 0, Math.PI * 2); g.fill();
    const gr = g.createRadialGradient(x, 18, 4, x, 54, 72);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(254,240,138,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 8, 16); g.lineTo(x - 66, H - 26); g.lineTo(x + 66, H - 26); g.lineTo(x + 8, 16); g.closePath(); g.fill();
  };
  const drawMiniNpc = (x, y, shirt, hair, blink, wave = 0) => {
    g.fillStyle = shirt; g.beginPath(); g.roundRect(x - 13, y + 12, 26, 28, 6); g.fill();
    g.fillStyle = '#c68642'; g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = hair; g.beginPath(); g.arc(x, y - 3, 12.5, Math.PI, Math.PI * 2); g.fill();
    g.fillStyle = '#111';
    if (!blink) { g.fillRect(x - 5, y - 1, 2.5, 3); g.fillRect(x + 2.5, y - 1, 2.5, 3); }
    else { g.fillRect(x - 6, y, 4, 1.5); g.fillRect(x + 2, y, 4, 1.5); }
    g.fillStyle = '#fb7185'; g.fillRect(x - 8, y + 2, 3, 2); g.fillRect(x + 5, y + 2, 3, 2);
    if (wave) {
      g.strokeStyle = '#c68642'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + 12, y + 18); g.lineTo(x + 22, y + 6 + Math.sin(wave) * 6); g.stroke();
    }
  };
  const drawSteam = (x, baseY, count, phase) => {
    for (let i = 0; i < count; i++) {
      const f = ((t * 0.45 + i / count + phase) % 1);
      g.fillStyle = `rgba(255,255,255,${(1 - f) * 0.55})`;
      g.beginPath(); g.arc(x + Math.sin(f * 6 + i) * 6, baseY - f * 32, 3 + f * 5, 0, Math.PI * 2); g.fill();
    }
  };

  const draw = () => {
    if (!ctx.activeModal || sid !== modalSessionId || !cv.isConnected) { activeVignetteRaf = null; return; }
    t += 0.045;
    const blink = Math.sin(t * 0.9) > 0.96;
    g.clearRect(0, 0, W, H);

    if (kind === 'barber') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#0f172a');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Checkerboard floor
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#334155' : '#1e293b'; g.fillRect(i * 30, 96, 30, 26); }
      // Ornate gold mirror + reflection gleam
      g.fillStyle = '#b45309'; g.beginPath(); g.roundRect(108, 12, 264, 82, 8); g.fill();
      g.fillStyle = '#bae6fd'; g.fillRect(116, 18, 248, 70);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.moveTo(130, 18); g.lineTo(170, 18); g.lineTo(140, 88); g.lineTo(116, 88); g.closePath(); g.fill();
      // Dual Spinning Barber Poles!
      [34, 422].forEach(px => {
        g.fillStyle = '#f8fafc'; g.fillRect(px, 16, 22, 76);
        g.save(); g.beginPath(); g.rect(px, 16, 22, 76); g.clip();
        for (let sy = -24; sy < 110; sy += 16) {
          const oy = (sy + (t * 28) % 32);
          g.fillStyle = Math.floor(sy / 16) % 2 ? '#ef4444' : '#2563eb';
          g.beginPath(); g.moveTo(px, 16 + oy); g.lineTo(px + 22, 24 + oy); g.lineTo(px + 22, 31 + oy); g.lineTo(px, 23 + oy); g.closePath(); g.fill();
        }
        g.restore();
        g.fillStyle = '#cbd5e1'; g.fillRect(px - 2, 12, 26, 5); g.fillRect(px - 2, 91, 26, 5);
      });
      drawMiniNpc(240, 48, '#0f172a', '#111827', blink);
      // Animated Snipping Scissors & Falling Hair Strands
      const snip = Math.sin(t * 7) * 6;
      g.strokeStyle = '#e2e8f0'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(270 + snip, 40); g.lineTo(295 + snip, 32); g.moveTo(270 + snip, 40); g.lineTo(295 + snip, 46 + (snip > 0 ? 5 : 0)); g.stroke();
      g.fillStyle = '#1e293b';
      for (let i = 0; i < 8; i++) g.fillRect(218 + i * 7, 46 + ((t * 30 + i * 13) % 46), 3, 2);
      drawLampBeam(240);
      drawBanner('💈 KUYA JUN BARBERSHOP · FRESH TAPER FADE & BARBERS CUT!');
    } else if (kind === 'karinderya') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#451a03'); bg.addColorStop(1, '#78350f');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      drawLampBeam(120); drawLampBeam(360);
      drawMiniNpc(422, 54, '#f59e0b', '#292524', blink, t * 4);
      // Stainless turo-turo glass display with 4 steaming trays
      g.fillStyle = '#94a3b8'; g.fillRect(18, 66, 366, 54);
      g.fillStyle = 'rgba(186,230,253,0.18)'; g.fillRect(22, 42, 358, 30);
      const dishes = [['#7c2d12', 'ADOBO'], ['#ea580c', 'SINIGANG'], ['#f59e0b', 'SISIG'], ['#fef08a', 'LUGAW']];
      dishes.forEach(([col, nm], i) => {
        const tx = 28 + i * 88;
        g.fillStyle = '#e2e8f0'; g.beginPath(); g.roundRect(tx, 72, 78, 34, 4); g.fill();
        g.fillStyle = col; g.fillRect(tx + 5, 76, 68, 22);
        drawSteam(tx + 38, 70, 3, i * 0.25);
        g.fillStyle = '#fff'; g.font = 'bold 10px monospace'; g.fillText(nm, tx + 14, 117);
      });
      drawBanner('🍛 ALING BEBANG KARINDERYA · UNLI RICE & LUTONG BAHAY!');
    } else if (kind === 'panaderia') {
      g.fillStyle = '#3b1f14'; g.fillRect(0, 0, W, H);
      // Glowing Brick Pugon Oven on left
      g.fillStyle = '#9a3412'; g.beginPath(); g.roundRect(18, 20, 124, 96, 8); g.fill();
      const glow = 0.72 + Math.sin(t * 5) * 0.22;
      const fg = g.createRadialGradient(80, 84, 6, 80, 84, 52);
      fg.addColorStop(0, `rgba(254, 240, 138, ${glow})`); fg.addColorStop(0.55, `rgba(249, 115, 22, ${glow * 0.8})`); fg.addColorStop(1, 'rgba(124,45,18,0)');
      g.fillStyle = fg; g.beginPath(); g.arc(80, 84, 44, Math.PI, Math.PI * 2); g.fill();
      g.fillStyle = '#fde047'; g.fillRect(50, 74, 60, 14);
      drawSteam(80, 62, 4, 0.1);
      // Glass Bakery Shelf with Fresh Pandesal & Ensaymada
      g.fillStyle = '#78350f'; g.beginPath(); g.roundRect(160, 22, 300, 94, 8); g.fill();
      g.fillStyle = 'rgba(224,242,254,0.16)'; g.fillRect(168, 28, 284, 80);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 7; c++) {
          g.fillStyle = r === 0 ? '#d97706' : '#facc15';
          g.beginPath(); g.ellipse(194 + c * 39, 50 + r * 36, 14, 9, 0, 0, Math.PI * 2); g.fill();
          if (r === 1) { g.fillStyle = '#fef08a'; g.fillRect(186 + c * 39, 82, 16, 3); }
        }
      }
      drawBanner('🥖 ALING VICKY PANADERIA · MAINIT NA PANDESAL FROM PUGON!');
    } else if (kind === 'sarisari') {
      g.fillStyle = '#14532d'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0f172a'; g.fillRect(26, 14, 428, 96);
      const cols = ['#ef4444', '#38bdf8', '#facc15', '#22c55e', '#f472b6', '#fb923c', '#a855f7'];
      for (let i = 0; i < 14; i++) {
        const sway = Math.sin(t * 2.5 + i * 0.7) * 3.5;
        g.fillStyle = cols[i % 7]; g.beginPath(); g.roundRect(42 + i * 29 + sway, 18, 17, 28, 3); g.fill();
        g.fillStyle = cols[(i + 3) % 7]; g.beginPath(); g.roundRect(42 + i * 29 + sway * 1.3, 50, 17, 24, 3); g.fill();
      }
      drawMiniNpc(240, 72, '#facc15', '#374151', blink, t * 3.5);
      g.strokeStyle = '#94a3b8'; g.lineWidth = 3;
      for (let gx = 44; gx <= 436; gx += 36) { g.beginPath(); g.moveTo(gx, 14); g.lineTo(gx, 110); g.stroke(); }
      drawBanner('🏪 ALING NENA SARI-SARI · BAWAL UTANG, SUPLADO PUSA!');
    } else if (kind === 'comshop') {
      g.fillStyle = '#090d1a'; g.fillRect(0, 0, W, H);
      // Neon RGB ceiling strip
      const rgb = `hsl(${(t * 65) % 360}, 85%, 60%)`;
      g.fillStyle = rgb; g.fillRect(18, 8, 444, 4);
      for (let i = 0; i < 4; i++) {
        const px = 26 + i * 110;
        g.fillStyle = '#1e293b'; g.beginPath(); g.roundRect(px, 24, 92, 62, 6); g.fill();
        g.fillStyle = ['#38bdf8', '#4ade80', '#f43f5e', '#a855f7'][(i + Math.floor(t * 0.8)) % 4];
        g.fillRect(px + 6, 30, 80, 48);
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.fillRect(px + 12, 40, 32 + Math.sin(t * 5 + i) * 14, 4);
        g.fillRect(px + 12, 50, 52, 4);
        g.fillStyle = '#cbd5e1'; g.fillRect(px + 14, 94, 64, 12);
      }
      drawBanner('🖥️ TROPA PISO-NET 24H · HULOG PISO & ENCODING GIGS!', '#38bdf8');
    } else if (kind === 'perya') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1e1b4b'); bg.addColorStop(1, '#4c1d95');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Twinkling string lights
      const bCols = ['#fde047', '#f43f5e', '#38bdf8', '#4ade80', '#e879f9'];
      for (let i = 0; i < 15; i++) {
        g.fillStyle = bCols[(i + Math.floor(t * 3)) % 5];
        g.beginPath(); g.arc(20 + i * 31, 14 + Math.sin(i * 0.7) * 5, 4.5, 0, Math.PI * 2); g.fill();
      }
      // Spinning Ferris Wheel left
      g.save(); g.translate(92, 72); g.rotate(t * 0.7);
      g.strokeStyle = '#fde047'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 40, Math.sin(a) * 40); g.stroke();
        g.fillStyle = bCols[i % 5]; g.fillRect(Math.cos(a) * 40 - 6, Math.sin(a) * 40 - 5, 12, 10);
      }
      g.restore();
      // Center Striped Color Game Tent
      g.fillStyle = '#dc2626'; g.beginPath(); g.moveTo(192, 62); g.lineTo(240, 26); g.lineTo(288, 62); g.closePath(); g.fill();
      g.fillStyle = '#78350f'; g.fillRect(198, 84, 84, 34);
      [0, 1, 2, 3, 4, 5].forEach(ci => {
        g.fillStyle = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#ec4899', '#f8fafc'][ci];
        g.fillRect(204 + (ci % 3) * 24, 68 + Math.floor(ci / 3) * 14, 20, 11);
      });
      // Swinging Viking Ship right
      g.save(); g.translate(384, 34); g.rotate(Math.sin(t * 2.2) * 0.65);
      g.strokeStyle = '#facc15'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 54); g.stroke();
      g.fillStyle = '#92400e'; g.beginPath(); g.roundRect(-28, 48, 56, 18, 6); g.fill();
      g.fillStyle = '#ef4444'; g.fillRect(-30, 48, 60, 5);
      g.restore();
      drawBanner('🎡 GRAND OPEN-AIR BARANGAY PERYA · 4 RIDES & COLOR GAME!', '#f0abfc');
    } else if (kind === 'toda') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0284c7'); bg.addColorStop(0.65, '#bae6fd'); bg.addColorStop(0.66, '#334155'); bg.addColorStop(1, '#1e293b');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Scrolling road dashes
      g.fillStyle = '#fde047';
      for (let i = 0; i < 9; i++) g.fillRect(((i * 64 - t * 90) % 540 + 540) % 540 - 40, 106, 32, 5);
      // Animated Bouncing 3D-style Filipino TODA Tricycle!
      const bounce = Math.sin(t * 14) * 2;
      const tx = 165;
      g.fillStyle = '#15803d'; g.beginPath(); g.roundRect(tx, 34 + bounce, 140, 12, 4); g.fill();
      g.fillStyle = '#facc15'; g.beginPath(); g.roundRect(tx + 12, 62 + bounce, 118, 36, 8); g.fill();
      g.fillStyle = '#38bdf8'; g.fillRect(tx + 96, 46 + bounce, 26, 20);
      g.fillStyle = '#16a34a'; g.fillRect(tx + 24, 46 + bounce, 56, 18);
      g.fillStyle = '#111827';
      [tx + 34, tx + 112].forEach(wx => {
        g.beginPath(); g.arc(wx, 98, 16, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(wx, 98, 7, 0, Math.PI * 2); g.fill(); g.fillStyle = '#111827';
      });
      drawMiniNpc(tx + 52, 54 + bounce, '#16a34a', '#111827', blink);
      drawBanner('🛺 MALIGAYA TODA TERMINAL · DRIVE PASSENGERS FOR ₱95–₱180!', '#4ade80');
    } else if (kind === 'techshop') {
      g.fillStyle = '#090d1a'; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(56,189,248,0.22)'; g.lineWidth = 1;
      for (let x = 0; x < W; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      const hover = Math.sin(t * 3.5) * 6;
      // Glowing Smartwatch, ANC Headphones & Flying 4K Drone!
      g.fillStyle = '#1e293b'; g.beginPath(); g.roundRect(56, 34, 58, 70, 12); g.fill();
      g.fillStyle = '#38bdf8'; g.fillRect(64, 44, 42, 50);
      g.strokeStyle = '#facc15'; g.lineWidth = 6; g.beginPath(); g.arc(236, 70, 30, Math.PI, Math.PI * 2); g.stroke();
      g.fillStyle = '#38bdf8'; g.fillRect(198, 66, 16, 30); g.fillRect(258, 66, 16, 30);
      // Hovering Drone
      g.fillStyle = '#f8fafc'; g.beginPath(); g.roundRect(354, 56 + hover, 56, 18, 6); g.fill();
      g.fillStyle = '#ef4444'; g.beginPath(); g.arc(382, 65 + hover, 5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#38bdf8'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(336, 52 + hover); g.lineTo(364, 52 + hover); g.moveTo(400, 52 + hover); g.lineTo(428, 52 + hover); g.stroke();
      drawBanner('📱 GADJETHUB TECH & LIFESTYLE · SMARTWATCH, ANC & 4K DRONES!', '#38bdf8');
    } else if (kind === 'boutique') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#500724'); bg.addColorStop(1, '#831843');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      drawLampBeam(150, 'rgba(255,215,130,0.22)'); drawLampBeam(330, 'rgba(255,215,130,0.22)');
      // Velvet Display Busts with South Sea Pearls, Gold & Perfume
      [110, 240, 370].forEach((bx, bi) => {
        g.fillStyle = '#1e1b4b'; g.beginPath(); g.roundRect(bx - 36, 62, 72, 54, 8); g.fill();
        if (bi === 0) {
          for (let p = 0; p < 7; p++) {
            const a = 0.4 + (p / 6) * 2.3;
            g.fillStyle = '#fffbeb'; g.beginPath(); g.arc(bx + Math.cos(a) * 20, 68 + Math.sin(a) * 18, 4.5, 0, Math.PI * 2); g.fill();
          }
        } else if (bi === 1) {
          g.fillStyle = '#facc15'; g.beginPath(); g.arc(bx, 74, 15, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.arc(bx - 5, 69, 4, 0, Math.PI * 2); g.fill();
        } else {
          g.fillStyle = '#f472b6'; g.beginPath(); g.roundRect(bx - 16, 66, 32, 34, 6); g.fill();
          g.fillStyle = '#fde047'; g.fillRect(bx - 8, 54, 16, 12);
        }
        const sp = Math.abs(Math.sin(t * 4 + bi));
        g.fillStyle = `rgba(254,240,138,${sp})`; g.fillRect(bx + 18, 46, 6, 6);
      });
      drawBanner('💍 ALAHAS & PASALUBONG BOUTIQUE · PEARLS, GOLD & VIP GIFTS!', '#f9a8d4');
    } else if (kind === 'gym') {
      g.fillStyle = '#18181b'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#27272a'; g.fillRect(0, 96, W, 26);
      const lift = Math.abs(Math.sin(t * 3.8)) * 18;
      // Animated Barbell Pumping + Boxing Heavy Bag!
      g.fillStyle = '#cbd5e1'; g.fillRect(88, 62 - lift, 156, 7);
      g.fillStyle = '#ef4444'; g.fillRect(96, 44 - lift, 18, 42); g.fillRect(218, 44 - lift, 18, 42);
      g.fillStyle = '#facc15'; g.fillRect(118, 50 - lift, 12, 30); g.fillRect(202, 50 - lift, 12, 30);
      // Swinging Punching Bag
      g.save(); g.translate(362, 12); g.rotate(Math.sin(t * 3.5) * 0.22);
      g.strokeStyle = '#94a3b8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.stroke();
      g.fillStyle = '#dc2626'; g.beginPath(); g.roundRect(-22, 26, 44, 68, 12); g.fill();
      g.restore();
      drawBanner('🥊 BAKAL GYM & BOXING CLUB · HEAVY BAG RUSH & PROTEIN!', '#f87171');
    } else if (kind === 'hilot') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2e1065'); bg.addColorStop(1, '#4c1d95');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Bamboo wall slats & warm candle glow
      g.fillStyle = 'rgba(253, 224, 71, 0.10)';
      for (let x = 20; x < W; x += 48) g.fillRect(x, 0, 14, H);
      drawLampBeam(140, 'rgba(253,224,71,0.22)'); drawLampBeam(340, 'rgba(216,180,254,0.22)');
      // Swaying Banana Leaf Hilot Bed + Ventosa Glass Cups + Steaming Salabat Tea
      g.fillStyle = '#78350f'; g.beginPath(); g.roundRect(140, 74, 200, 38, 8); g.fill();
      g.fillStyle = '#15803d'; g.beginPath(); g.ellipse(240, 74, 86, 12, 0, 0, Math.PI * 2); g.fill();
      [196, 240, 284].forEach((vx, vi) => {
        const pulse = Math.sin(t * 2.5 + vi) * 1.5;
        g.fillStyle = 'rgba(254, 240, 138, 0.45)'; g.beginPath(); g.arc(vx, 64 + pulse, 11, Math.PI, 0); g.fill();
        g.strokeStyle = '#fde68a'; g.lineWidth = 2; g.stroke();
      });
      // Flickering Sampaguita Candles & Steaming Salabat
      [76, 404].forEach((cx, ci) => {
        g.fillStyle = '#fffbeb'; g.fillRect(cx - 8, 76, 16, 36);
        const flk = Math.sin(t * 9 + ci * 2) * 2.5;
        g.fillStyle = '#facc15'; g.beginPath(); g.ellipse(cx, 68 + flk * 0.3, 5, 9, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fb923c'; g.beginPath(); g.arc(cx, 71, 3.5, 0, Math.PI * 2); g.fill();
      });
      drawSteam(240, 56, 3, 0);
      drawBanner('💆 ATE LORNA PINOY HILOT & VENTOSA SPA · SALABAT & WELLNESS!', '#d8b4fe');
    } else if (kind === 'clawshop') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f0728'); bg.addColorStop(1, '#311058');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Glowing Neon Arcade Cabinet Frame
      g.strokeStyle = '#ec4899'; g.lineWidth = 4; g.strokeRect(110, 14, 260, 102);
      g.fillStyle = 'rgba(56, 189, 248, 0.14)'; g.fillRect(114, 18, 252, 94);
      // Animated Swinging Steel Claw moving left & right
      const clawX = 240 + Math.sin(t * 1.9) * 86;
      const dropY = 38 + Math.max(0, Math.sin(t * 2.6)) * 24;
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(clawX, 18); g.lineTo(clawX, dropY); g.stroke();
      g.strokeStyle = '#facc15'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(clawX - 14, dropY + 14); g.lineTo(clawX, dropY); g.lineTo(clawX + 14, dropY + 14); g.stroke();
      // Cute Colorful Plushies & Golden Prize Capsules on Cabinet Floor
      [['#f472b6', 148], ['#facc15', 196], ['#38bdf8', 244], ['#4ade80', 292], ['#fb923c', 334]].forEach(([col, px], pi) => {
        g.fillStyle = col; g.beginPath(); g.arc(px, 98, 14, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#0f172a'; g.fillRect(px - 5, 94, 3, 3); g.fillRect(px + 2, 94, 3, 3);
        if (pi === 1) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
      });
      // Blinking side arcade marquees
      for (let i = 0; i < 6; i++) {
        g.fillStyle = (Math.floor(t * 5) + i) % 2 === 0 ? '#fde047' : '#f472b6';
        g.beginPath(); g.arc(62, 26 + i * 16, 4.5, 0, Math.PI * 2); g.arc(418, 26 + i * 16, 4.5, 0, Math.PI * 2); g.fill();
      }
      drawBanner('🕹️ KANTO RETRO CLAW & ARCADE · WIN PLUSHIES & CASH CAPSULES!', '#f472b6');
    } else if (kind === 'musicshop') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#451a03'); bg.addColorStop(1, '#78350f');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      drawLampBeam(150, 'rgba(253,224,71,0.22)'); drawLampBeam(330, 'rgba(253,224,71,0.22)');
      // 3 Hanging Hand-Crafted Cebu Guitars & Bamboo Ukulele
      [[118, '#d97706', 1], [240, '#b45309', 1.12], [362, '#f59e0b', 0.85]].forEach(([gx, col, sc], gi) => {
        const sw = Math.sin(t * 2.2 + gi) * 0.05;
        g.save(); g.translate(gx, 22); g.rotate(sw); g.scale(sc, sc);
        g.fillStyle = '#451a03'; g.fillRect(-4, 0, 8, 42);
        g.fillStyle = col; g.beginPath(); g.ellipse(0, 56, 22, 26, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1c1917'; g.beginPath(); g.arc(0, 52, 8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#fde68a'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(-2, 4); g.lineTo(-2, 74); g.moveTo(2, 4); g.lineTo(2, 74); g.stroke();
        g.restore();
      });
      // Floating Golden OPM Musical Notes
      ['♪', '♫', '♪', '♬'].forEach((nt, ni) => {
        const ny = 96 - ((t * 28 + ni * 24) % 74);
        const nx = 64 + ni * 112 + Math.sin(t * 3 + ni) * 10;
        g.fillStyle = '#fde047'; g.font = 'bold 20px sans-serif'; g.fillText(nt, nx, ny);
      });
      drawBanner('🎸 MANG TONY OPM GUITAR & HARANA SHOP · SERENADE FOR TIPS!', '#fde047');
    } else if (kind === 'carwash') {
      g.fillStyle = '#0c4a6e'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1e293b'; g.fillRect(0, 96, W, 26);
      // Gleaming Sarao Jeepney with Soapy Suds
      g.fillStyle = '#e63946'; g.beginPath(); g.roundRect(92, 30, 260, 68, 8); g.fill();
      g.fillStyle = '#ffd166'; g.fillRect(92, 58, 260, 12);
      g.fillStyle = '#cbd5e1'; g.fillRect(352, 48, 38, 50);
      g.fillStyle = '#111827'; [146, 336].forEach(wx => { g.beginPath(); g.arc(wx, 98, 17, 0, Math.PI * 2); g.fill(); });
      for (let b = 0; b < 14; b++) {
        const bx = 80 + ((b * 28 + t * 38) % 320);
        const by = 24 + Math.sin(t * 3.5 + b) * 24 + 34;
        g.fillStyle = 'rgba(224,242,254,0.78)'; g.beginPath(); g.arc(bx, by, 5 + (b % 4) * 2, 0, Math.PI * 2); g.fill();
      }
      drawBanner('🚿 MANG RAMON CAR WASH & TURBO TUNING!', '#38bdf8');
    } else if (kind === 'halohalo') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3b0764'); bg.addColorStop(1, '#581c87');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      drawLampBeam(240, 'rgba(244,114,182,0.2)');
      for (let c = 0; c < 3; c++) {
        const cx = 86 + c * 130;
        g.fillStyle = 'rgba(224,242,254,0.85)'; g.beginPath(); g.roundRect(cx, 32, 56, 78, 8); g.fill();
        g.fillStyle = '#22c55e'; g.fillRect(cx + 6, 86, 44, 18);
        g.fillStyle = '#f472b6'; g.fillRect(cx + 6, 68, 44, 16);
        g.fillStyle = '#f8fafc'; g.fillRect(cx + 6, 48, 44, 18);
        g.fillStyle = '#a855f7'; g.beginPath(); g.arc(cx + 28, 42, 16, Math.PI, Math.PI * 2); g.fill();
        g.fillStyle = '#facc15'; g.beginPath(); g.ellipse(cx + 28, 30 + Math.sin(t * 4 + c) * 2, 16, 7, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.fillRect(cx + 42, 12 + Math.sin(t * 4 + c) * 3, 5, 34);
      }
      drawBanner('🍧 ALING CELIA SPECIAL HALO-HALO · UBE & LECHE FLAN!');
    } else if (kind === 'ihaw') {
      g.fillStyle = '#1c1917'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#44403c'; g.fillRect(36, 76, 408, 38);
      for (let i = 0; i < 20; i++) {
        g.fillStyle = Math.sin(t * 7 + i) > 0 ? '#f97316' : '#ef4444';
        g.beginPath(); g.arc(54 + i * 19, 90, 8, 0, Math.PI * 2); g.fill();
      }
      for (let s = 0; s < 7; s++) {
        const sx = 68 + s * 56;
        g.fillStyle = '#fef08a'; g.fillRect(sx, 50, 4, 34);
        g.fillStyle = s % 2 ? '#9a3412' : '#ea580c'; g.beginPath(); g.roundRect(sx - 9, 54, 22, 18, 4); g.fill();
        drawSteam(sx + 2, 50, 2, s * 0.2);
      }
      drawBanner('🔥 KUYA BOY IHAW-IHAW · ISAW, BBQ & KWEK-KWEK!');
    } else if (kind === 'palengke') {
      g.fillStyle = '#431407'; g.fillRect(0, 0, W, H);
      drawLampBeam(240);
      // Swinging Hanging Scale
      const sw = Math.sin(t * 2.4) * 7;
      g.fillStyle = '#fde047'; g.fillRect(238, 6, 4, 30); g.beginPath(); g.arc(240 + sw, 44, 14, 0, Math.PI); g.fill();
      [['#ef4444', 'KAMATIS'], ['#22c55e', 'PECHAY'], ['#facc15', 'MANGGA'], ['#38bdf8', 'BANGUS']].forEach(([col, nm], i) => {
        const x = 28 + i * 110;
        g.fillStyle = '#78350f'; g.beginPath(); g.roundRect(x, 68, 92, 42, 6); g.fill();
        g.fillStyle = col; g.beginPath(); g.roundRect(x + 8, 56, 76, 22, 6); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 11px monospace'; g.fillText(nm, x + 16, 102);
      });
      drawBanner('🧺 ALING TESSA PALENGKE · TAWAD & FARM PRODUCE MARKET!');
    } else if (kind === 'barangay') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1e3a8a'); bg.addColorStop(1, '#172554');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      for (let x = 0; x < 104; x += 4) {
        const wy = Math.sin(t * 4.5 + x * 0.12) * 3;
        g.fillStyle = '#0038a8'; g.fillRect(188 + x, 18 + wy, 4, 24);
        g.fillStyle = '#ce1126'; g.fillRect(188 + x, 42 + wy, 4, 24);
      }
      g.fillStyle = '#f8fafc'; g.beginPath(); g.moveTo(188, 18); g.lineTo(222, 42); g.lineTo(188, 66); g.closePath(); g.fill();
      g.fillStyle = '#facc15'; g.beginPath(); g.arc(198, 42, 6, 0, Math.PI * 2); g.fill();
      drawMiniNpc(118, 72, '#fef3c7', '#475569', blink, t * 3);
      g.fillStyle = '#78350f'; g.fillRect(72, 88, 336, 28);
      drawBanner('🏛️ BARANGAY MALIGAYA HALL · SERBISYO & MASTER PLAN!');
    } else if (kind === 'agrivet' || kind === 'petshop') {
      g.fillStyle = '#064e3b'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#78350f'; g.fillRect(0, 92, W, 30);
      const hop = Math.abs(Math.sin(t * 6)) * 8;
      [66, 120, 174].forEach((cx, i) => {
        g.fillStyle = '#fef08a'; g.beginPath(); g.arc(cx, 80 - (i % 2 ? hop : 0), 14, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#f97316'; g.fillRect(cx + 12, 78 - (i % 2 ? hop : 0), 7, 5);
      });
      g.fillStyle = '#f9a8d4'; g.beginPath(); g.roundRect(236, 56 - hop * 0.5, 68, 38, 12); g.fill();
      g.fillStyle = '#f472b6'; g.beginPath(); g.arc(306, 72 - hop * 0.5, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fde047'; g.fillRect(346, 46, 46, 48); g.fillStyle = '#fb923c'; g.fillRect(402, 52, 46, 42);
      drawBanner(kind === 'petshop' ? '🐾 MALIGAYA PET SHOP · BANTAY, MUNING & 3D HATS!' : '🐔 MANG ERNESTO AGRIVET · SISIW, BIIK, ITIK & FEEDS!');
    } else {
      // Rich Universal Illustrated Filipino Shop Interior for remaining venues (ukay, sanglaan, nursery, hardware, kakanin, buko, furniture, flowers, baitshop, balut, museum, labada, mall)
      const themeMap = {
        ukay:      ['#3b0764', '#6b21a8', '🧥 ALING LORNA UKAY-UKAY · BAGONG BUKAS NA BALES!'],
        sanglaan:  ['#1e1b4b', '#312e81', '🏦 MALIGAYA SANGLAAN & SAFE SAVINGS BANK!'],
        nursery:   ['#064e3b', '#15803d', '🌱 ALING ROSA BINHI · SEEDS, ORCHARD & FERTILIZER!'],
        hardware:  ['#27272a', '#7c2d12', '🔨 KUYA DANNY HARDWARE · FARM UPGRADES & SHOVEL!'],
        kakanin:   ['#3b0764', '#7e22ce', '🟣 LOLA CARING KAKANIN · BIBINGKA & KAPENG BARAKO!'],
        buko:      ['#065f46', '#15803d', '🥥 KUYA ELMER BUKO EXPRESS · FRESH MANGO SHAKE!'],
        furniture: ['#451a03', '#78350f', '🪑 MUEBLES NI MANG CESAR · HOME & YARD DECOR!'],
        flowers:   ['#831843', '#be185d', '💐 SAMPAGUITA & BULAKLAK GIFT CORNER!'],
        baitshop:  ['#0c4a6e', '#0284c7', '🎣 TATAY MARIO PAMINGWIT · RODS, BAIT & FISH MARKET!'],
        balut:     ['#0f172a', '#451a03', '🥚 BALUT! PENOY! CHICHARON SA GABI!'],
        museum:    ['#1e3a8a', '#0f172a', '🏛️ MALIGAYA NATURE & HERITAGE MUSEUM!'],
        labada:    ['#0c4a6e', '#0369a1', '💧 TUBIG & LABADA EXPRESS · FRESH WASH!'],
        mall:      ['#1e3a8a', '#0284c7', '🏬 MALIGAYA SUPERMALL · AIRCON SHOPPING & ARCADE!']
      };
      const [c1, c2, lbl] = themeMap[kind] || ['#1e293b', '#0f172a', '🏪 MALIGAYA CROSSING · WELCOME SUKI!'];
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, c1); bg.addColorStop(1, c2);
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      drawLampBeam(140); drawLampBeam(340);
      // Animated hanging items / shelf displays
      const pCols = ['#fde047', '#38bdf8', '#f472b6', '#4ade80', '#fb923c', '#a855f7'];
      for (let i = 0; i < 6; i++) {
        const sw = Math.sin(t * 2.8 + i) * 4;
        g.fillStyle = pCols[i];
        g.beginPath(); g.roundRect(42 + i * 68 + sw, 40 + (i % 2) * 8, 38, 44, 8); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(48 + i * 68 + sw, 46 + (i % 2) * 8, 12, 10);
      }
      drawMiniNpc(240, 74, '#fde047', '#1e293b', blink, t * 3.5);
      drawBanner(lbl);
    }

    activeVignetteRaf = requestAnimationFrame(draw);
  };
  draw();
}
