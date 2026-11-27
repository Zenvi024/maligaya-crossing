// =========================================================================
// MODAL LIFECYCLE MANAGER (ZERO LEAKED TIMERS/RAFS) + 2D PIXEL-ART VIGNETTES
// =========================================================================

import { ctx } from '../state.js';

let modalSessionId = 0;
let activeVignetteRaf = null;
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
  if (activeVignetteRaf !== null) {
    cancelAnimationFrame(activeVignetteRaf);
    activeVignetteRaf = null;
  }
  activeIntervals.forEach(id => clearInterval(id));
  activeIntervals.clear();
  activeTimeouts.forEach(id => clearTimeout(id));
  activeTimeouts.clear();
  window._rvHit = null;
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
// ANIMATED 2D PIXEL-ART INDOOR SHOP VIGNETTE ENGINE
// Supports: barber, karinderya, panaderia, sarisari, comshop, ukay,
//           palengke, sanglaan, barangay, ihaw, halohalo, carwash, petshop, labada
// =========================================================================

export function mountShopVignette(container, kind) {
  if (activeVignetteRaf !== null) {
    cancelAnimationFrame(activeVignetteRaf);
    activeVignetteRaf = null;
  }
  const sid = modalSessionId;
  const wrap = document.createElement('div');
  wrap.className = 'shop-vignette-wrap';
  const cv = document.createElement('canvas');
  cv.width = 320;
  cv.height = 96;
  wrap.appendChild(cv);
  container.prepend(wrap);
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  let t = 0;

  const draw = () => {
    if (!ctx.activeModal || sid !== modalSessionId || !cv.isConnected) {
      activeVignetteRaf = null;
      return;
    }
    t += 0.05;
    g.clearRect(0, 0, 320, 96);

    if (kind === 'barber') {
      g.fillStyle = '#1e293b'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#334155'; g.fillRect(0, 68, 320, 28);
      g.fillStyle = '#b45309'; g.fillRect(62, 6, 196, 66);
      g.fillStyle = '#bae6fd'; g.fillRect(68, 12, 184, 54);
      g.fillStyle = '#fff'; g.fillRect(18, 12, 18, 52);
      for (let y = 0; y < 52; y += 10) {
        const oy = (y + Math.floor(t * 20)) % 52;
        g.fillStyle = (y % 20 === 0) ? '#ef4444' : '#2563eb';
        g.fillRect(18, 12 + oy, 18, 4);
      }
      g.fillStyle = '#0f172a'; g.fillRect(142, 44, 36, 22);
      g.fillStyle = '#f8fafc'; g.fillRect(148, 44, 6, 22); g.fillRect(164, 44, 6, 22);
      g.fillStyle = '#c68642'; g.fillRect(148, 22, 24, 22);
      g.fillStyle = '#111827'; g.fillRect(146, 18, 28, 9);
      g.fillStyle = '#111'; g.fillRect(154, 31, 3, 3); g.fillRect(163, 31, 3, 3);
      const snip = Math.sin(t * 6) * 5;
      g.fillStyle = '#e2e8f0'; g.fillRect(176 + snip, 22, 14, 3); g.fillRect(176 + snip, 26 + (snip > 0 ? 3 : 0), 14, 3);
      g.fillStyle = '#1e293b';
      for (let i = 0; i < 5; i++) g.fillRect(140 + i * 9, 36 + ((Math.floor(t * 24 + i * 11)) % 28), 2, 2);
      g.fillStyle = '#ffd166'; g.font = 'bold 12px monospace'; g.fillText('KUYA JUN BARBERSHOP · FRESH GUPIT!', 44, 86);
    } else if (kind === 'karinderya') {
      g.fillStyle = '#451a03'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#78350f'; g.fillRect(0, 52, 320, 44);
      g.fillStyle = '#14532d'; g.fillRect(72, 6, 176, 20);
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('UNLI RICE · ADOBO · SINIGANG', 79, 20);
      const dishes = [['#7c2d12', 'ADOBO'], ['#ea580c', 'SINIGANG'], ['#f59e0b', 'SISIG'], ['#fef08a', 'LUGAW']];
      dishes.forEach(([col, nm], i) => {
        const tx = 20 + i * 74;
        g.fillStyle = '#cbd5e1'; g.fillRect(tx, 46, 62, 26);
        g.fillStyle = col; g.fillRect(tx + 5, 50, 52, 16);
        g.fillStyle = 'rgba(255,255,255,0.65)';
        for (let s = 0; s < 3; s++) {
          const sy = 44 - ((Math.floor(t * 18 + s * 9 + i * 5)) % 20);
          g.fillRect(tx + 14 + s * 14 + Math.sin(t * 3 + s) * 2, sy, 3, 5);
        }
        g.fillStyle = '#fff'; g.font = 'bold 10px monospace'; g.fillText(nm, tx + 8, 86);
      });
    } else if (kind === 'panaderia') {
      g.fillStyle = '#3b1f14'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#9a3412'; g.fillRect(14, 16, 76, 58);
      const glow = 0.6 + Math.sin(t * 5) * 0.3;
      g.fillStyle = `rgba(251,146,60,${glow})`; g.fillRect(26, 34, 52, 34);
      g.fillStyle = '#fde047'; g.fillRect(36, 48, 32, 16);
      g.fillStyle = '#78350f'; g.fillRect(108, 16, 196, 58);
      g.fillStyle = 'rgba(186,230,253,0.22)'; g.fillRect(112, 20, 188, 50);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 6; c++) {
          g.fillStyle = r === 0 ? '#d97706' : '#facc15';
          g.fillRect(122 + c * 28, 28 + r * 22, 18, 11);
        }
      }
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('MAINIT NA PANDESAL · FRESH FROM PUGON!', 28, 88);
    } else if (kind === 'sarisari') {
      g.fillStyle = '#14532d'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#0f172a'; g.fillRect(24, 10, 272, 62);
      const cols = ['#ef4444', '#38bdf8', '#facc15', '#22c55e', '#f472b6', '#fb923c'];
      for (let i = 0; i < 10; i++) {
        const sway = Math.sin(t * 2.5 + i) * 3;
        g.fillStyle = cols[i % 6];
        g.fillRect(36 + i * 25 + sway, 12, 12, 24);
        g.fillStyle = cols[(i + 2) % 6];
        g.fillRect(36 + i * 25 + sway * 1.3, 38, 12, 18);
      }
      g.fillStyle = '#64748b';
      for (let gx = 40; gx <= 280; gx += 30) g.fillRect(gx, 10, 3, 62);
      g.fillStyle = '#ffd166'; g.font = 'bold 11px monospace'; g.fillText('ALING NENA SARI-SARI · BAWAL UTANG!', 40, 88);
    } else if (kind === 'comshop') {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, 320, 96);
      for (let i = 0; i < 4; i++) {
        const px = 22 + i * 74;
        g.fillStyle = '#334155'; g.fillRect(px, 18, 56, 38);
        g.fillStyle = ['#38bdf8', '#4ade80', '#f43f5e', '#a855f7'][(i + Math.floor(t)) % 4];
        g.fillRect(px + 4, 22, 48, 30);
        g.fillStyle = '#cbd5e1'; g.fillRect(px + 8, 62, 40, 8);
      }
      g.fillStyle = '#38bdf8'; g.font = 'bold 11px monospace'; g.fillText('TROPA PISO-NET 24H · HULOG PISO!', 52, 88);
    } else if (kind === 'ukay') {
      g.fillStyle = '#3b0764'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#cbd5e1'; g.fillRect(18, 22, 284, 4);
      const uCols = ['#ef4444','#38bdf8','#facc15','#34d399','#f472b6','#fb923c','#a855f7'];
      for (let i = 0; i < 7; i++) {
        const sw = Math.sin(t * 2.6 + i) * 3;
        g.fillStyle = uCols[i]; g.fillRect(30 + i * 38 + sw, 28, 26, 36);
        g.fillStyle = '#f8fafc'; g.fillRect(38 + i * 38 + sw, 26, 10, 4);
      }
      g.fillStyle = '#ffd166'; g.font = 'bold 11px monospace'; g.fillText('ALING LORNA UKAY-UKAY · BAGONG BUKAS!', 34, 88);
    } else if (kind === 'palengke') {
      g.fillStyle = '#431407'; g.fillRect(0, 0, 320, 96);
      const sw = Math.sin(t * 2.4) * 5;
      g.fillStyle = '#ffd166'; g.fillRect(158, 4, 4, 24); g.fillRect(142 + sw, 28, 36, 10);
      [['#ef4444','KAMATIS'],['#22c55e','PECHAY'],['#facc15','MANGGA'],['#38bdf8','BANGUS']].forEach(([col, nm], i) => {
        const x = 18 + i * 74;
        g.fillStyle = '#78350f'; g.fillRect(x, 48, 62, 26);
        g.fillStyle = col; g.fillRect(x + 6, 44, 50, 14);
        g.fillStyle = '#fff'; g.font = 'bold 10px monospace'; g.fillText(nm, x + 8, 88);
      });
    } else if (kind === 'sanglaan') {
      g.fillStyle = '#1e1b4b'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#0f172a'; g.fillRect(40, 10, 240, 60);
      for (let i = 0; i < 5; i++) { g.fillStyle = '#ffd166'; g.fillRect(62 + i * 42, 46 - (i % 2) * 8, 26, 20); }
      g.fillStyle = '#94a3b8'; for (let x = 52; x <= 268; x += 24) g.fillRect(x, 10, 3, 60);
      g.fillStyle = '#ffd166'; g.font = 'bold 11px monospace'; g.fillText('MALIGAYA SANGLAAN · SAFE & TRUSTED', 42, 88);
    } else if (kind === 'barangay') {
      g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, 320, 96);
      for (let x = 0; x < 64; x += 4) {
        const wy = Math.sin(t * 4 + x * 0.15) * 2;
        g.fillStyle = '#0038a8'; g.fillRect(128 + x, 14 + wy, 4, 16);
        g.fillStyle = '#ce1126'; g.fillRect(128 + x, 30 + wy, 4, 16);
      }
      g.fillStyle = '#78350f'; g.fillRect(54, 56, 212, 18);
      g.fillStyle = '#ffd166'; g.font = 'bold 11px monospace'; g.fillText('BARANGAY MALIGAYA HALL · SERBISYO!', 44, 88);
    } else if (kind === 'ihaw') {
      g.fillStyle = '#1c1917'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#44403c'; g.fillRect(24, 48, 272, 26);
      for (let i = 0; i < 16; i++) {
        g.fillStyle = Math.sin(t * 6 + i) > 0 ? '#f97316' : '#ef4444';
        g.fillRect(34 + i * 16, 56, 12, 10);
      }
      for (let s = 0; s < 6; s++) {
        const sx = 46 + s * 42;
        g.fillStyle = '#fef08a'; g.fillRect(sx, 36, 3, 22);
        g.fillStyle = s % 2 ? '#9a3412' : '#f97316'; g.fillRect(sx - 5, 38, 13, 12);
        const sy = 34 - ((Math.floor(t * 22 + s * 7)) % 24);
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(sx + Math.sin(t * 4 + s) * 3, sy, 4, 6);
      }
      g.fillStyle = '#ffd166'; g.font = 'bold 11px monospace'; g.fillText('KUYA BOY IHAW-IHAW · ISAW & KWEK-KWEK!', 30, 88);
    } else if (kind === 'halohalo') {
      g.fillStyle = '#3b0764'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#581c87'; g.fillRect(0, 62, 320, 34);
      for (let c = 0; c < 3; c++) {
        const cx = 66 + c * 82;
        g.fillStyle = '#e0f2fe'; g.fillRect(cx, 24, 34, 42);
        g.fillStyle = '#a855f7'; g.fillRect(cx + 4, 28, 26, 10);
        g.fillStyle = '#fde047'; g.fillRect(cx + 8, 20, 18, 8);
        g.fillStyle = '#f472b6'; g.fillRect(cx + 4, 42, 26, 8);
        g.fillStyle = '#22c55e'; g.fillRect(cx + 4, 52, 26, 10);
        const sp = Math.sin(t * 5 + c) * 2;
        g.fillStyle = '#fff'; g.fillRect(cx + 15, 10 + sp, 4, 16);
      }
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('ALING CELIA SPECIAL HALO-HALO!', 56, 88);
    } else if (kind === 'petshop') {
      g.fillStyle = '#064e3b'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#065f46'; g.fillRect(0, 64, 320, 32);
      const bob = Math.abs(Math.sin(t * 5)) * 4;
      // Bantay the Aspin & Muning the Cat
      g.fillStyle = '#d4a373'; g.fillRect(88, 42 - bob, 32, 20); g.fillRect(114, 32 - bob, 16, 16);
      g.fillStyle = '#ef4444'; g.fillRect(112, 46 - bob, 10, 5);
      g.fillStyle = '#f97316'; g.fillRect(190, 46 - bob * 0.7, 24, 16); g.fillRect(184, 36 - bob * 0.7, 14, 14);
      g.fillStyle = '#f472b6'; g.fillRect(156, 22 - Math.sin(t * 4) * 3, 8, 8);
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('MALIGAYA PET SHOP · BANTAY & MUNING!', 42, 88);
    } else if (kind === 'labada') {
      g.fillStyle = '#0c4a6e'; g.fillRect(0, 0, 320, 96);
      for (let i = 0; i < 3; i++) {
        const wx = 34 + i * 94;
        g.fillStyle = '#f8fafc'; g.fillRect(wx, 14, 62, 56);
        g.fillStyle = '#38bdf8'; g.beginPath(); g.arc(wx + 31, 46, 18, 0, Math.PI * 2); g.fill();
        const a = t * 6 + i;
        g.fillStyle = '#fff'; g.fillRect(wx + 28 + Math.cos(a) * 9, 43 + Math.sin(a) * 9, 6, 6);
      }
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('TUBIG & LABADA EXPRESS · FRESH WASH!', 42, 88);
    } else if (kind === 'carwash') {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#e63946'; g.fillRect(66, 26, 178, 42);
      g.fillStyle = '#ffd166'; g.fillRect(66, 44, 178, 8);
      g.fillStyle = '#cbd5e1'; g.fillRect(244, 38, 24, 30);
      for (let b = 0; b < 8; b++) {
        const bx = 56 + ((b * 34 + Math.floor(t * 24)) % 200);
        const by = 24 + Math.sin(t * 4 + b) * 14 + 14;
        g.fillStyle = 'rgba(186,230,253,0.85)';
        g.fillRect(bx, by, 7, 7);
      }
      g.fillStyle = '#38bdf8'; g.font = 'bold 11px monospace'; g.fillText('MANG RAMON CAR WASH & VULCANIZING!', 44, 88);
    } else if (kind === 'agrivet') {
      g.fillStyle = '#14532d'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#78350f'; g.fillRect(0, 62, 320, 34);
      const hop = Math.abs(Math.sin(t * 6)) * 5;
      // Sisiw chicks + cute pink piglet + feed sacks
      [48, 86, 124].forEach((cx, i) => {
        g.fillStyle = '#fef08a'; g.fillRect(cx, 46 - (i % 2 ? hop : 0), 18, 16);
        g.fillStyle = '#f97316'; g.fillRect(cx + 16, 50 - (i % 2 ? hop : 0), 5, 4);
      });
      g.fillStyle = '#f9a8d4'; g.fillRect(172, 36 - hop * 0.5, 44, 26); g.fillRect(212, 42 - hop * 0.5, 10, 12);
      g.fillStyle = '#fde047'; g.fillRect(246, 28, 28, 34); g.fillStyle = '#fb923c'; g.fillRect(278, 32, 26, 30);
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('MANG ERNESTO AGRIVET · SISIW & BIIK!', 38, 88);
    } else if (kind === 'nursery') {
      g.fillStyle = '#064e3b'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#15803d'; g.fillRect(0, 64, 320, 32);
      const sw = Math.sin(t * 3) * 3;
      const cols = ['#ef4444', '#facc15', '#ec4899', '#a855f7', '#4ade80'];
      cols.forEach((c, i) => {
        const px = 26 + i * 58;
        g.fillStyle = '#9a3412'; g.fillRect(px, 46, 26, 18);
        g.fillStyle = '#22c55e'; g.fillRect(px + 9 + sw * 0.3, 30, 8, 18);
        g.fillStyle = c; g.fillRect(px + 3 + sw * 0.5, 18, 20, 16);
      });
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('ALING ROSA BINHI & PLANT NURSERY!', 48, 88);
    } else if (kind === 'hardware') {
      g.fillStyle = '#27272a'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#7c2d12'; g.fillRect(0, 64, 320, 32);
      g.fillStyle = '#ca8a04'; for (let i = 0; i < 4; i++) g.fillRect(26, 20 + i * 10, 90, 7);
      const hm = Math.sin(t * 8) * 10;
      g.fillStyle = '#94a3b8'; g.fillRect(154, 24 + hm * 0.4, 34, 14);
      g.fillStyle = '#b45309'; g.fillRect(167, 36 + hm * 0.4, 8, 28);
      g.fillStyle = '#38bdf8'; g.fillRect(222, 22, 68, 40);
      g.fillStyle = '#fff'; g.font = 'bold 9px monospace'; g.fillText('BLUEPRINT', 230, 46);
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('KUYA DANNY HARDWARE · FARM UPGRADES!', 36, 88);
    } else if (kind === 'kakanin') {
      g.fillStyle = '#3b0764'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#581c87'; g.fillRect(0, 62, 320, 34);
      // Bibingka, Puto Bumbong & steaming Barako Coffee
      g.fillStyle = '#15803d'; g.fillRect(36, 48, 56, 14); g.fillStyle = '#facc15'; g.fillRect(44, 36, 40, 14);
      g.fillStyle = '#a855f7'; g.fillRect(126, 40, 56, 18); g.fillStyle = '#f8fafc'; g.fillRect(132, 34, 44, 6);
      g.fillStyle = '#78350f'; g.fillRect(222, 34, 32, 28);
      for (let s = 0; s < 3; s++) {
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.fillRect(228 + s * 8, 12 + ((24 - Math.floor(t * 14 + s * 6)) % 20), 4, 8);
      }
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('LOLA CARING KAKANIN & KAPENG BARAKO!', 36, 88);
    } else if (kind === 'buko') {
      g.fillStyle = '#065f46'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#14532d'; g.fillRect(0, 64, 320, 32);
      [54, 108, 162].forEach((bx, bi) => {
        g.fillStyle = '#65a30d'; g.beginPath(); g.arc(bx, 48, 18, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ecfccb'; g.fillRect(bx - 6, 32, 12, 6);
        g.fillStyle = bi % 2 ? '#ef4444' : '#facc15'; g.fillRect(bx + 2, 16 + Math.sin(t * 4 + bi) * 2, 4, 20);
      });
      g.fillStyle = '#facc15'; g.fillRect(228, 26, 36, 38); g.fillStyle = '#fff'; g.fillRect(232, 22, 28, 8);
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('KUYA ELMER FRESH BUKO & MANGO SHAKE!', 36, 88);
    } else if (kind === 'furniture') {
      g.fillStyle = '#451a03'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#78350f'; g.fillRect(0, 62, 320, 34);
      g.fillStyle = '#ca8a04'; g.fillRect(34, 42, 74, 18); g.fillRect(40, 58, 8, 12); g.fillRect(94, 58, 8, 12);
      const glow = 0.65 + Math.sin(t * 5) * 0.3;
      g.fillStyle = `rgba(254,240,138,${glow})`; g.fillRect(156, 20, 24, 24);
      g.fillStyle = '#92400e'; g.fillRect(166, 44, 4, 22);
      g.fillStyle = '#38bdf8'; g.fillRect(222, 44, 62, 18); g.fillStyle = '#f97316'; g.fillRect(244 + Math.sin(t * 3) * 12, 49, 12, 6);
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('MUEBLES NI MANG CESAR · YARD DECOR!', 40, 88);
    } else if (kind === 'flowers') {
      g.fillStyle = '#831843'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#500724'; g.fillRect(0, 64, 320, 32);
      const sw = Math.sin(t * 4) * 3;
      for (let i = 0; i < 6; i++) {
        const fx = 28 + i * 48;
        g.fillStyle = i % 2 ? '#f8fafc' : '#f43f5e';
        g.beginPath(); g.arc(fx, 36 + (i % 2 ? sw : -sw), 14, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fde047'; g.fillRect(fx - 3, 33 + (i % 2 ? sw : -sw), 6, 6);
      }
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('SAMPAGUITA & BULAKLAK GIFT CORNER!', 42, 88);
    } else if (kind === 'baitshop') {
      g.fillStyle = '#0c4a6e'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#0284c7'; g.fillRect(0, 52, 320, 44);
      const fx = 30 + ((Math.floor(t * 38)) % 260);
      g.fillStyle = '#facc15'; g.fillRect(fx, 62 + Math.sin(t * 5) * 4, 26, 12);
      g.fillStyle = '#ca8a04'; g.fillRect(42, 16, 140, 5);
      g.fillStyle = '#ef4444'; g.fillRect(178, 46 + Math.sin(t * 6) * 4, 8, 8);
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('TATAY MARIO PAMINGWIT & BAIT HUT!', 48, 88);
    } else if (kind === 'balut') {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#451a03'; g.fillRect(62, 38, 196, 36);
      g.fillStyle = '#fef08a'; g.beginPath(); g.arc(160, 22, 10 + Math.sin(t * 6) * 2, 0, Math.PI * 2); g.fill();
      for (let e = 0; e < 5; e++) { g.fillStyle = '#f8fafc'; g.fillRect(86 + e * 32, 30, 14, 18); }
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('BALUT! PENOY! CHICHARON SA GABI!', 50, 88);
    } else if (kind === 'museum') {
      g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, 320, 96);
      g.fillStyle = '#0284c7'; g.fillRect(22, 18, 84, 48);
      g.fillStyle = '#facc15'; g.fillRect(46 + Math.sin(t * 3) * 18, 36, 18, 10);
      g.fillStyle = '#14532d'; g.fillRect(214, 18, 84, 48);
      g.fillStyle = '#fb923c'; g.fillRect(246, 30 + Math.sin(t * 5) * 8, 14, 10);
      g.fillStyle = '#ffd166'; g.fillRect(138, 34, 44, 34);
      g.fillStyle = '#fde047'; g.font = 'bold 11px monospace'; g.fillText('MALIGAYA NATURE MUSEUM & GALLERY!', 46, 88);
    }

    activeVignetteRaf = requestAnimationFrame(draw);
  };
  draw();
}
