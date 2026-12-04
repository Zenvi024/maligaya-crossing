// =========================================================================
// MALIGAYA CROSSING - PHILIPPINES SIMULATOR — MAIN ENTRY & GAME LOOP
// =========================================================================

import {
  TOWN_MIN_X, TOWN_MAX_X, TOWN_MIN_Z, TOWN_MAX_Z,
  DIFFICULTIES, LOCATIONS, MALL_STALLS, BAHAY_SPOTS, CAMPUS_SPOTS,
  CBD_SPOTS, BAGUIO_SPOTS, CHURCH_SPOTS, FARM_SPOTS, MUSEUM_SPOTS,
  CREEK_FISH_SPOTS, INTERIOR_CAM_BOUNDS, TODA_STOPS
} from './data.js';
import { createAudioSystem } from './audio.js';
import {
  ctx, clamp, defaultState, saveGame, loadFromSlot, getSlotMeta, loadGfxPrefs,
  restoreMissingFromIDB, unlockAch, gainXP, resetPlayerAccessories
} from './state.js';
import { createWorld } from './world/town.js';
import { createHudSystem } from './ui/hud.js';
import { attachModalsAndInteractions } from './ui/modals.js';
import { createMinigames } from './minigames/index.js';
import { updateWindUniforms } from './vfx/windShader.js';
import {
  getRiverWaterDepth, getRiverCenterZ, getBridgeSurfaceY, getRiverClearance, getRoadSpatialIndex
} from './world/riverMath.js';
import { updateAmbientTownRoutines } from './world/ambientRoutines.js';

let lastTime = 0;
let rafId = null;
let fpsTexAcc = 0;
let fpsHudAcc = 0;
let fpsMmAcc = 0;
let blinkTimer = 3.0;
let chatEmoteTimer = 5.0;
let emoteTimer = 0;
let fiestaFwTimer = 4;
let starTimer = 5;
let lampNearestTimer = 0;
let vehRoll = 0;
let vehPitch = 0;
let prevPlayerSpd = 0;
let prevPlayerYaw = 0;
let puddleWetness = 0;
let riverWarnTimer = 0;
let lampFade = 0;
let stormBlend = 0;
let typhoonBlend = 0;
let brownoutBlend = 0;
let postBloomSmooth = 0.20;
let postGodRaySmooth = 0.0;
let postWarmthSmooth = 0.0;
let postThreshSmooth = 0.84;
const _tmpColA = new THREE.Color();
const _tmpColB = new THREE.Color();
const _tmpColC = new THREE.Color();

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Continuous 24-Hour Tropical Lighting Keyframes (Dawn -> Noon -> Golden Hour -> Coral Dusk -> Indigo Night!)
const _ATMO_KEYS = [
  { h: 0.0,  fog: 0x0b1224, sun: 0x6384c8, sunI: 0.14, hemiI: 0.20, ambI: 0.10, rim: 0x60a5fa, rimI: 0.26, wDeep: 0x08203e, wShal: 0x1d4e89, wSpec: 0x93c5fd },
  { h: 4.8,  fog: 0x16223a, sun: 0x7c97cf, sunI: 0.20, hemiI: 0.24, ambI: 0.11, rim: 0x818cf8, rimI: 0.28, wDeep: 0x0c2748, wShal: 0x22568f, wSpec: 0xc4b5fd },
  { h: 5.9,  fog: 0xe89b72, sun: 0xffa85c, sunI: 0.68, hemiI: 0.38, ambI: 0.14, rim: 0xfdba74, rimI: 0.42, wDeep: 0x19395d, wShal: 0x3686b8, wSpec: 0xfdba74 },
  { h: 7.0,  fog: 0xf7cfa0, sun: 0xffd599, sunI: 0.94, hemiI: 0.48, ambI: 0.15, rim: 0xfde68a, rimI: 0.34, wDeep: 0x0e5684, wShal: 0x38bdf8, wSpec: 0xfef08a },
  { h: 8.6,  fog: 0x9ccbf5, sun: 0xfff3d4, sunI: 1.06, hemiI: 0.54, ambI: 0.15, rim: 0xfff3c4, rimI: 0.28, wDeep: 0x0369a1, wShal: 0x38bdf8, wSpec: 0xfef08a },
  { h: 15.0, fog: 0x93c5fd, sun: 0xfff1c9, sunI: 1.06, hemiI: 0.54, ambI: 0.15, rim: 0xfff3c4, rimI: 0.28, wDeep: 0x0369a1, wShal: 0x38bdf8, wSpec: 0xfef08a },
  { h: 16.4, fog: 0xdab294, sun: 0xffba73, sunI: 0.98, hemiI: 0.46, ambI: 0.15, rim: 0xfdba74, rimI: 0.42, wDeep: 0x14456c, wShal: 0x1fa3d4, wSpec: 0xfdba74 },
  { h: 17.5, fog: 0xd97343, sun: 0xff8b47, sunI: 0.84, hemiI: 0.38, ambI: 0.14, rim: 0xfb923c, rimI: 0.48, wDeep: 0x1e3a5f, wShal: 0x0ea5e9, wSpec: 0xfb923c },
  { h: 18.4, fog: 0x623b4f, sun: 0xd96b5c, sunI: 0.42, hemiI: 0.28, ambI: 0.12, rim: 0x9d74c8, rimI: 0.36, wDeep: 0x132c4c, wShal: 0x1b5e94, wSpec: 0xfda4af },
  { h: 19.5, fog: 0x121c33, sun: 0x6a89cc, sunI: 0.16, hemiI: 0.21, ambI: 0.10, rim: 0x60a5fa, rimI: 0.28, wDeep: 0x08203e, wShal: 0x1d4e89, wSpec: 0xbae6fd },
  { h: 24.0, fog: 0x0b1224, sun: 0x6384c8, sunI: 0.14, hemiI: 0.20, ambI: 0.10, rim: 0x60a5fa, rimI: 0.26, wDeep: 0x08203e, wShal: 0x1d4e89, wSpec: 0x93c5fd }
];

function sampleAtmoKey(h) {
  const hr = ((h % 24) + 24) % 24;
  let k0 = _ATMO_KEYS[0], k1 = _ATMO_KEYS[_ATMO_KEYS.length - 1];
  for (let i = 0; i < _ATMO_KEYS.length - 1; i++) {
    if (hr >= _ATMO_KEYS[i].h && hr <= _ATMO_KEYS[i + 1].h) { k0 = _ATMO_KEYS[i]; k1 = _ATMO_KEYS[i + 1]; break; }
  }
  const t = smoothstep(k0.h, k1.h, hr);
  return { k0, k1, t };
}

function angleDiff(target, current) {
  let d = (target - current + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

function clearAllKeys() {
  ctx.keys.left = false;
  ctx.keys.right = false;
  ctx.keys.forward = false;
  ctx.keys.back = false;
  ctx.keys.jump = false;
  ctx.keys.rotL = false;
  ctx.keys.rotR = false;
  ctx.joyVec.x = 0;
  ctx.joyVec.y = 0;
  const knob = document.getElementById('joy-knob');
  if (knob) knob.style.transform = 'translate(0px, 0px)';
  document.querySelectorAll('.ctrl-btn.pressed').forEach(el => el.classList.remove('pressed'));
}

function resolveCollisions(p, list) {
  const rad = 0.65;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (p.x + rad > c.minX && p.x - rad < c.maxX && p.z + rad > c.minZ && p.z - rad < c.maxZ) {
      const dxL = Math.abs((p.x + rad) - c.minX);
      const dxR = Math.abs(c.maxX - (p.x - rad));
      const dzT = Math.abs((p.z + rad) - c.minZ);
      const dzB = Math.abs(c.maxZ - (p.z - rad));
      const m = Math.min(dxL, dxR, dzT, dzB);
      if (m === dxL) p.x = c.minX - rad;
      else if (m === dxR) p.x = c.maxX + rad;
      else if (m === dzT) p.z = c.minZ - rad;
      else p.z = c.maxZ + rad;
    }
  }
}

function animateLimbs(mesh, phase, moving, riding = false) {
  const lb = mesh.userData.limbs;
  if (!lb) return;
  const br = mesh.userData.bodyRoot;
  const tr = mesh.userData.torso;
  if (riding) {
    lb.legL.rotation.x = -0.85; lb.legR.rotation.x = -0.85;
    if (lb.legL.userData.knee) lb.legL.userData.knee.rotation.x = 0.72;
    if (lb.legR.userData.knee) lb.legR.userData.knee.rotation.x = 0.72;
    lb.armL.rotation.x = -0.78; lb.armR.rotation.x = -0.78;
    if (lb.armL.userData.elbow) lb.armL.userData.elbow.rotation.x = -0.35;
    if (lb.armR.userData.elbow) lb.armR.userData.elbow.rotation.x = -0.35;
    if (br) br.position.y = 0;
    if (tr) tr.rotation.z = 0;
    return;
  }
  const sw = moving ? Math.sin(phase) * 0.65 : 0;
  lb.legL.rotation.x = sw;
  lb.legR.rotation.x = -sw;
  if (lb.legL.userData.knee) lb.legL.userData.knee.rotation.x = moving ? Math.max(0, -sw) * 0.85 : 0;
  if (lb.legR.userData.knee) lb.legR.userData.knee.rotation.x = moving ? Math.max(0, sw) * 0.85 : 0;
  lb.armL.rotation.x = -sw * 0.78;
  lb.armR.rotation.x = sw * 0.78;
  if (lb.armL.userData.elbow) lb.armL.userData.elbow.rotation.x = moving ? -0.22 - Math.max(0, sw) * 0.55 : -0.10;
  if (lb.armR.userData.elbow) lb.armR.userData.elbow.rotation.x = moving ? -0.22 - Math.max(0, -sw) * 0.55 : -0.10;
  if (br) br.position.y = moving ? Math.abs(Math.sin(phase)) * 0.09 : Math.sin(performance.now() * 0.003) * 0.02;
  if (tr) tr.rotation.z = moving ? Math.sin(phase) * 0.06 : 0;
}

// Smooth ray-vs-AABB camera pull-in inside interiors so camera NEVER clips behind walls!
function computeSafeInteriorCamPos(px, py, pz, desiredX, desiredY, desiredZ, bounds, outVec) {
  const dx = desiredX - px;
  const dz = desiredZ - pz;
  let tMax = 1.0;

  if (dx > 0.001) tMax = Math.min(tMax, (bounds.maxX - px) / dx);
  else if (dx < -0.001) tMax = Math.min(tMax, (bounds.minX - px) / dx);

  if (dz > 0.001) tMax = Math.min(tMax, (bounds.maxZ - pz) / dz);
  else if (dz < -0.001) tMax = Math.min(tMax, (bounds.minZ - pz) / dz);

  tMax = clamp(tMax, 0.28, 1.0);
  const safeX = clamp(px + dx * tMax, bounds.minX, bounds.maxX);
  const safeZ = clamp(pz + dz * tMax, bounds.minZ, bounds.maxZ);
  // Gently adjust height when pulled close to a wall for clean framing
  const safeY = clamp(py + (desiredY - py) * (0.55 + 0.45 * tMax), 2.4, bounds.maxY);
  outVec.set(safeX, safeY, safeZ);
}

function update(dt) {
  const g = ctx.game;
  const w = ctx.world;
  const ui = ctx.ui;
  const keys = ctx.keys;
  const tNow = performance.now() * 0.001;

  if (w.barberPoleMesh) w.barberPoleMesh.rotation.y += dt * 3.0;
  if (w.parolMesh) {
    w.parolMesh.rotation.y += dt * (g.berMonths ? 2.8 : 0.8);
    const sc = 1 + Math.sin(tNow * (g.berMonths ? 7 : 3)) * 0.14;
    w.parolMesh.scale.set(sc, sc, sc);
  }

  // Throttled Dynamic CanvasTextures (~10 FPS)
  fpsTexAcc += dt;
  if (fpsTexAcc >= 0.10) {
    const tStep = fpsTexAcc;
    fpsTexAcc = 0;
    if (w.ledCtx && w.ledTex && g.sceneMode === 'town') {
      w.ledScrollX = (w.ledScrollX + tStep * 55) % 420;
      w.ledCtx.fillStyle = '#090d1e'; w.ledCtx.fillRect(0, 0, 256, 36);
      w.ledCtx.fillStyle = '#38bdf8'; w.ledCtx.font = 'bold 20px VT323, monospace';
      w.ledCtx.fillText('★ MALIGAYA SUPERMALL · AIRCON 24/7 · BIDA-BEE · ARCADE ★', 256 - w.ledScrollX, 24);
      w.ledTex.needsUpdate = true;
    }
    if (w.vidCtx && w.vidTex && g.sceneMode === 'town') {
      w.vidCtx.fillStyle = '#0f172a'; w.vidCtx.fillRect(0, 0, 64, 48);
      for (let b = 0; b < 8; b++) {
        const bh = 8 + Math.abs(Math.sin(tNow * 6 + b * 0.9)) * 32;
        w.vidCtx.fillStyle = b % 2 ? '#f06595' : '#38d9a9';
        w.vidCtx.fillRect(4 + b * 7, 44 - bh, 5, bh);
      }
      w.vidTex.needsUpdate = true;
    }
    if (g.sceneMode === 'cbd' && w.cbdTickerCtx && w.cbdTickerTex) {
      w.cbdTickerX = (w.cbdTickerX + tStep * 60) % 440;
      w.cbdTickerCtx.fillStyle = '#090d1e'; w.cbdTickerCtx.fillRect(0, 0, 256, 36);
      w.cbdTickerCtx.fillStyle = '#4ade80'; w.cbdTickerCtx.font = 'bold 20px VT323, monospace';
      w.cbdTickerCtx.fillText('▲ PSEi +2.4% · BPO NIGHT SHIFT HIRING · RECTO REVIEW · MAKATI CBD ★', 256 - w.cbdTickerX, 24);
      w.cbdTickerTex.needsUpdate = true;
    }
  }

  // Photo Mode Free Orbit, Zoom & Live Sun-Scrubbing
  if (ctx.photoMode) {
    if (keys.rotL) g.camAngle -= dt * 1.8;
    if (keys.rotR) g.camAngle += dt * 1.8;
    if (keys.forward) ctx.photoDist = clamp(ctx.photoDist - dt * 12, 6, 38);
    if (keys.back) ctx.photoDist = clamp(ctx.photoDist + dt * 12, 6, 38);
    if (g.sceneMode === 'town' || g.sceneMode === 'baguio') {
      const ph = g.timeMin / 60;
      w.updateSkyDome(ph, g.sceneMode === 'baguio' ? 'sunny' : g.weather);
      const sAng = ((ph - 6) / 13) * Math.PI;
      w.sunLight.position.set(g.player.x + Math.cos(sAng) * 35, Math.max(10, Math.sin(sAng) * 45), g.player.z + 20);
      w.sunMesh.visible = g.sceneMode === 'town' && ph >= 6.0 && ph < 18.2;
      w.sunMesh.position.set(g.player.x - Math.cos(sAng) * 65, Math.sin(sAng) * 48 + 4, -58);
      if (w.sunHaloSprite) { w.sunHaloSprite.visible = w.sunMesh.visible; w.sunHaloSprite.position.copy(w.sunMesh.position); }
    }
    const p0 = g.player;
    const rawX = p0.x + Math.sin(g.camAngle) * ctx.photoDist;
    const rawY = p0.y + ctx.photoDist * 0.52;
    const rawZ = p0.z + Math.cos(g.camAngle) * ctx.photoDist;
    const bounds = INTERIOR_CAM_BOUNDS[g.sceneMode];
    if (bounds) {
      computeSafeInteriorCamPos(p0.x, p0.y, p0.z, rawX, rawY, rawZ, bounds, w.tmpCamVec);
      w.camera.position.copy(w.tmpCamVec);
    } else {
      w.camera.position.set(rawX, rawY, rawZ);
    }
    w.camera.lookAt(p0.x, p0.y + 1.8, p0.z);
    return;
  }

  // Ambient world motion (always alive even on title flyover, Town, Farm & Baguio!)
  updateWindUniforms(tNow, g.weather, g.sceneMode);
  if (w.homeFanBlades) w.homeFanBlades.rotation.z += dt * (g.weather === 'brownout' && !g.homeReno.aircon ? 0.2 : 12.0);
  w.cloudMeshes.forEach(c => { c.mesh.position.x += c.speed * dt; if (c.mesh.position.x > 115) c.mesh.position.x = -115; });

  w.jeepMeshes.forEach(j => {
    j.mesh.position.x += j.dir * j.speed * dt;
    if (j.mesh.position.x > 125) j.mesh.position.x = -125;
    if (j.mesh.position.x < -125) j.mesh.position.x = 125;
    if (j.mesh.userData.wheels) j.mesh.userData.wheels.forEach(wh => { wh.rotation.z -= j.speed * dt * 1.9; });
    if (ctx.gfxSettings.vfx && g.sceneMode === 'town' && Math.random() < dt * 4.5) {
      w.particles.spawnExhaust(j.mesh.position.x - j.dir * 3.5, 0.55, j.mesh.position.z, 0.28, 0x94a3b8, 0.65);
    }
  });
  w.trikeMeshes.forEach(t => {
    t.mesh.position.x += t.dir * t.speed * dt;
    if (t.mesh.position.x > 125) t.mesh.position.x = -125;
    if (t.mesh.position.x < -125) t.mesh.position.x = 125;
    if (t.mesh.userData.wheels) t.mesh.userData.wheels.forEach(wh => { wh.rotation.z -= t.speed * dt * 2.3; });
    if (ctx.gfxSettings.vfx && g.sceneMode === 'town' && Math.random() < dt * 3.2) {
      w.particles.spawnExhaust(t.mesh.position.x - t.dir * 1.2, 0.42, t.mesh.position.z - 0.65, 0.20, 0xcbd5e1, 0.5);
    }
  });

  w.rooftopFans.forEach(f => { f.rotation.y += dt * 9.5; });
  w.campusFans.forEach(f => { f.rotation.y += dt * 5.2; });
  if (g.sceneMode === 'mall') {
    w.escalatorSteps.forEach(es => {
      const f = (es.baseF + tNow * 0.25) % 1;
      es.mesh.position.set(-14.5, 0.4 + f * 5.6, -10.5 - f * 6.0);
    });
    w.mallFountainDrops.forEach(dr => {
      const p = (tNow * 1.6 + dr.userData.phase) % 1, r = p * 1.9;
      dr.position.set(Math.cos(dr.userData.ang) * r, 1.85 + Math.sin(p * Math.PI) * 1.0 - p * 1.3, Math.sin(dr.userData.ang) * r);
    });
  }
  if (g.sceneMode === 'church') {
    w.churchVotiveFlames.forEach((fl, i) => { const sc = 0.85 + Math.sin(tNow * 12 + i * 1.7) * 0.22; fl.scale.set(sc, sc * 1.2, sc); });
  }
  if (g.sceneMode === 'cbd') {
    const bOn = Math.floor(tNow * 2) % 2 === 0;
    w.cbdBeacons.forEach(bc => { bc.visible = bOn; });
  }
  if (g.sceneMode === 'baguio') {
    const bh = g.timeMin / 60;
    const bNight = bh >= 18.0 || bh < 6.0;
    const bDusk  = bh >= 16.5 && bh < 18.5;
    if (w.burnhamLakeMesh) {
      w.burnhamLakeMesh.material.color.setHex(bNight ? 0x0c4a6e : (Math.sin(tNow * 2.2) > 0 ? 0x0284c7 : 0x0ea5e9));
    }
    w.swanBoats.forEach(sb => {
      sb.ang += dt * sb.speed;
      const cz = sb.cz !== undefined ? sb.cz : -6;
      sb.mesh.position.set(Math.cos(sb.ang) * sb.rad, 0.08 + Math.sin(tNow * 3 + sb.ang) * 0.04, cz + Math.sin(sb.ang) * sb.rad);
      sb.mesh.rotation.y = -sb.ang;
    });
    w.baguioMist.forEach(ms => {
      ms.mesh.position.x += ms.speed * dt;
      if (ms.mesh.position.x > 74) ms.mesh.position.x = -74;
    });
    // Animated White Baguio Taxis looping around Burnham Scenic Loop (x = ±22, z = -28..24)
    if (w.baguioTaxis) {
      w.baguioTaxis.forEach(tx => {
        tx.t = (tx.t + dt * tx.speed) % 1;
        const t = tx.t;
        if (t < 0.25) {
          const f = t / 0.25;
          tx.mesh.position.set(22, 0, 24 - f * 52);
          tx.mesh.rotation.y = Math.PI;
        } else if (t < 0.5) {
          const f = (t - 0.25) / 0.25;
          tx.mesh.position.set(22 - f * 44, 0, -28);
          tx.mesh.rotation.y = -Math.PI / 2;
        } else if (t < 0.75) {
          const f = (t - 0.5) / 0.25;
          tx.mesh.position.set(-22, 0, -28 + f * 52);
          tx.mesh.rotation.y = 0;
        } else {
          const f = (t - 0.75) / 0.25;
          tx.mesh.position.set(-22 + f * 44, 0, 24);
          tx.mesh.rotation.y = Math.PI / 2;
        }
      });
    }
    // Wright Park Ponies gentle trot & graze
    if (w.baguioPonies) {
      w.baguioPonies.forEach(pn => {
        pn.mesh.position.x = pn.baseX + Math.sin(tNow * 0.8 + pn.phase) * 1.4;
        pn.mesh.position.y = Math.abs(Math.sin(tNow * 4.5 + pn.phase)) * 0.08;
        pn.mesh.rotation.y = Math.cos(tNow * 0.8 + pn.phase) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      });
    }
    // Strolling Sweater-Clad Baguio Tourists
    if (w.baguioTourists) {
      w.baguioTourists.forEach(tr => {
        const s = Math.sin(tNow * 0.45 + tr.phase);
        const c = Math.cos(tNow * 0.45 + tr.phase);
        if (tr.path === 'h') {
          tr.mesh.position.x = tr.bx + s * tr.r;
          tr.mesh.rotation.y = c >= 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          tr.mesh.position.z = tr.bz + s * tr.r;
          tr.mesh.rotation.y = c >= 0 ? 0 : Math.PI;
        }
        animateLimbs(tr.mesh, tNow * 6.5 + tr.phase, true);
      });
    }
    // Twinkling Mountain Village Lights, Starry Cordillera Sky & Warm Baguio Streetlamps!
    if (w.baguioStars) {
      w.baguioStars.visible = bNight || bDusk;
      w.baguioStars.rotation.y += dt * 0.005;
    }
    if (w.baguioCityLightGroup) {
      w.baguioCityLightGroup.visible = true;
      const tw = (bNight || bDusk) ? (1.0 + Math.sin(tNow * 3.8) * 0.04) : 0.78;
      w.baguioCityLightGroup.scale.set(1, tw, 1);
    }
    if (w.baguioLampGlows) {
      const lScale = (bNight || bDusk) ? (1.15 + Math.sin(tNow * 5) * 0.08) : 0.65;
      w.baguioLampGlows.forEach(lg => lg.scale.setScalar(lScale));
    }
    if (w.baguioNightLights) {
      w.baguioNightLights.forEach(nl => { nl.intensity = bNight ? 1.25 : (bDusk ? 0.85 : 0.32); });
    }
    // Dynamic Cordillera Sky, Fog & Pine Sun!
    w.updateSkyDome(bh, 'sunny');
    w.skyDome.position.set(g.player.x, 0, g.player.z);
    w.skyDome.visible = true;
    const sunAng = ((bh - 6) / 13) * Math.PI;
    w.sunLight.position.set(g.player.x + Math.cos(sunAng) * 40, Math.max(12, Math.sin(sunAng) * 50), g.player.z + 25);
    w.sunLight.target.position.set(g.player.x, 0, g.player.z);
    w.sunLight.intensity = bNight ? 0.22 : (bDusk ? 0.78 : 1.02);
    w.sunLight.color.setHex(bNight ? 0x6384c8 : (bDusk ? 0xff9f68 : 0xfff7ed));
    w.hemiLight.intensity = bNight ? 0.22 : (bDusk ? 0.42 : 0.58);
    w.ambientLight.intensity = bNight ? 0.14 : 0.22;
    const bagFog = bNight ? 0x0b132b : (bDusk ? 0x5c3758 : 0x93c5fd);
    w.scene.background.setHex(bagFog);
    if (w.scene.fog) w.scene.fog.color.setHex(bagFog);
  }
  if (g.sceneMode === 'farm') {
    if (w.farmSprinklers) w.farmSprinklers.forEach(sp => { sp.rotation.y += dt * 4.5; });
    if (w.farmPlotMeshes) {
      for (let i = 0; i < w.farmPlotMeshes.length; i++) {
        const pm = w.farmPlotMeshes[i];
        if (pm.readyStar && pm.readyStar.visible) {
          pm.readyStar.rotation.y += dt * 2.6;
          pm.readyStar.position.y = 1.65 + Math.sin(tNow * 4 + pm.idx) * 0.14;
        }
      }
    }
    if (w.farmAnimalMeshes) {
      for (let i = 0; i < w.farmAnimalMeshes.length; i++) {
        const an = w.farmAnimalMeshes[i];
        an.ang += dt * an.speed;
        const nx = an.cx + Math.cos(an.ang) * an.rad;
        const nz = an.cz + Math.sin(an.ang) * an.rad;
        const bob = an.type === 'itik' ? (0.08 + Math.sin(tNow * 3.5 + i) * 0.04) : Math.abs(Math.sin(tNow * (an.type === 'manok' ? 8 : 4.5) + i)) * 0.07;
        an.mesh.position.set(nx, bob, nz);
        an.mesh.rotation.y = -an.ang;
      }
    }
    // Kuya Enteng Farm Helper cheerful idle sway + Farm Companion Mode pets!
    if (w.kuyaEntengMesh && w.farmStructureGroups && w.farmStructureGroups.helper && w.farmStructureGroups.helper.visible) {
      w.kuyaEntengMesh.rotation.y = Math.sin(tNow * 0.9) * 0.55;
      if (w.kuyaEntengMesh.userData.limbs) w.kuyaEntengMesh.userData.limbs.armR.rotation.x = -0.5 + Math.sin(tNow * 3.5) * 0.25;
    }
    if (w.farmBantay && w.farmBantay.visible) {
      const tx = g.player.x - 1.9, tz = g.player.z + 1.4;
      const dx = tx - w.farmBantay.position.x, dz = tz - w.farmBantay.position.z, d = Math.hypot(dx, dz);
      if (d > 1.1) {
        w.farmBantay.position.x += (dx / d) * Math.min(d, 8.5 * dt);
        w.farmBantay.position.z += (dz / d) * Math.min(d, 8.5 * dt);
        w.farmBantay.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
      }
      if (w.farmBantayTail) w.farmBantayTail.rotation.z = Math.sin(tNow * 14) * 0.45;
    }
    if (w.farmMuning && w.farmMuning.visible) {
      const tx = g.player.x + 1.8, tz = g.player.z + 1.5;
      const dx = tx - w.farmMuning.position.x, dz = tz - w.farmMuning.position.z, d = Math.hypot(dx, dz);
      if (d > 1.1) {
        w.farmMuning.position.x += (dx / d) * Math.min(d, 8.2 * dt);
        w.farmMuning.position.z += (dz / d) * Math.min(d, 8.2 * dt);
        w.farmMuning.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
      }
      w.farmMuning.position.y = Math.abs(Math.sin(tNow * 8)) * 0.08;
    }
  }
  if (g.sceneMode === 'museum') {
    if (w.museumFishMeshes) {
      w.museumFishMeshes.forEach(fm => {
        if (!fm.mesh.visible) return;
        fm.mesh.position.z = fm.baseZ + Math.sin(tNow * 1.15 + fm.phase) * 1.35;
        fm.mesh.rotation.y = Math.cos(tNow * 1.15 + fm.phase) >= 0 ? 0 : Math.PI;
      });
    }
    if (w.museumBugMeshes) {
      w.museumBugMeshes.forEach(bm => {
        if (!bm.mesh.visible) return;
        bm.mesh.position.y = bm.baseY + Math.sin(tNow * 4.5 + bm.phase) * 0.34;
        bm.mesh.rotation.y += dt * 2.0;
      });
    }
    if (w.museumCropMeshes) {
      w.museumCropMeshes.forEach(cm => { if (cm.mesh.visible) cm.mesh.rotation.y += dt * 1.15; });
    }
    if (w.museumArtMeshes) {
      w.museumArtMeshes.forEach(am => { if (am.mesh.visible) am.mesh.rotation.y += dt * 0.95; });
    }
  }
  // Glowing Star-Crack Dig Spot Sparkle Animation (Town, Farm & Grand Baguio!)
  if (w.digSpotMeshes) {
    for (let i = 0; i < w.digSpotMeshes.length; i++) {
      const ds = w.digSpotMeshes[i];
      if (ds.scene === g.sceneMode && ds.mesh.visible && ds.spark) {
        ds.spark.rotation.y += dt * 2.8;
        ds.spark.position.y = 0.68 + Math.sin(tNow * 4.5 + i) * 0.14;
      }
    }
  }

  // Living character breathing & eye blinks
  blinkTimer -= dt;
  const isBlinking = blinkTimer <= 0.14;
  if (blinkTimer <= 0) blinkTimer = 2.6 + Math.random() * 2.8;
  for (let i = 0; i < w.livingPersons.length; i++) {
    const lp = w.livingPersons[i];
    if (lp.userData.eyes) lp.userData.eyes.forEach(e => { e.scale.y = isBlinking ? 0.12 : 1.0; });
    if (lp.userData.torso) lp.userData.torso.position.y = 1.18 + Math.sin(tNow * 2.4 + i) * 0.018;
  }

  if (g.sceneMode === 'town') {
    [w.maritesMesh, ...w.sittingNPCs].forEach(npc => {
      if (!npc || !npc.userData.head) return;
      const d = Math.hypot(g.player.x - npc.position.x, g.player.z - npc.position.z);
      if (d < 7.5) {
        const targetYaw = Math.atan2(g.player.x - npc.position.x, g.player.z - npc.position.z) - npc.rotation.y;
        const clamped = clamp(Math.atan2(Math.sin(targetYaw), Math.cos(targetYaw)), -0.85, 0.85);
        npc.userData.head.rotation.y += (clamped - npc.userData.head.rotation.y) * Math.min(1, dt * 6);
      } else npc.userData.head.rotation.y *= 0.92;
    });

    chatEmoteTimer -= dt;
    if (chatEmoteTimer <= 0 && w.sittingNPCs.length && g.started && !g.paused) {
      chatEmoteTimer = 7.5 + Math.random() * 5;
      const sn = w.sittingNPCs[Math.floor(Math.random() * w.sittingNPCs.length)];
      const icons = ['☕', '💬', '🎵', '😄', '🌴'];
      ui.addPopup3D(sn.position.x, 2.5, sn.position.z, icons[Math.floor(Math.random() * icons.length)], '#fde047');
    }

    // Pooled Running Water Splashes & Sprint Dust
    if (g.started && !g.paused && Math.hypot(g.player.vx, g.player.vz) > 4.5 && g.player.onGround && ctx.gfxSettings.vfx && Math.random() < dt * 11) {
      const wet = g.weather === 'rain' || g.weather === 'typhoon';
      w.particles.spawnWaterSplash(g.player.x + (Math.random() - 0.5) * 0.4, 0.18, g.player.z + (Math.random() - 0.5) * 0.4, wet);
    }

    // Pooled Warm Steam Wisps & Drifting Acacia Leaves
    if (ctx.gfxSettings.vfx && Math.random() < dt * 5.5) {
      const srcs = [[-47, 1.6, -19.2], [-16, 1.4, -18.0], [g.taho.x, 1.6, g.taho.z]];
      const [sx, sy, sz] = srcs[Math.floor(Math.random() * srcs.length)];
      w.particles.spawnSteam(sx + (Math.random() - 0.5) * 0.6, sy, sz + (Math.random() - 0.5) * 0.6);
    }
    if (ctx.gfxSettings.vfx && g.weather === 'sunny' && Math.random() < dt * 2.2) {
      w.particles.spawnLeaf((Math.random() - 0.5) * 24, 7.5 + Math.random() * 2, 10 + (Math.random() - 0.5) * 14);
    }

    // Pooled Tire Dust
    if (g.started && !g.paused && g.riding && Math.hypot(g.player.vx, g.player.vz) > 4 && ctx.gfxSettings.vfx && Math.random() < dt * 12) {
      w.particles.spawnTireDust(g.player.x, 0.22, g.player.z);
    }

    if (w.roosterMesh) {
      w.roosterMesh.position.x = -59 + Math.sin(tNow * 0.7) * 2.6;
      w.roosterMesh.rotation.y = Math.cos(tNow * 0.7) >= 0 ? 0 : Math.PI;
      w.roosterMesh.position.y = Math.abs(Math.sin(tNow * 6)) * 0.08;
    }
    if (w.creekDragonflies) {
      w.creekDragonflies.forEach(df => {
        df.mesh.position.set(df.homeX + Math.sin(tNow * 1.4 + df.phase) * 3.8, 0.95 + Math.sin(tNow * 5 + df.phase) * 0.28, 51.5 + Math.cos(tNow * 1.9 + df.phase) * 1.8);
        df.mesh.rotation.y = Math.cos(tNow * 1.4 + df.phase) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      });
    }
    if (w.loobanHens) {
      w.loobanHens.forEach(hn => {
        hn.mesh.position.x = hn.homeX + Math.sin(tNow * 0.65 + hn.phase) * 1.8;
        hn.mesh.position.z = hn.homeZ + Math.cos(tNow * 0.55 + hn.phase) * 1.2;
        hn.mesh.position.y = Math.abs(Math.sin(tNow * 6.5 + hn.phase)) * 0.06;
        hn.mesh.rotation.y = Math.cos(tNow * 0.65 + hn.phase) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      });
    }
    if (w.livingActionNpcs) {
      w.livingActionNpcs.forEach(ln => {
        const sw = Math.sin(tNow * 3.4 + ln.phase);
        if (ln.mesh.userData.limbs) ln.mesh.userData.limbs.armR.rotation.x = -0.65 + sw * 0.35;
        if (ln.prop) ln.prop.rotation.z = sw * 0.22;
      });
    }
    // Update GPU Wind-Swaying Vertex Shaders (Palm fronds, Banana leaves, Sampayan clothes, Banderitas & Baguio Pines!)
    updateWindUniforms(tNow, g.weather, g.sceneMode);
    w.sittingNPCs.forEach((n, i) => { if (n.userData.limbs) n.userData.limbs.armR.rotation.x = -0.5 + Math.sin(tNow * 2.6 + i) * 0.16; });

    // Traffic Lights & Sky Planes
    const tlPhase = tNow % 12;
    w.trafficLights.forEach(tl => {
      tl.gM.color.setHex(tlPhase < 6.0 ? 0x22c55e : 0x052e16);
      tl.yM.color.setHex(tlPhase >= 6.0 && tlPhase < 7.8 ? 0xfacc15 : 0x422006);
      tl.rM.color.setHex(tlPhase >= 7.8 ? 0xef4444 : 0x450a0a);
    });
    const strobeOn = Math.floor(tNow * 2.5) % 2 === 0;
    w.skyPlanes.forEach(pl => {
      pl.mesh.position.x += pl.dir * pl.speed * dt;
      if (pl.mesh.position.x > 135) pl.mesh.position.x = -135;
      if (pl.mesh.position.x < -135) pl.mesh.position.x = 135;
      pl.stL.visible = strobeOn; pl.stR.visible = strobeOn;
    });

    w.fountainDrops.forEach(dr => {
      const p = (tNow * 1.8 + dr.userData.phase) % 1, r = p * 2.1;
      dr.position.set(Math.cos(dr.userData.ang) * r, 2.6 + Math.sin(p * Math.PI) * 1.1 - p * 1.8, 10 + Math.sin(dr.userData.ang) * r);
    });
    g.collectibles.forEach(c => { if (!c.collected && c.mesh) { c.mesh.rotation.y += dt * 2.4; c.mesh.position.y = c.y + Math.sin(tNow * 3 + c.id) * 0.14; } });
    w.crowdNPCs.forEach(n => {
      n.phase += dt * 8; n.mesh.position.x += n.dir * n.speed * dt;
      if (n.mesh.position.x > n.maxX) n.dir = -1;
      if (n.mesh.position.x < n.minX) n.dir = 1;
      n.mesh.rotation.y = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      animateLimbs(n.mesh, n.phase, true);
    });
    // Animate 28 Extra Living NPCs strolling curved boulevards, East Rotonda & West Paseo!
    if (w.splineWalkers && w.splineWalkers.length) {
      for (let wi = 0; wi < w.splineWalkers.length; wi++) {
        const sw = w.splineWalkers[wi];
        sw.phase += dt * 7.6;
        if (sw.orbit) {
          sw.orbit.ang += sw.orbit.dir * sw.orbit.angSpd * dt;
          const ox = sw.orbit.cx + Math.cos(sw.orbit.ang) * sw.orbit.rad;
          const oz = sw.orbit.cz + Math.sin(sw.orbit.ang) * sw.orbit.rad;
          sw.mesh.position.set(ox, 0, oz);
          sw.mesh.rotation.y = Math.atan2(-Math.sin(sw.orbit.ang) * sw.orbit.dir, Math.cos(sw.orbit.ang) * sw.orbit.dir);
        } else if (sw.curve) {
          sw.t = clamp(sw.t + sw.dir * (sw.speed ?? sw.spd ?? 0.04) * dt, 0.04, 0.96);
          if (sw.t >= 0.96) sw.dir = -1;
          if (sw.t <= 0.04) sw.dir = 1;
          const pt = sw.curve.getPoint(sw.t);
          const tan = sw.curve.getTangent(sw.t);
          const nx = -tan.z, nz = tan.x;
          const nl = Math.hypot(nx, nz) || 1;
          const sOff = sw.sideOff ?? sw.sideOffset ?? 0;
          const wx = pt.x + (nx / nl) * sOff;
          const wz = pt.z + (nz / nl) * sOff;
          sw.mesh.position.set(wx, getBridgeSurfaceY(wx, wz), wz);
          sw.mesh.rotation.y = Math.atan2(tan.x * sw.dir, tan.z * sw.dir);
        }
        animateLimbs(sw.mesh, sw.phase, true);
      }
    }
    if (w.riverBangkas && w.riverBangkas.length) {
      for (let bi = 0; bi < w.riverBangkas.length; bi++) {
        const bk = w.riverBangkas[bi];
        bk.mesh.position.y = 0.16 + Math.sin(tNow * 2.2 + bk.phase) * 0.05;
        bk.mesh.rotation.z = Math.sin(tNow * 1.8 + bk.phase) * 0.045;
      }
    }
    // Live Curved-Road & East Rotonda Traffic (Sarao Jeepneys, TODA Tricycles & Sedans!)
    if (w.expansionTraffic && w.expansionTraffic.length) {
      const hrNow = g.timeMin / 60;
      const beamOn = (hrNow >= 17.5 || hrNow < 6.2 || g.weather === 'rain' || g.weather === 'typhoon');
      for (let ti = 0; ti < w.expansionTraffic.length; ti++) {
        const tv = w.expansionTraffic[ti];
        if (tv.orbit) {
          tv.orbit.ang += tv.orbit.spd * dt;
          const ox = tv.orbit.cx + Math.cos(tv.orbit.ang) * tv.orbit.rad;
          const oz = tv.orbit.cz + Math.sin(tv.orbit.ang) * tv.orbit.rad;
          tv.mesh.position.set(ox, 0.08, oz);
          tv.mesh.rotation.y = -tv.orbit.ang;
        } else if (tv.curve) {
          tv.t += tv.dir * tv.spd * dt;
          if (tv.t > 0.96) { tv.t = 0.96; tv.dir = -1; }
          if (tv.t < 0.04) { tv.t = 0.04; tv.dir = 1; }
          const pt = tv.curve.getPoint(tv.t);
          const tan = tv.curve.getTangent(tv.t);
          const nx = -tan.z, nz = tan.x;
          const nl = Math.hypot(nx, nz) || 1;
          const laneOff = tv.lane * tv.dir;
          const vx = pt.x + (nx / nl) * laneOff;
          const vz = pt.z + (nz / nl) * laneOff;
          tv.mesh.position.set(vx, Math.max(0.08, getBridgeSurfaceY(vx, vz)), vz);
          tv.mesh.rotation.y = Math.atan2(tan.x * tv.dir, tan.z * tv.dir);
        }
        if (tv.mesh.userData.wheels) {
          for (let wi = 0; wi < tv.mesh.userData.wheels.length; wi++) tv.mesh.userData.wheels[wi].rotation.x += dt * 7.5;
        }
        if (tv.mesh.userData.beam) tv.mesh.userData.beam.visible = beamOn;
      }
    }
    // 24-Hour Living Barangay Routines (Dawn Sweepers, School Kids, Sorbetes Cart, Sunset Zumba, Evening Karaoke & Night Tanods!)
    updateAmbientTownRoutines(
      w, g, dt, tNow,
      () => {
        if (ctx.AudioSys && ctx.AudioSys.sfxAngelus) ctx.AudioSys.sfxAngelus();
        if (ui && ui.addToast) ui.addToast('🔔 6:00 PM Orasyon — Simbahan ng San Isidro bells ring across Barangay Maligaya!', 'gold');
      },
      (sx, sz) => {
        if (ctx.AudioSys && ctx.AudioSys.sfxSorbetesBell) ctx.AudioSys.sfxSorbetesBell();
        if (ui && ui.addPopup3D) ui.addPopup3D(sx, 3.4, sz, '🍦 Ting-ting! Sorbetes!', '#fde047');
      }
    );
    if (w.lrtTrainGroup) { w.lrtTrainGroup.position.x += dt * 24; if (w.lrtTrainGroup.position.x > 235) w.lrtTrainGroup.position.x = -245; }
    const windMult = g.weather === 'typhoon' ? 2.6 : (g.weather === 'rain' ? 1.6 : 1.0);
    w.swayPalms.forEach((cr, i) => { cr.rotation.z = Math.sin(tNow * 1.6 * windMult + i) * 0.045 * windMult; });
    if (w.flagBannerGroup) w.flagBannerGroup.rotation.y = Math.sin(tNow * 3.2 * windMult) * 0.22 * windMult;
    w.mayaBirds.forEach(b => {
      const d = Math.hypot(g.player.x - b.mesh.position.x, g.player.z - b.mesh.position.z);
      if (d < 4.5) b.flyY = Math.min(4.5, b.flyY + dt * 7);
      else b.flyY = Math.max(0, b.flyY - dt * 2.5);
      b.mesh.position.y = 0.22 + b.flyY + (b.flyY > 0.1 ? Math.sin(tNow * 18 + b.phase) * 0.2 : Math.abs(Math.sin(tNow * 4 + b.phase)) * 0.12);
    });
    if (w.ferrisWheelMesh) {
      w.ferrisWheelMesh.rotation.z += dt * 0.45;
      if (w.ferrisGondolas) {
        for (let gi = 0; gi < w.ferrisGondolas.length; gi++) w.ferrisGondolas[gi].rotation.z = -w.ferrisWheelMesh.rotation.z;
      }
    }
    if (w.peryaCarouselMesh) {
      w.peryaCarouselMesh.rotation.y += dt * 0.95;
      if (w.peryaCarouselHorses) {
        for (let hi = 0; hi < w.peryaCarouselHorses.length; hi++) {
          const h = w.peryaCarouselHorses[hi];
          h.mesh.position.y = 1.45 + Math.sin(tNow * 3.8 + h.phase) * 0.32;
        }
      }
    }
    if (w.peryaVikingMesh) w.peryaVikingMesh.rotation.z = Math.sin(tNow * 1.85) * 0.78;
    if (w.peryaOctopusMesh) {
      w.peryaOctopusMesh.rotation.y -= dt * 1.15;
      if (w.peryaOctopusArms) {
        for (let oi = 0; oi < w.peryaOctopusArms.length; oi++) {
          const a = w.peryaOctopusArms[oi];
          a.mesh.rotation.z = 0.14 + Math.sin(tNow * 3.0 + a.phase) * 0.28;
        }
      }
    }
    if (w.peryaGlowBulbs && w.peryaGlowBulbs.length) {
      for (let bi = 0; bi < w.peryaGlowBulbs.length; bi++) {
        w.peryaGlowBulbs[bi].scale.setScalar(0.95 + Math.sin(tNow * 5.0 + bi * 0.7) * 0.22);
      }
    }
    if (w.waterRippleTex) w.waterRippleTex.offset.x = (tNow * 0.12) % 1;
    w.sampaguitaGarlands.forEach((sg, si) => { sg.rotation.x = Math.sin(tNow * 5.2 + si) * 0.28; });
    w.banderitaFlags.forEach((fl, fi) => { fl.rotation.z = Math.sin(tNow * 3.5 + fi * 0.5) * 0.12; });

    // Update all pooled zero-allocation particles in 3 instanced draws!
    w.particles.update(dt, tNow);
  }

  // Commuter Cinematic Ride
  if (g.commuting) {
    const cm = g.commuting;
    cm.timer -= dt;
    const f = clamp(1 - cm.timer / 2.2, 0, 1);
    const cx = cm.startX + (cm.destX - cm.startX) * f, cz = cm.startZ + (cm.destZ - cm.startZ) * f;
    w.camera.position.set(cx + 12, 9.5, cz + 14);
    w.camera.lookAt(cx, 1.8, cz);
    if (cm.timer <= 0) ui.finishCommuterRide();
    ui.renderMinimap();
    return;
  }

  // Title Screen Golden-Hour Drone Flyover (or Paused)
  if (!g.started || g.paused || g.ended) {
    if (!g.started) {
      const tourA = tNow * 0.12 + 0.55;
      w.camera.position.set(Math.sin(tourA) * 44, 21.5 + Math.sin(tourA * 1.5) * 2.5, 14 + Math.cos(tourA) * 28);
      w.camera.lookAt(0, 3.8, 6);
    }
    fpsMmAcc += dt;
    if (fpsMmAcc >= 0.12) { fpsMmAcc = 0; ui.renderMinimap(); }
    return;
  }

  // Active Gameplay Tick
  const p = g.player;
  const df = DIFFICULTIES[g.difficulty] || DIFFICULTIES.normal;
  g.timeMin += dt * 3.0;

  // Animated Rolling Cash Counter & Automatic Income/Expense Ledger
  if (ctx.lastTrackedMoney === null) { ctx.lastTrackedMoney = g.money; ctx.displayedMoney = g.money; }
  if (g.money !== ctx.lastTrackedMoney) {
    const diff = g.money - ctx.lastTrackedMoney;
    if (diff > 0) g.dailyIncome = (g.dailyIncome || 0) + diff;
    else g.dailyExpense = (g.dailyExpense || 0) + (-diff);
    const mb = document.querySelector('.money-box');
    if (mb) {
      const dEl = document.createElement('div');
      dEl.className = 'money-delta ' + (diff > 0 ? 'pos' : 'neg');
      dEl.textContent = (diff > 0 ? '+₱' : '-₱') + Math.abs(diff).toLocaleString();
      mb.appendChild(dEl);
      setTimeout(() => dEl.remove(), 1200);
    }
    ctx.lastTrackedMoney = g.money;
  }
  ctx.displayedMoney += (g.money - ctx.displayedMoney) * Math.min(1, dt * 10);
  if (Math.abs(g.money - ctx.displayedMoney) < 0.8) ctx.displayedMoney = g.money;

  if (g.creativeMode) {
    g.hunger = 100; g.energy = 100; g.mood = 100;
  } else if (g.mode !== 'sandbox') {
    const tib = 1 - g.skills.tibay * 0.12;
    g.hunger = clamp(g.hunger - dt * 0.24 * df.drainMult * tib, 0, 100);
    if (g.sceneMode === 'town' && (g.weather === 'rain' || g.weather === 'typhoon') && !g.gear.payong && (Math.abs(p.vx) > 0.4 || Math.abs(p.vz) > 0.4)) {
      g.energy = clamp(g.energy - dt * (g.weather === 'typhoon' ? 1.5 : 0.8) * df.drainMult * tib, 0, 100);
    }
    if (g.hunger <= 0 || g.energy <= 0) { ui.sleepToNextDay(true); return; }
  }
  if (g.timeMin >= 23 * 60) { ui.addToast('🌙 11:00 PM Curfew!', 'warn'); ui.sleepToNextDay(false); return; }

  // 2-Stage Delivery & Cooldown
  if (g.deliveryCooldown > 0) g.deliveryCooldown = Math.max(0, g.deliveryCooldown - dt);
  if (g.delivery) {
    g.delivery.timeLeft -= dt;
    if (g.sceneMode === 'town') {
      if (g.delivery.phase === 'pickup' && Math.hypot(p.x - g.delivery.fromX, p.z - g.delivery.fromZ) < 6.0) {
        g.delivery.phase = 'dropoff';
        ctx.AudioSys.sfxCoin();
        ui.addPopup3D(p.x, 3.0, p.z, '📦 PICKED UP! GO TO DROP-OFF!', '#ffd166');
        ui.addToast(`📦 Order picked up! Now deliver to ${g.delivery.toName}!`, 'gold');
      } else if (g.delivery.phase === 'dropoff' && Math.hypot(p.x - g.delivery.toX, p.z - g.delivery.toZ) < 6.0) {
        const pay = g.delivery.pay;
        g.money += pay;
        g.energy = clamp(g.energy - 10, 0, 100);
        g.deliveryCooldown = 35;
        unlockAch('first_pay'); gainXP(35); ctx.AudioSys.sfxGood();
        ui.addPopup3D(p.x, 3.0, p.z, `🛵 DELIVERED! +₱${pay}!`, '#38d9a9');
        ui.addToast(`🛵 Delivered! +₱${pay} (-10 Lakas, 35s cooldown)`, 'gold');
        g.delivery = null; saveGame();
      }
    }
    if (g.delivery && g.delivery.timeLeft <= 0) {
      ctx.AudioSys.sfxBad(); ui.addToast('⏱️ Delivery expired! (20s cooldown)', 'warn');
      g.delivery = null; g.deliveryCooldown = 20;
    }
  }

  // LIVE PHYSICAL 3D TODA TRICYCLE PASSENGER SHIFT!
  if (g.todaShift && g.sceneMode === 'town') {
    const ts = g.todaShift;
    ts.timeLeft -= dt;
    if (w.todaBeacon) {
      w.todaBeacon.visible = true;
      const tgt = ts.phase === 'pickup' ? ts.pickup : ts.dropoff;
      w.todaBeacon.position.set(tgt.x, 0, tgt.z);
      w.todaBeacon.rotation.y += dt * 1.8;
      if (w.todaBeacon.userData.beamMat) {
        w.todaBeacon.userData.beamMat.color.setHex(ts.phase === 'pickup' ? 0x22c55e : 0xfacc15);
      }
    }
    if (w.todaPickupNpc) {
      w.todaPickupNpc.visible = ts.phase === 'pickup';
      if (ts.phase === 'pickup') {
        w.todaPickupNpc.position.set(ts.pickup.x, 0, ts.pickup.z);
        w.todaPickupNpc.rotation.y = Math.atan2(p.x - ts.pickup.x, p.z - ts.pickup.z);
        if (w.todaPickupNpc.userData.limbs) {
          w.todaPickupNpc.userData.limbs.armR.rotation.x = -2.4 + Math.sin(tNow * 8) * 0.45;
        }
      }
    }
    if (ts.phase === 'pickup') {
      if (Math.hypot(p.x - ts.pickup.x, p.z - ts.pickup.z) < 5.0) {
        ts.phase = 'dropoff';
        if (g.riding !== 'tricycle') { g.riding = 'tricycle'; }
        w.syncRideMesh();
        ctx.AudioSys.sfxHorn();
        ui.addPopup3D(p.x, 3.2, p.z, `🛺 "Bayad po! Sa ${ts.dropoff.name}!"`, '#4ade80');
        ui.addToast(`🛺 Passenger boarded sidecar! Drive to ${ts.dropoff.name}!`, 'gold');
        ui.updateHUD();
      }
    } else if (ts.phase === 'dropoff') {
      if (Math.hypot(p.x - ts.dropoff.x, p.z - ts.dropoff.z) < 5.2) {
        const curLeg = ts.leg || 1;
        const maxLegs = ts.maxLegs || 2;
        const wasLoaner = !g.rides.tricycle || !!ts.loaner;
        const lastDropId = ts.dropoff.id;
        const speedBonus = ts.timeLeft > 25 ? 25 : 0;
        const smartBonus = g.gear && g.gear.smartwatch ? 0.15 : 0;
        const isFinalLeg = curLeg >= maxLegs;
        const doubleTripBonus = isFinalLeg && maxLegs >= 2 ? 60 : 0;
        const pay = Math.round((ts.fare + speedBonus + doubleTripBonus) * (1 + g.skills.diskarte * 0.12 + smartBonus));

        // CRITICAL ANTI-GROUNDHOG-DAY ORDERING: Update or clear shift state FIRST before VFX/audio/save!
        if (!isFinalLeg) {
          const nextPickPool = TODA_STOPS.filter(s => s.id !== lastDropId && Math.hypot(s.x - p.x, s.z - p.z) >= 22);
          const nextPickup = (nextPickPool.length ? nextPickPool : TODA_STOPS.filter(s => s.id !== lastDropId))[Math.floor(Math.random() * (nextPickPool.length || (TODA_STOPS.length - 1)))];
          const nextDropPool = TODA_STOPS.filter(s => s.id !== nextPickup.id && Math.hypot(s.x - nextPickup.x, s.z - nextPickup.z) >= 34);
          const nextDropoff = (nextDropPool.length ? nextDropPool : TODA_STOPS.filter(s => s.id !== nextPickup.id))[Math.floor(Math.random() * (nextDropPool.length || (TODA_STOPS.length - 1)))];
          const nextDist = Math.hypot(nextDropoff.x - nextPickup.x, nextDropoff.z - nextPickup.z);
          const nextFare = Math.max(95, Math.min(195, Math.round(78 + nextDist * 0.85)));
          g.todaShift = { phase: 'pickup', pickup: nextPickup, dropoff: nextDropoff, fare: nextFare, timeLeft: 105, leg: curLeg + 1, maxLegs, loaner: wasLoaner };
        } else {
          g.todaShift = null;
          if (w.todaBeacon) w.todaBeacon.visible = false;
          if (w.todaPickupNpc) w.todaPickupNpc.visible = false;
          // Auto-dismount & return loaner tricycle to TODA Terminal when final passenger drops off!
          if (wasLoaner && !g.rides.tricycle) {
            g.riding = null;
          }
        }
        w.syncRideMesh();

        g.money += pay;
        g.dailyIncome = (g.dailyIncome || 0) + pay;
        g.energy = clamp(g.energy - 5, 0, 100);
        g.mood = clamp(g.mood + 8, 0, 100);
        g.todaCompleted = (g.todaCompleted || 0) + 1;
        unlockAch('first_pay');
        gainXP(isFinalLeg ? 42 : 24);
        ctx.AudioSys.sfxGood();
        if (w.particles && w.particles.spawnSparkles) w.particles.spawnSparkles(p.x, 2.2, p.z, 0xfde047);
        ui.addPopup3D(p.x, 3.4, p.z, `🛺 +₱${pay} TODA FARE!`, '#4ade80');
        if (!isFinalLeg) {
          ui.addToast(`🛺 Passenger ${curLeg}/${maxLegs} dropped off (+₱${pay})! Next fare waiting at ${g.todaShift.pickup.name}!`, 'gold');
          ui.advanceTime(12);
        } else {
          const retMsg = (wasLoaner && !g.rides.tricycle) ? ' Loaner Tricycle returned to TODA!' : '';
          ui.addToast(`🛺 TODA Shift Complete (${maxLegs}/${maxLegs})! Earned +₱${pay} (+₱60 Double-Trip Bonus)!${retMsg}`, 'gold');
          ui.advanceTime(15);
        }
        ui.updateHUD();
        saveGame();
      }
    }
    if (g.todaShift && g.todaShift.timeLeft <= 0) {
      const wasLoaner = !g.rides.tricycle;
      g.todaShift = null;
      if (w.todaBeacon) w.todaBeacon.visible = false;
      if (w.todaPickupNpc) w.todaPickupNpc.visible = false;
      if (wasLoaner && g.riding === 'tricycle') g.riding = null;
      w.syncRideMesh();
      ctx.AudioSys.sfxBad();
      ui.addToast('⏱️ TODA passenger couldn’t wait any longer! Loaner Tricycle returned to TODA Terminal.', 'warn');
      ui.updateHUD();
    }
  } else {
    if (w.todaBeacon) w.todaBeacon.visible = false;
    if (w.todaPickupNpc) w.todaPickupNpc.visible = false;
  }

  // LIVE PHYSICAL 3D BARANGAY HEALTH CENTER MEDICAL MISSION PATROL!
  if (g.medMission && g.sceneMode === 'town') {
    const mm = g.medMission;
    mm.timeLeft -= dt;
    let remaining = 0;
    mm.patients.forEach((pt, idx) => {
      const m = w.medMissionMeshes && w.medMissionMeshes[idx];
      if (!m) return;
      if (!pt.done) {
        remaining++;
        m.visible = true;
        m.position.set(pt.x, 0, pt.z);
        if (m.userData.npc) {
          m.userData.npc.rotation.y = Math.atan2(p.x - pt.x, p.z - pt.z);
          if (m.userData.npc.userData.limbs) {
            m.userData.npc.userData.limbs.armR.rotation.x = -2.3 + Math.sin(tNow * 7 + idx) * 0.4;
          }
        }
        if (m.userData.cross) {
          m.userData.cross.rotation.y += dt * 2.6;
          m.userData.cross.position.y = 3.05 + Math.sin(tNow * 4 + idx) * 0.22;
        }
        if (Math.hypot(p.x - pt.x, p.z - pt.z) < 4.0) {
          pt.done = true;
          mm.helped++;
          m.visible = false;
          ctx.AudioSys.sfxGood();
          if (w.particles && w.particles.spawnSparkles) w.particles.spawnSparkles(pt.x, 1.8, pt.z, 0x38d9a9);
          ui.addPopup3D(pt.x, 3.0, pt.z, `🩺 ${pt.patient} Checked! (${mm.helped}/${mm.patients.length})`, '#38d9a9');
          ui.addToast(`🩺 Completed ${pt.need} for ${pt.patient}! (${mm.helped}/${mm.patients.length})`, 'gold');
          ui.updateHUD();
        }
      } else {
        m.visible = false;
      }
    });
    if (remaining === 0) {
      const pay = Math.round(210 * (1 + g.skills.diskarte * 0.15 + (g.career === 'councilor' ? 0.4 : 0) + (g.gear && g.gear.smartwatch ? 0.15 : 0)));
      g.medMission = null;
      if (w.medMissionMeshes) w.medMissionMeshes.forEach(m => { m.visible = false; });
      g.money += pay;
      g.dailyIncome = (g.dailyIncome || 0) + pay;
      g.karma += 4;
      g.energy = clamp(g.energy - 14, 0, 100);
      g.mood = clamp(g.mood + 16, 0, 100);
      g.flags.clinicVolDay = g.day;
      g.medMissionsCompleted = (g.medMissionsCompleted || 0) + 1;
      unlockAch('first_pay');
      gainXP(40);
      ctx.AudioSys.sfxGood();
      if (w.particles && w.particles.spawnSparkles) w.particles.spawnSparkles(p.x, 2.2, p.z, 0x38d9a9, 18);
      ui.addPopup3D(p.x, 3.4, p.z, `🩺 MEDICAL MISSION DONE! +₱${pay}!`, '#38d9a9');
      ui.addToast(`🩺 Barangay Medical Mission Complete! Earned +₱${pay}, +4 Karma & +40 XP!`, 'gold');
      ui.advanceTime(40);
      saveGame();
    } else if (mm.timeLeft <= 0) {
      g.medMission = null;
      if (w.medMissionMeshes) w.medMissionMeshes.forEach(m => { m.visible = false; });
      ctx.AudioSys.sfxBad();
      ui.addToast('⏱️ Medical Mission shift ended! Return to Barangay Health Center to try again.', 'warn');
    }
  } else if (w.medMissionMeshes) {
    w.medMissionMeshes.forEach(m => { if (m.visible) m.visible = false; });
  }

  // LIVE PHYSICAL 3D BARANGAY ECO-PATROL CLEANUP SHIFT!
  if (g.ecoPatrol && g.sceneMode === 'town') {
    const ep = g.ecoPatrol;
    ep.timeLeft -= dt;
    let remaining = 0;
    ep.targets.forEach((tg, idx) => {
      const m = w.ecoPatrolMeshes[idx];
      if (!m) return;
      if (!tg.done) {
        remaining++;
        m.visible = true;
        m.position.set(tg.x, 0, tg.z);
        m.children[0].rotation.y += dt * 3.0;
        m.children[0].position.y = 1.25 + Math.sin(tNow * 4 + idx) * 0.22;
        if (Math.hypot(p.x - tg.x, p.z - tg.z) < 3.4) {
          tg.done = true;
          ep.collected++;
          m.visible = false;
          ctx.AudioSys.sfxCoin();
          if (w.particles && w.particles.spawnSparkles) w.particles.spawnSparkles(tg.x, 1.4, tg.z, 0x4ade80);
          ui.addPopup3D(tg.x, 2.5, tg.z, `♻️ ${ep.collected}/6 CLEANED!`, '#4ade80');
        }
      } else {
        m.visible = false;
      }
    });
    if (remaining === 0) {
      const pay = Math.round(160 * (1 + g.skills.diskarte * 0.12 + (g.gear && g.gear.smartwatch ? 0.15 : 0)));
      g.ecoPatrol = null;
      if (w.ecoPatrolMeshes) w.ecoPatrolMeshes.forEach(m => { m.visible = false; });
      g.money += pay;
      g.dailyIncome = (g.dailyIncome || 0) + pay;
      g.karma += 3;
      g.energy = clamp(g.energy - 14, 0, 100);
      g.flags.ecoPatrolDay = g.day;
      unlockAch('first_pay');
      gainXP(35);
      ctx.AudioSys.sfxGood();
      ui.addPopup3D(p.x, 3.2, p.z, `♻️ ECO-PATROL DONE! +₱${pay}!`, '#4ade80');
      ui.addToast(`♻️ Barangay Eco-Patrol Complete! +₱${pay} & +3 Karma!`, 'gold');
      ui.advanceTime(35);
      saveGame();
    } else if (ep.timeLeft <= 0) {
      g.ecoPatrol = null;
      w.ecoPatrolMeshes.forEach(m => { m.visible = false; });
      ctx.AudioSys.sfxBad();
      ui.addToast('⏱️ Eco-Patrol timer ended! Try again tomorrow or visit Barangay Hall.', 'warn');
    }
  } else if (w.ecoPatrolMeshes) {
    w.ecoPatrolMeshes.forEach(m => { if (m.visible) m.visible = false; });
  }

  // Polite Timed Random Neighbor Circular Side-Quest Bubble (85-115s delay, never spams!)
  if (g.sceneMode === 'town' && !ctx.activeModal && !ctx.activeDialogue && !ctx.cutsceneActive && !g.todaShift && !g.delivery && !g.ecoPatrol && !g.medMission) {
    g.bubbleCooldown = (g.bubbleCooldown ?? 45) - dt;
    if (g.bubbleCooldown <= 0) {
      g.bubbleCooldown = 85 + Math.random() * 30;
      if (ui.triggerRandomNpcBubble) ui.triggerRandomNpcBubble();
    }
  }

  // Movement & Physics (Analog 360° Joystick + Digital WASD/Arrows)
  if (keys.rotL) g.camAngle -= dt * 2.1;
  if (keys.rotR) g.camAngle += dt * 2.1;

  const canDriveHere = g.sceneMode === 'town' || g.sceneMode === 'baguio';
  let speed = (g.sceneMode === 'town' && g.weather === 'typhoon' && !g.gear.payong) ? 7.5 : 12.2;
  if (g.gear.tsinelas) speed *= 1.2;
  speed *= (1 + g.skills.tibay * 0.08 + (g.gymMember ? 0.08 : 0));
  const tuneMult = g.bikeTuned ? 1.2 : 1.0;
  if (canDriveHere && g.riding === 'bmx') speed *= 1.55 * tuneMult;
  if (canDriveHere && g.riding === 'ebike') speed *= 1.85 * tuneMult;
  if (canDriveHere && g.riding === 'tricycle') speed *= 1.94 * tuneMult;
  if (canDriveHere && g.riding === 'vespa') speed *= 2.05 * tuneMult;
  if (canDriveHere && g.riding === 'ownerjeep') speed *= 2.28 * tuneMult;

  const isDriving = !!(g.riding && canDriveHere);
  document.body.classList.toggle('is-driving', isDriving);
  riverWarnTimer = Math.max(0, riverWarnTimer - dt);
  const curWaterDepth = (g.sceneMode === 'town' && !isDriving) ? getRiverWaterDepth(p.x, p.z, false) : 0;
  if (curWaterDepth > 0.04) speed *= (1 - curWaterDepth * 0.48);

  let inX = ctx.joyVec.x || 0;
  let inZ = ctx.joyVec.y || 0;
  if (keys.left) inX -= 1;
  if (keys.right) inX += 1;
  if (keys.forward) inZ -= 1;
  if (keys.back) inZ += 1;
  const rawLen = Math.hypot(inX, inZ);
  if (rawLen > 0.08) {
    const mag = Math.min(1, rawLen);
    inX /= rawLen; inZ /= rawLen;
    const cos = Math.cos(g.camAngle), sin = Math.sin(g.camAngle);
    const wx = inX * cos + inZ * sin, wz = -inX * sin + inZ * cos;
    const targetVx = wx * speed * mag, targetVz = wz * speed * mag;
    if (isDriving) {
      // Smooth vehicular momentum & responsive torque!
      const accelLerp = Math.min(1, dt * 7.8);
      p.vx += (targetVx - p.vx) * accelLerp;
      p.vz += (targetVz - p.vz) * accelLerp;
      const targetYaw = Math.atan2(wx, wz);
      p.yaw += angleDiff(targetYaw, p.yaw) * Math.min(1, dt * 11.5);
    } else {
      p.vx = targetVx; p.vz = targetVz;
      p.yaw = Math.atan2(wx, wz);
    }
    p.walkPhase += dt * (8 + 4 * mag) * (curWaterDepth > 0.04 ? 0.65 : 1.0);
  } else {
    const drag = isDriving ? Math.pow(0.08, dt) : 0.72;
    p.vx *= drag; p.vz *= drag;
    if (Math.abs(p.vx) < 0.1) p.vx = 0;
    if (Math.abs(p.vz) < 0.1) p.vz = 0;
  }
  // Vehicles NEVER jump — only allow jumping on foot!
  if (keys.jump && p.onGround && !isDriving && curWaterDepth < 0.25) { p.vy = 11.2; p.onGround = false; ctx.AudioSys.sfxJump(); }
  p.vy -= 28 * dt;

  const prevPosX = p.x, prevPosZ = p.z;
  if (g.sceneMode === 'mall')        { p.x = clamp(p.x + p.vx * dt, -19, 19); p.z = clamp(p.z + p.vz * dt, -19, 19); resolveCollisions(p, w.mallColliders); }
  else if (g.sceneMode === 'bahay')  { p.x = clamp(p.x + p.vx * dt, -10.5, 10.5); p.z = clamp(p.z + p.vz * dt, -9.5, 9.8); resolveCollisions(p, w.bahayColliders); }
  else if (g.sceneMode === 'campus') { p.x = clamp(p.x + p.vx * dt, -13.5, 13.5); p.z = clamp(p.z + p.vz * dt, -11.5, 11.8); resolveCollisions(p, w.campusColliders); }
  else if (g.sceneMode === 'cbd')    { p.x = clamp(p.x + p.vx * dt, -26, 26); p.z = clamp(p.z + p.vz * dt, -22, 22); resolveCollisions(p, w.cbdColliders); }
  else if (g.sceneMode === 'baguio') { p.x = clamp(p.x + p.vx * dt, -65, 65); p.z = clamp(p.z + p.vz * dt, -55, 55); resolveCollisions(p, w.baguioColliders); }
  else if (g.sceneMode === 'church') { p.x = clamp(p.x + p.vx * dt, -12.5, 12.5); p.z = clamp(p.z + p.vz * dt, -14.5, 15.2); resolveCollisions(p, w.churchColliders); }
  else if (g.sceneMode === 'farm')   { p.x = clamp(p.x + p.vx * dt, -28.5, 28.5); p.z = clamp(p.z + p.vz * dt, -21.5, 22.5); resolveCollisions(p, w.farmColliders); }
  else if (g.sceneMode === 'museum') { p.x = clamp(p.x + p.vx * dt, -14.8, 14.8); p.z = clamp(p.z + p.vz * dt, -14.8, 15.2); resolveCollisions(p, w.museumColliders); }
  else {
    p.x = clamp(p.x + p.vx * dt, TOWN_MIN_X, TOWN_MAX_X);
    p.z = clamp(p.z + p.vz * dt, TOWN_MIN_Z, TOWN_MAX_Z);
    // Block ALL vehicles from driving into Ilog Maligaya River — must use a road bridge!
    if (isDriving && getRiverWaterDepth(p.x, p.z, true) > 0.04) {
      if (getRiverWaterDepth(prevPosX, p.z, true) <= 0.04) { p.x = prevPosX; p.vx = 0; }
      else if (getRiverWaterDepth(p.x, prevPosZ, true) <= 0.04) { p.z = prevPosZ; p.vz = 0; }
      else { p.x = prevPosX; p.z = prevPosZ; p.vx = 0; p.vz = 0; }
      if (riverWarnTimer <= 0) {
        riverWarnTimer = 3.2;
        ui.addToast('🌊 Bawal magmaneho sa Ilog Maligaya — dumaan sa tulay! (Cross via a bridge!)', 'warn');
        if (w.particles) w.particles.spawnWaterSplash(p.x, 0.2, p.z, true);
      }
    }
    resolveCollisions(p, w.townColliders);
  }
  p.y += p.vy * dt;
  if (p.y <= 0) { p.y = 0; p.vy = 0; p.onGround = true; }

  // Player Mesh, Gear, Vehicles & Studio Vehicle Driving Juice (Lean, Suspension, Brake Lights, Spray, Skids & River Wading!)
  const pSpd = Math.hypot(p.vx, p.vz);
  const postWaterDepth = (g.sceneMode === 'town' && !isDriving) ? getRiverWaterDepth(p.x, p.z, false) : 0;
  const wadeSink = postWaterDepth > 0.04 ? postWaterDepth * 0.48 : 0;
  if (postWaterDepth > 0.04 && w.particles && ctx.gfxSettings.vfx) {
    if (pSpd > 0.6 && Math.random() < dt * 20) {
      w.particles.spawnWaterSplash(p.x, 0.14, p.z, true);
      w.particles.spawnRainRipple(p.x + (Math.random() - 0.5) * 0.7, p.z + (Math.random() - 0.5) * 0.7);
    } else if (Math.random() < dt * 3.5) {
      w.particles.spawnRainRipple(p.x, p.z);
    }
  }
  const yawRate = dt > 0.001 ? clamp(angleDiff(p.yaw, prevPlayerYaw) / dt, -5.0, 5.0) : 0;
  const accelRate = dt > 0.001 ? clamp((pSpd - prevPlayerSpd) / dt, -25, 25) : 0;
  prevPlayerYaw = p.yaw;
  prevPlayerSpd = pSpd;

  const isMotorized = isDriving && (g.riding === 'vespa' || g.riding === 'tricycle' || g.riding === 'ownerjeep');
  const isTwoWheel = isDriving && (g.riding === 'bmx' || g.riding === 'ebike' || g.riding === 'vespa');
  const suspBounce = isDriving
    ? (pSpd > 0.8 ? Math.sin(tNow * (12 + pSpd * 0.4)) * 0.028 * Math.min(1, pSpd / 10) : (isMotorized ? Math.sin(tNow * 24) * 0.008 : 0))
    : 0;
  const targetRoll = isDriving
    ? clamp(yawRate * (isTwoWheel ? 0.055 : -0.024) * Math.min(1, pSpd / 7), -0.24, 0.24)
    : 0;
  const targetPitch = isDriving
    ? clamp(-accelRate * 0.0055, -0.08, 0.09)
    : 0;
  vehRoll += (targetRoll - vehRoll) * Math.min(1, dt * 9.5);
  vehPitch += (targetPitch - vehPitch) * Math.min(1, dt * 8.5);

  w.playerMesh.visible = g.camMode !== 3;
  const rideY = isDriving ? (g.riding === 'ownerjeep' ? 0.44 : (g.riding === 'tricycle' ? 0.14 : 0.32)) : 0;
  const bridgeLift = g.sceneMode === 'town' ? getBridgeSurfaceY(p.x, p.z) : 0;
  w.playerMesh.position.set(p.x, p.y + bridgeLift + rideY + suspBounce - wadeSink, p.z);
  w.playerMesh.rotation.set(vehPitch, p.yaw, vehRoll);
  animateLimbs(w.playerMesh, p.walkPhase, (Math.abs(p.vx) > 0.5 || Math.abs(p.vz) > 0.5) && p.onGround, isDriving);
  w.playerUmbrella.visible = ((g.sceneMode === 'town' || g.sceneMode === 'farm') && (g.weather === 'rain' || g.weather === 'typhoon') && g.gear.payong && g.riding !== 'ownerjeep' && g.riding !== 'tricycle');

  if (isDriving && pSpd > 0.4) {
    if (g.riding === 'bmx') w.bikeWheels.forEach(wh => { wh.rotation.x += pSpd * dt * 2.4; });
    if (g.riding === 'ebike') w.ebikeWheels.forEach(wh => { wh.rotation.x += pSpd * dt * 2.8; });
    if (g.riding === 'tricycle' && w.tricycleWheels) w.tricycleWheels.forEach(wh => { wh.rotation.x += pSpd * dt * 2.8; });
    if (g.riding === 'vespa' && w.vespaWheels) w.vespaWheels.forEach(wh => { wh.rotation.x += pSpd * dt * 3.0; });
    if (g.riding === 'ownerjeep' && w.jeepRideWheels) w.jeepRideWheels.forEach(wh => { wh.rotation.x += pSpd * dt * 2.6; });
  }
  const curHr = g.timeMin / 60;
  const isStorm = g.weather === 'rain' || g.weather === 'typhoon';
  const darkHeadlights = (curHr >= 17.3 || curHr < 6.2 || isStorm);
  if (w.playerHeadlightBeam) {
    w.playerHeadlightBeam.visible = isMotorized && darkHeadlights;
  }
  const isBraking = isDriving && (accelRate < -3.2 || (rawLen < 0.08 && pSpd > 2.5));
  if (w.playerTailLightMat) {
    w.playerTailLightMat.color.setHex(isBraking ? 0xff2a4b : (darkHeadlights ? 0xdc2626 : 0x7f1d1d));
  }
  // Surface Driving Juice: Wet-Asphalt Rooster-Tail Spray, Tire Skid Marks & Motorized Exhaust Puffs!
  if (isDriving && g.sceneMode === 'town' && ctx.gfxSettings.vfx && w.particles && p.onGround) {
    const backX = p.x - Math.sin(p.yaw) * 1.15;
    const backZ = p.z - Math.cos(p.yaw) * 1.15;
    if (isStorm && pSpd > 5.0 && Math.random() < dt * 18) {
      w.particles.spawnRoadSpray(backX, 0.16, backZ, -p.vx * 0.22, -p.vz * 0.22);
    }
    if ((isBraking || Math.abs(yawRate) > 2.2) && pSpd > 7.5 && Math.random() < dt * 16) {
      w.particles.spawnSkidMark(backX, backZ, p.yaw);
    }
    if (isMotorized && pSpd > 2.5 && Math.random() < dt * 8) {
      w.particles.spawnExhaust(backX, 0.34, backZ, 0.20, g.riding === 'tricycle' ? 0xcbd5e1 : 0x94a3b8, 0.52);
    }
  }
  // Live Compact Speedometer Pill (#drive-hud — visible ONLY while driving!)
  const drvHud = document.getElementById('drive-hud');
  if (drvHud) {
    if (isDriving && g.started && !ctx.photoMode) {
      const VNAMES = { bmx: '🚲 BMX BIKE', ebike: '⚡ E-BIKE', vespa: '🛵 VESPA', tricycle: '🛺 TODA TRICYCLE', ownerjeep: '🚙 OWNER JEEP' };
      drvHud.style.display = 'flex';
      const nEl = document.getElementById('drv-name');
      const kEl = document.getElementById('drv-kmh');
      if (nEl) nEl.textContent = VNAMES[g.riding] || '🛵 RIDE';
      if (kEl) kEl.textContent = String(Math.round(pSpd * 2.4));
    } else {
      drvHud.style.display = 'none';
    }
  }
  if (w.playerGearMeshes.headphones) w.playerGearMeshes.headphones.visible = (!!g.gear.headphones || (ctx.AudioSys.enabled && (ctx.AudioSys.trackMode !== 'auto' || g.outfit === 'hoodie')));
  if (w.playerGearMeshes.book) w.playerGearMeshes.book.visible = (!!g.gear.reviewer && !isDriving && !ctx.phoneModalOpen);
  if (w.playerGearMeshes.phone) w.playerGearMeshes.phone.visible = ctx.phoneModalOpen;

  ctx.AudioSys.updateRainAmbience(isStorm);

  // OUTDOOR BACKYARD FARM SKY & SUNLIGHT SYNC
  if (g.sceneMode === 'farm') {
    const h = g.timeMin / 60;
    const isNight = h >= 18.0 || h < 6.2;
    w.updateSkyDome(h, g.weather);
    w.skyDome.position.set(p.x, 0, p.z);
    w.skyDome.visible = true;
    const sunAng = ((h - 6) / 13) * Math.PI;
    w.sunLight.position.set(p.x + Math.cos(sunAng) * 35, Math.max(12, Math.sin(sunAng) * 45), p.z + 20);
    w.sunLight.target.position.set(p.x, 0, p.z);
    w.sunLight.intensity = isNight ? 0.35 : (isStorm ? 0.55 : 1.05);
    w.hemiLight.intensity = isNight ? 0.32 : 0.62;
    w.ambientLight.intensity = isNight ? 0.16 : 0.24;
    w.scene.fog.color.setHex(isNight ? 0x0f172a : (isStorm ? 0x64748b : 0x93c5fd));
  }

  // TOWN LIGHTING, WEATHER, NPCS, FESTIVALS & POOLED VFX
  if (g.sceneMode === 'town') {
    const h = g.timeMin / 60;
    const isNight = h >= 18.0 || h < 6.2;
    const brownout = g.weather === 'brownout';
    // CRITICAL ANTI-REGRESSION GUARDRAIL: lampsOn & bistroOn hoisted cleanly at top!
    const lampsOn = isNight && (!brownout || g.townProj.solar);
    const bistroOn = (h >= 17.0 || h < 6.4) && !brownout;
    const activeFest = ui.getActiveFest();
    const festId = activeFest ? activeFest.id : null;

    w.balutMesh.visible = (h >= 17.0 || h < 4.5);
    if (w.bagsakanGroup) w.bagsakanGroup.visible = (festId === 'bagsakan' || g.day % 7 === 0);
    w.peryaBooth.visible = isNight;
    w.floodWaterMesh.visible = g.weather === 'typhoon';

    // Seasonal Filipino Festival 3D Effects (Sky Lanterns & Panagbenga Petals!)
    const showLanterns = (festId === 'lanterns' || (festId === 'pasko' && isNight));
    if (w.skyLanterns) {
      w.skyLanterns.forEach(lt => {
        lt.mesh.visible = showLanterns;
        if (showLanterns) {
          lt.mesh.position.y += lt.speed * dt;
          if (lt.mesh.position.y > 29) lt.mesh.position.y = 4.2;
          lt.mesh.position.x = lt.bx + Math.sin(tNow * 0.8 + lt.phase) * 1.4;
          lt.mesh.position.z = lt.bz + Math.cos(tNow * 0.6 + lt.phase) * 1.1;
          lt.mesh.rotation.y += dt * 0.7;
        }
      });
    }
    const showPetals = (festId === 'panagbenga');
    if (w.festivalPetals) {
      w.festivalPetals.forEach(pt => {
        pt.mesh.visible = showPetals;
        if (showPetals) {
          pt.mesh.position.y -= pt.speed * dt;
          pt.mesh.position.x += Math.sin(tNow * 1.8 + pt.phase) * dt * 2.2;
          pt.mesh.rotation.x += dt * 2.2;
          pt.mesh.rotation.z += dt * 1.8;
          if (pt.mesh.position.y < 0.25) pt.mesh.position.y = 14 + (pt.phase % 5);
        }
      });
    }

    for (const c of g.collectibles) {
      if (!c.collected && Math.hypot(p.x - c.x, p.z - c.z) < 1.65) {
        c.collected = true; c.mesh.visible = false; ctx.AudioSys.sfxCoin();
        if (c.kind === 'coin') { g.money += c.val; ui.addPopup3D(c.x, 1.8, c.z, `+₱${c.val}!`, '#ffd166'); }
        else { g.kalakal++; ui.addPopup3D(c.x, 1.8, c.z, '+1 Kalakal 🍾', '#38d9a9'); }
      }
    }

    g.taho.x += g.taho.dir * 2.4 * dt; if (g.taho.x > 40) g.taho.dir = -1; if (g.taho.x < -50) g.taho.dir = 1;
    w.tahoMesh.position.set(g.taho.x, 0, g.taho.z); w.tahoMesh.rotation.y = g.taho.dir > 0 ? Math.PI / 2 : -Math.PI / 2; animateLimbs(w.tahoMesh, tNow * 8, true);

    g.tanod.x += g.tanod.dir * 2.0 * dt; if (g.tanod.x > 16) g.tanod.dir = -1; if (g.tanod.x < -16) g.tanod.dir = 1;
    w.tanodMesh.position.set(g.tanod.x, 0, g.tanod.z); w.tanodMesh.rotation.y = g.tanod.dir > 0 ? Math.PI / 2 : -Math.PI / 2; animateLimbs(w.tanodMesh, tNow * 7, true);

    if (g.petAdopted) {
      const dx = (p.x - 1.8) - g.aspin.x, dz = (p.z + 1.2) - g.aspin.z, distD = Math.hypot(dx, dz);
      if (distD > 1.2) { g.aspin.x += (dx / distD) * Math.min(distD, 9.5 * dt); g.aspin.z += (dz / distD) * Math.min(distD, 9.5 * dt); w.aspinMesh.rotation.y = Math.atan2(dx, dz) - Math.PI / 2; }
      const sniffR = g.bantayUpgraded ? 9.5 : 4.5;
      for (const c of g.collectibles) {
        if (!c.collected && Math.hypot(g.aspin.x - c.x, g.aspin.z - c.z) < sniffR) {
          c.collected = true; c.mesh.visible = false; ctx.AudioSys.sfxCoin();
          if (c.kind === 'coin') g.money += c.val; else g.kalakal++;
          ui.addPopup3D(c.x, 2, c.z, '🐕 Bantay found loot!', '#ffd166');
        }
      }
    } else {
      g.aspin.x += g.aspin.dir * 1.7 * dt; if (g.aspin.x > 14) g.aspin.dir = -1; if (g.aspin.x < -14) g.aspin.dir = 1;
      w.aspinMesh.rotation.y = g.aspin.dir > 0 ? 0 : Math.PI;
    }
    w.aspinMesh.position.set(g.aspin.x, 0, g.aspin.z);
    w.aspinTail.rotation.z = Math.sin(tNow * 14) * 0.45;

    if (w.muningMesh) {
      w.muningMesh.visible = !!g.catAdopted;
      if (g.catAdopted) {
        const dx = (p.x + 1.6) - g.muning.x, dz = (p.z + 1.4) - g.muning.z, dd = Math.hypot(dx, dz);
        if (dd > 1.2) { g.muning.x += (dx / dd) * Math.min(dd, 9.2 * dt); g.muning.z += (dz / dd) * Math.min(dd, 9.2 * dt); w.muningMesh.rotation.y = Math.atan2(dx, dz) - Math.PI / 2; }
        w.muningMesh.position.set(g.muning.x, Math.abs(Math.sin(tNow * 8)) * 0.08, g.muning.z);
      }
    }
    w.gardenPlantMeshes.forEach(gm => { gm.visible = !!g.garden.ready; });

    // Smooth Continuous 24-Hour Atmosphere & Weather Transition Engine (Zero Abrupt Snaps!)
    w.updateSkyDome(h, g.weather, dt);
    w.skyDome.position.set(p.x, 0, p.z);

    const wxRate = Math.min(1, dt * 1.85);
    const tgtStorm = (g.weather === 'rain' || g.weather === 'typhoon') ? 1.0 : 0.0;
    const tgtTyph = g.weather === 'typhoon' ? 1.0 : 0.0;
    const tgtBrown = g.weather === 'brownout' ? 1.0 : 0.0;
    stormBlend += (tgtStorm - stormBlend) * wxRate;
    typhoonBlend += (tgtTyph - typhoonBlend) * wxRate;
    brownoutBlend += (tgtBrown - brownoutBlend) * wxRate;
    if (Math.abs(tgtStorm - stormBlend) < 0.01) stormBlend = tgtStorm;

    const { k0, k1, t: atmoT } = sampleAtmoKey(h);
    const nightAmt = h >= 19.2 || h < 5.2 ? 1.0 : (h >= 17.4 ? smoothstep(17.4, 19.2, h) : (h < 6.8 ? 1.0 - smoothstep(5.2, 6.8, h) : 0.0));
    const goldenAmt = (1.0 - stormBlend) * Math.max(
      smoothstep(5.5, 6.6, h) * (1.0 - smoothstep(7.2, 8.4, h)),
      smoothstep(15.9, 17.3, h) * (1.0 - smoothstep(17.9, 18.9, h))
    );
    const goldenHr = goldenAmt > 0.15;

    // Smoothly interpolated Fog Color & Subtle Storm Density
    w.targetFogCol.setHex(k0.fog).lerp(_tmpColA.setHex(k1.fog), atmoT);
    if (stormBlend > 0.005) {
      _tmpColB.setHex(nightAmt > 0.5 ? 0x0f172a : (typhoonBlend > 0.5 ? 0x475569 : 0x64748b));
      w.targetFogCol.lerp(_tmpColB, stormBlend * 0.85);
    }
    if (g.lightningAlpha > 0) { g.lightningAlpha = Math.max(0, g.lightningAlpha - dt * 2.5); w.scene.fog.color.setHex(0xffffff); }
    else w.scene.fog.color.lerp(w.targetFogCol, Math.min(1, dt * 2.2));
    if (ctx.gfxSettings.fog && w.scene.fog) {
      const tgtFogNear = 88 - stormBlend * 26 - typhoonBlend * 14;
      const tgtFogFar  = 360 - stormBlend * 95 - typhoonBlend * 45;
      w.scene.fog.near += (tgtFogNear - w.scene.fog.near) * wxRate;
      w.scene.fog.far  += (tgtFogFar - w.scene.fog.far) * wxRate;
    }
    if (w.roadMatRef) {
      w.roadMatRef.shininess = 10 + stormBlend * 85;
      w.roadMatRef.specular.setHex(0x111111).lerp(_tmpColA.setHex(0x93c5fd), stormBlend);
    }

    // Horizon-Accurate Philippine Sun Arc (Rises East +X over Antipolo, Sets West -X toward Manila Bay!)
    const sunAng = clamp((h - 5.8) / 12.6, 0, 1) * Math.PI;
    const sunDirX = Math.cos(sunAng) * 0.82;
    const sunDirY = Math.max(0.06, Math.sin(sunAng) * 0.72);
    const sunDirZ = -0.58;
    w.sunLight.position.set(p.x + sunDirX * 52, Math.max(8, sunDirY * 62), p.z + sunDirZ * 52);
    w.sunLight.target.position.set(p.x, 0, p.z);

    // Smooth Keyframed Sun, Hemisphere, Ambient & Rim Lighting
    let tSunI  = (k0.sunI  + (k1.sunI  - k0.sunI)  * atmoT) * (1.0 - stormBlend * 0.52);
    let tHemiI = (k0.hemiI + (k1.hemiI - k0.hemiI) * atmoT) * (1.0 - stormBlend * 0.25) * (1.0 - brownoutBlend * nightAmt * 0.42);
    let tAmbI  = (k0.ambI  + (k1.ambI  - k0.ambI)  * atmoT) * (1.0 - brownoutBlend * nightAmt * 0.45);
    w.targetSunCol.setHex(k0.sun).lerp(_tmpColA.setHex(k1.sun), atmoT);
    if (stormBlend > 0.005) w.targetSunCol.lerp(_tmpColB.setHex(0x94a3b8), stormBlend * 0.72);
    const lSpd = Math.min(1, dt * 2.4);
    w.sunLight.intensity += (tSunI - w.sunLight.intensity) * lSpd;
    w.hemiLight.intensity += (tHemiI - w.hemiLight.intensity) * lSpd;
    w.ambientLight.intensity += (tAmbI - w.ambientLight.intensity) * lSpd;
    w.sunLight.color.lerp(w.targetSunCol, lSpd);

    const targetWet = g.weather === 'typhoon' ? 1.0 : (g.weather === 'rain' ? 0.86 : ((isNight && g.day % 2 === 0) ? 0.52 : 0.0));
    puddleWetness += (targetWet - puddleWetness) * Math.min(1, dt * 3.5);
    if (Math.abs(targetWet - puddleWetness) < 0.01) puddleWetness = targetWet;
    const showPuddles = puddleWetness > 0.02 || isStorm || (isNight && g.day % 2 === 0);
    w.rainPuddles.forEach(pd => { pd.visible = showPuddles; });
    if (w.wetPuddleMat && showPuddles) {
      const pu = w.wetPuddleMat.uniforms;
      pu.uTime.value = tNow;
      pu.uWetness.value = Math.max(puddleWetness, targetWet > 0 ? 0.45 : 0.0);
      pu.uRainIntensity.value = typhoonBlend > 0.2 ? (0.65 + typhoonBlend * 0.35) : stormBlend * 0.65;
      if (w.skyShaderMat) {
        pu.uTopColor.value.copy(w.skyShaderMat.uniforms.uTopColor.value);
        pu.uMidColor.value.copy(w.skyShaderMat.uniforms.uMidColor.value);
        pu.uBotColor.value.copy(w.skyShaderMat.uniforms.uBotColor.value);
      }
      pu.uSunDir.value.copy(w.sunLight.position).sub(w.sunLight.target.position).normalize();
      pu.uLampGlow.value = lampsOn ? 1.0 : (bistroOn ? 0.55 : (typhoonBlend * 0.35));
      pu.uNight.value = nightAmt;
    }
    w.neonTubes.forEach(nt => {
      const flk = (isNight && !brownout && Math.sin(tNow * 19 + nt.phase) > -0.92);
      nt.mat.color.setHex(flk ? nt.baseHex : 0x1e293b);
    });
    w.butterflies.forEach(bf => {
      bf.grp.visible = !isNight && !isStorm && ctx.gfxSettings.vfx;
      if (bf.grp.visible) {
        bf.ang += dt * 0.95;
        bf.grp.position.set(Math.cos(bf.ang) * bf.rad, 1.5 + Math.sin(tNow * 4 + bf.ang) * 0.45, 10 + Math.sin(bf.ang * 1.3) * bf.rad * 0.7);
        const flp = Math.sin(tNow * 22 + bf.ang) * 0.7; bf.wL.rotation.y = flp; bf.wR.rotation.y = -flp;
      }
    });
    w.plazaFireflies.forEach(ff => {
      ff.mesh.visible = (isNight || brownout) && !isStorm && ctx.gfxSettings.vfx;
      if (ff.mesh.visible) {
        ff.ang += dt * 0.85;
        ff.mesh.position.set(Math.cos(ff.ang) * ff.rad, 1.3 + Math.sin(tNow * 3 + ff.ang) * 0.65, 10 + Math.sin(ff.ang) * ff.rad);
      }
    });

    // Visible Horizon Sun Disc (smoothly rises at dawn & sets low behind the horizon at golden hour!)
    const sunVis = (h >= 5.7 && h <= 18.6) && stormBlend < 0.75;
    w.sunMesh.visible = sunVis;
    w.sunMesh.position.set(p.x + sunDirX * 145, Math.max(4.5, sunDirY * 135), p.z + sunDirZ * 145);
    if (w.sunHaloSprite) {
      w.sunHaloSprite.visible = sunVis;
      w.sunHaloSprite.position.copy(w.sunMesh.position);
      w.sunHaloSprite.material.opacity = (1.0 - stormBlend) * (0.55 + goldenAmt * 0.35);
    }
    w.cloudMeshes.forEach(c => { if (c.shadow) c.shadow.visible = !isNight && !isStorm; });
    w.crowdNPCs.forEach(n => { if (n.umb) n.umb.visible = isStorm; });

    // Pooled Rain Ripples & Wet Footprints
    if (isStorm && ctx.gfxSettings.vfx && Math.random() < dt * 14) {
      w.particles.spawnRainRipple(p.x + (Math.random() - 0.5) * 28, p.z + (Math.random() - 0.5) * 24);
    }
    if (isStorm && !g.riding && pSpd > 2 && ctx.gfxSettings.vfx && Math.random() < dt * 7) {
      w.particles.spawnWetFootprint(p.x, p.z);
    }

    emoteTimer -= dt;
    if (emoteTimer <= 0) {
      emoteTimer = 8;
      if (!g.creativeMode && g.hunger < 25) ui.addPopup3D(p.x, 3.0, p.z, '🍚 Gutom na...', '#ff922b');
      else if (!g.creativeMode && g.energy < 25) ui.addPopup3D(p.x, 3.0, p.z, '💧 Pagod na...', '#38bdf8');
    }

    w.moonMesh.visible = isNight && !isStorm;
    w.moonMesh.position.set(p.x + 52, 62, p.z - 120);
    if (w.moonHaloSprite) { w.moonHaloSprite.visible = w.moonMesh.visible; w.moonHaloSprite.position.copy(w.moonMesh.position); }
    if (w.starFieldPoints) { w.starFieldPoints.visible = isNight && !isStorm; w.starFieldPoints.position.set(p.x, 0, p.z); w.starFieldPoints.rotation.y += dt * 0.008; }
    if (w.dustMotes) { w.dustMotes.visible = goldenHr && ctx.gfxSettings.vfx; w.dustMotes.position.y = Math.sin(tNow * 0.6) * 0.4; }

    // Smooth Streetlamp Dusk Warm-Up Fade (ALL 74 lamps illuminate simultaneously, smoothly!)
    const tgtLampFade = lampsOn ? 1.0 : 0.0;
    lampFade += (tgtLampFade - lampFade) * Math.min(1, dt * 2.4);
    if (lampsOn && lampFade < 0.25) lampFade = 0.25;
    if (!lampsOn && lampFade < 0.02) lampFade = 0.0;
    if (w.lampConeMat) w.lampConeMat.opacity = 0.058 * lampFade;
    if (w.lampPoolMat) w.lampPoolMat.opacity = 0.78 * lampFade;
    if (w.lampHaloMat) w.lampHaloMat.opacity = 0.30 * lampFade;
    w.lampHalos.forEach(lh => { lh.visible = lampsOn; });

    // Multi-Style Authentic Metro Manila Skyline Day/Night & Distant Antipolo Ridge Lights!
    const skylineLit = (h >= 17.6 || h < 6.2);
    if (w.skylineFacadeMeshes && w.skylineFacadeMeshes.length) {
      const firstEntry = w.skylineFacadeMeshes[0];
      if (firstEntry && firstEntry.mesh) {
        const want = skylineLit ? firstEntry.nightMat : firstEntry.dayMat;
        if (firstEntry.mesh.material !== want) {
          for (let si = 0; si < w.skylineFacadeMeshes.length; si++) {
            const e = w.skylineFacadeMeshes[si];
            e.mesh.material = skylineLit ? e.nightMat : e.dayMat;
          }
        }
      }
    }
    if (w.hilltopLightsMat) {
      w.hilltopLightsMat.opacity = nightAmt * (1.0 - stormBlend * 0.7) * 0.78;
    }
    if (w.skylineBeacons) {
      w.skylineBeacons.forEach(b => { b.mesh.visible = skylineLit && (Math.sin(tNow * 3.4 + b.phase) > -0.15); });
    }
    w.skylineWinMats.forEach((wm, i) => wm.color.setHex(skylineLit ? (Math.sin(tNow * 1.8 + i) > -0.7 ? 0x38bdf8 : 0xfde047) : 0x475569));

    if (w.sorbetesCart) {
      w.sorbetesCart.position.x += w.sorbetesDir * 2.1 * dt;
      if (w.sorbetesCart.position.x > 24) w.sorbetesDir = -1;
      if (w.sorbetesCart.position.x < -24) w.sorbetesDir = 1;
      w.sorbetesCart.rotation.y = w.sorbetesDir > 0 ? 0 : Math.PI;
    }
    if (w.fishballCart) w.fishballCart.visible = (h >= 16.5 || h < 6.5);
    if (w.courtBall) {
      const bp = (tNow * 1.4) % 2, dir = bp < 1 ? bp : 2 - bp;
      w.courtBall.position.set(-61.2 + dir * 6.4, 0.35 + Math.abs(Math.sin(tNow * 5.2)) * 2.2, 39);
    }
    if (w.rainbowGroup) w.rainbowGroup.visible = (!isStorm && !isNight && (g.day === 3 || g.day === 5 || g.day === 6 || g.mode === 'sandbox'));
    w.porchLightMats.forEach(pm => pm.color.setHex(bistroOn ? 0xf59e0b : 0x64748b));
    if (w.karinTvMat) w.karinTvMat.color.setHex([0x38bdf8, 0x4ade80, 0xfef08a, 0xf472b6][Math.floor(tNow * 4) % 4]);

    // Pooled Typhoon Wind Debris
    if (g.weather === 'typhoon' && ctx.gfxSettings.vfx && Math.random() < dt * 8) {
      w.particles.spawnWindDebris(p.x - 28, 1.0 + Math.random() * 6, p.z + (Math.random() - 0.5) * 26);
    }

    w.lampBulbMaterials.forEach(m => m.color.setHex(lampsOn ? (g.townProj.solar ? 0xe0f2fe : 0xffe49e) : 0x6c757d));
    w.bistroBulbs.forEach(bm => bm.color.setHex(bistroOn ? 0xf5c84c : 0x94a3b8));
    w.courtFloodMats.forEach(fm => fm.color.setHex(bistroOn ? 0xfef08a : 0x94a3b8));
    if (w.cloudMeshes[0] && w.cloudMeshes[0].mesh.children[0]) {
      _tmpColC.setHex(0xffffff).lerp(_tmpColA.setHex(0xffcba4), goldenAmt).lerp(_tmpColB.setHex(0x334155), nightAmt).lerp(_tmpColA.setHex(0x94a3b8), stormBlend * 0.7);
      w.cloudMeshes[0].mesh.children[0].material.color.lerp(_tmpColC, lSpd);
    }

    if (w.skyShaderMat) {
      w.skyShaderMat.uniforms.uTime.value = tNow;
      w.skyShaderMat.uniforms.uSunDir.value.set(sunDirX, sunDirY, sunDirZ).normalize();
    }
    if (w.waterShaderMat) {
      w.waterShaderMat.uniforms.uTime.value = tNow;
      w.waterShaderMat.uniforms.uDeepColor.value.lerp(_tmpColA.setHex(k0.wDeep).lerp(_tmpColB.setHex(k1.wDeep), atmoT), lSpd);
      w.waterShaderMat.uniforms.uShallowColor.value.lerp(_tmpColA.setHex(k0.wShal).lerp(_tmpColB.setHex(k1.wShal), atmoT), lSpd);
      w.waterShaderMat.uniforms.uSpecColor.value.lerp(_tmpColA.setHex(k0.wSpec).lerp(_tmpColB.setHex(k1.wSpec), atmoT), lSpd);
    }
    if (w.rimLight) {
      _tmpColA.setHex(k0.rim).lerp(_tmpColB.setHex(k1.rim), atmoT);
      w.rimLight.color.lerp(_tmpColA, lSpd);
      const tRimI = k0.rimI + (k1.rimI - k0.rimI) * atmoT;
      w.rimLight.intensity += (tRimI - w.rimLight.intensity) * lSpd;
    }

    w.lampCones.forEach(cn => { cn.visible = lampsOn; });
    if (w.lampGroundPools) w.lampGroundPools.forEach(gp => { gp.visible = lampsOn; });
    w.headlightBeams.forEach(b => { b.visible = isNight || isStorm; });
    w.doorLightPools.forEach(dp => { dp.visible = isNight && !brownout; });
    w.gamugamoMoths.forEach(m => {
      m.mesh.visible = lampsOn;
      if (lampsOn) { m.ang += dt * 4.2; m.mesh.position.set(m.cx + Math.cos(m.ang) * m.rad, 7.6 + Math.sin(m.ang * 2) * 0.25, m.cz + Math.sin(m.ang) * m.rad); }
    });

    if (w.deliveryBeacon) {
      if (g.delivery) {
        w.deliveryBeacon.visible = true;
        const bx = g.delivery.phase === 'pickup' ? g.delivery.fromX : g.delivery.toX;
        const bz = g.delivery.phase === 'pickup' ? g.delivery.fromZ : g.delivery.toZ;
        w.deliveryBeacon.position.set(bx, 5.2 + Math.sin(tNow * 4) * 0.6, bz);
        w.deliveryBeacon.rotation.y += dt * 2.5;
        w.deliveryBeacon.material.color.setHex(g.delivery.phase === 'pickup' ? 0xffd166 : 0x38d9a9);
      } else w.deliveryBeacon.visible = false;
    }

    const vig = document.getElementById('screen-vignette');
    if (vig) vig.classList.toggle('fp-rain', g.camMode === 3 && isStorm);
    w.windowMaterials.forEach(wm => wm.mat.color.setHex(isNight && (!brownout || wm.hasGen) ? 0xffe066 : 0x242c3d));

    // ALL streetlights already glow town-wide via bulbs + halos + cones + ground light pools!
    // Use pooled PointLights only as subtle soft rim-fill (zero sudden pop-in when walking nearby!)
    lampNearestTimer -= dt;
    if (lampsOn && w.allLampPositions && w.allLampPositions.length >= 4) {
      if (lampNearestTimer <= 0) {
        lampNearestTimer = 0.5;
        const ranked = w.allLampPositions
          .map(lp => ({ lp, d2: (lp.x - p.x) * (lp.x - p.x) + (lp.z - p.z) * (lp.z - p.z) }))
          .sort((a, b) => a.d2 - b.d2);
        w.streetPointLights.forEach((pl, i) => {
          const hit = ranked[i];
          if (hit) { pl.position.set(hit.lp.x, 7.2, hit.lp.z); pl.intensity = 0.85; }
        });
      }
    } else {
      w.streetPointLights.forEach(pl => { pl.intensity = 0; });
    }

    w.rainPoints.visible = isStorm;
    if (w.rainPoints.visible) {
      w.rainPoints.position.set(p.x, 0, p.z);
      const arr = w.rainPoints.geometry.attributes.position.array;
      const rSpd = g.weather === 'typhoon' ? 36 : 24;
      for (let i = 0; i < arr.length; i += 3) { arr[i + 1] -= rSpd * dt; if (arr[i + 1] < 0) arr[i + 1] = 24; }
      w.rainPoints.geometry.attributes.position.needsUpdate = true;
      if (Math.random() < dt * (g.weather === 'typhoon' ? 0.14 : 0.05)) { g.lightningAlpha = 0.7; ctx.AudioSys.sfxThunder(); }
    }
    w.fireflyPoints.visible = isNight || brownout;
    if (ctx.gfxSettings.vfx && isNight && !isStorm) {
      starTimer -= dt;
      if (starTimer <= 0) {
        starTimer = 6 + Math.random() * 8;
        w.particles.spawnShootingStar(p.x - 45 + Math.random() * 35, 58 + Math.random() * 16, -68);
      }
      if (g.day === 6 || festId === 'pasko' || festId === 'lanterns') {
        fiestaFwTimer -= dt;
        if (fiestaFwTimer <= 0) {
          fiestaFwTimer = 4.5 + Math.random() * 3;
          w.launchFireworkBurst((Math.random() - 0.5) * 22, 16 + Math.random() * 6, 8 + (Math.random() - 0.5) * 10);
        }
      }
    }
  }

  // Dynamic Ride Speed FOV & Smooth 360° Yaw + Vertical Pitch Camera (Look Up to Sky / Down to Ground with Mouse!)
  const targetFov = ctx.gfxSettings.fov + (isDriving && pSpd > 5 ? Math.min(10, (pSpd - 5) * 0.68) : 0);
  if (Math.abs(w.camera.fov - targetFov) > 0.05) {
    w.camera.fov += (targetFov - w.camera.fov) * Math.min(1, dt * 6);
    w.camera.updateProjectionMatrix();
  }

  const pitch = clamp(typeof g.camPitch === 'number' ? g.camPitch : 0.34, -0.35, 1.15);
  if (ctx.debugCamLock) {
    // Hold deterministic inspection camera until enterScene/teleport/clearCameraLock
  } else if (g.camMode === 3) {
    const eyeY = p.y + 1.85 + (isDriving ? 0.40 : 0);
    w.camera.position.set(p.x, eyeY, p.z);
    const lookPitch = clamp(pitch - 0.25, -0.7, 0.75);
    w.camera.lookAt(
      p.x - Math.sin(g.camAngle) * Math.cos(lookPitch) * 12,
      eyeY - Math.sin(lookPitch) * 12,
      p.z - Math.cos(g.camAngle) * Math.cos(lookPitch) * 12
    );
  } else {
    const isOutdoor = g.sceneMode === 'town' || g.sceneMode === 'farm' || g.sceneMode === 'baguio';
    const baseDist = !isOutdoor ? 13.5 : (g.camMode === 0 ? 19.5 : (g.camMode === 1 ? 26 : 11));
    const dist = ctx.activeDialogue ? baseDist * 0.68 : baseDist;
    const effPitch = ctx.activeDialogue ? 0.28 : (g.camMode === 1 ? Math.max(0.55, pitch + 0.32) : pitch);
    const horizDist = Math.max(3.8, dist * Math.cos(Math.max(0, effPitch)));
    const desiredY = p.y + clamp(2.0 + dist * Math.sin(Math.max(0.06, effPitch)), 1.4, isOutdoor ? 32 : 11.5);
    const desiredX = p.x + Math.sin(g.camAngle) * horizDist;
    const desiredZ = p.z + Math.cos(g.camAngle) * horizDist;
    const skyTiltY = effPitch < 0.06 ? (0.06 - effPitch) * 18.0 : 0;

    const bounds = INTERIOR_CAM_BOUNDS[g.sceneMode];
    if (bounds) {
      computeSafeInteriorCamPos(p.x, p.y, p.z, desiredX, desiredY, desiredZ, bounds, w.tmpCamVec);
    } else {
      w.tmpCamVec.set(desiredX, desiredY, desiredZ);
    }
    w.camera.position.lerp(w.tmpCamVec, 0.16);
    w.camera.lookAt(p.x, p.y + 1.65 + skyTiltY, p.z);
  }

  // Project 3D Floating Popups (reuses tmpProjVec — zero allocations!)
  for (let i = ctx.popups.length - 1; i >= 0; i--) {
    const pp = ctx.popups[i];
    pp.life -= dt; pp.pos.y += dt * 1.4;
    if (pp.life <= 0) { pp.el.remove(); ctx.popups.splice(i, 1); continue; }
    w.tmpProjVec.copy(pp.pos).project(w.camera);
    pp.el.style.left = ((w.tmpProjVec.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    pp.el.style.top = ((-w.tmpProjVec.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    pp.el.style.opacity = Math.min(1, pp.life * 1.5);
  }

  // Proximity Interaction Detection (including Glowing Star-Crack Dig Spots across Town, Farm & Baguio!)
  ctx.nearbyTarget = null;
  if (w.digSpotMeshes && (g.sceneMode === 'town' || g.sceneMode === 'farm' || g.sceneMode === 'baguio')) {
    for (const ds of w.digSpotMeshes) {
      if (ds.scene === g.sceneMode && ds.mesh.visible && Math.hypot(p.x - ds.x, p.z - ds.z) < 3.2) {
        ctx.nearbyTarget = { type: 'dig_spot', obj: ds, label: '[F] ⛏️ Dig Glowing Star Crack!' };
        break;
      }
    }
  }
  if (!ctx.nearbyTarget && g.sceneMode === 'mall') {
    for (const st of MALL_STALLS) { if (Math.hypot(p.x - st.x, p.z - st.z) < Math.max(st.w, st.d) * 0.72 + 2.2) { ctx.nearbyTarget = { type: 'mallstall', obj: st, label: `[F] ${st.action}` }; break; } }
  } else if (!ctx.nearbyTarget && g.sceneMode === 'bahay') {
    for (const sp of BAHAY_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 3.4) { ctx.nearbyTarget = { type: 'bahayspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (!ctx.nearbyTarget && g.sceneMode === 'campus') {
    for (const sp of CAMPUS_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 3.6) { ctx.nearbyTarget = { type: 'campusspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (!ctx.nearbyTarget && g.sceneMode === 'cbd') {
    for (const sp of CBD_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 5.0) { ctx.nearbyTarget = { type: 'cbdspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (!ctx.nearbyTarget && g.sceneMode === 'baguio') {
    for (const sp of BAGUIO_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 5.6) { ctx.nearbyTarget = { type: 'baguiospot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (!ctx.nearbyTarget && g.sceneMode === 'church') {
    for (const sp of CHURCH_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 4.4) { ctx.nearbyTarget = { type: 'churchspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (!ctx.nearbyTarget && g.sceneMode === 'museum') {
    for (const sp of MUSEUM_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 4.6) { ctx.nearbyTarget = { type: 'museumspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (!ctx.nearbyTarget && g.sceneMode === 'farm') {
    for (const sp of FARM_SPOTS) {
      const r = ['farm_plots', 'farm_orchard', 'farm_pond', 'farm_pasture'].includes(sp.id) ? 5.8 : 4.4;
      if (Math.hypot(p.x - sp.x, p.z - sp.z) < r) { ctx.nearbyTarget = { type: 'farmspot', obj: sp, label: `[F] ${sp.label}` }; break; }
    }
    if (!ctx.nearbyTarget && Math.abs(p.x) < 9.5 && p.z > -9.5 && p.z < 8.8) {
      const sp = FARM_SPOTS.find(s => s.id === 'farm_plots');
      if (sp) ctx.nearbyTarget = { type: 'farmspot', obj: sp, label: `[F] ${sp.label}` };
    }
  } else if (!ctx.nearbyTarget && g.sceneMode === 'town') {
    if (!ctx.nearbyTarget && Math.hypot(p.x - g.taho.x, p.z - g.taho.z) < 3.0) ctx.nearbyTarget = { type: 'taho', label: '[F] Bumili ng Taho (₱20)' };
    else if (!ctx.nearbyTarget && w.ambientRoutines && w.ambientRoutines.sorbetes && w.ambientRoutines.sorbetes.mesh.visible && Math.hypot(p.x - w.ambientRoutines.sorbetes.x, p.z - w.ambientRoutines.sorbetes.z) < 3.8) {
      ctx.nearbyTarget = { type: 'sorbetes_cart', label: '[F] 🍦 Bumili ng Sorbetes (₱15–₱25)' };
    } else if (!ctx.nearbyTarget && w.ambientRoutines && w.ambientRoutines.sweepers && w.ambientRoutines.sweepers.some(s => s.mesh.visible && Math.hypot(p.x - s.mesh.position.x, p.z - s.mesh.position.z) < 3.4)) {
      ctx.nearbyTarget = { type: 'dawn_sweeper', label: '[F] 🧹 Help Barangay Metro Aide Sweep (+₱55 · +3 Karma)' };
    } else if (!ctx.nearbyTarget && w.ambientRoutines && w.ambientRoutines.zumbaDancers && w.ambientRoutines.zumbaDancers.length && w.ambientRoutines.zumbaDancers[0].mesh.visible && Math.hypot(p.x, p.z - 15.8) < 6.4) {
      ctx.nearbyTarget = { type: 'plaza_zumba', label: '[F] 💃 Join Sunset Tita Zumba at Plaza (+20 Saya · +14 Lakas)' };
    } else if (!ctx.nearbyTarget && w.ambientRoutines && w.ambientRoutines.karaokeGroup && w.ambientRoutines.karaokeGroup.visible && g.flags.karaokeJamDay !== g.day && Math.hypot(p.x - (-26), p.z - 4.2) < 4.4) {
      ctx.nearbyTarget = { type: 'karaoke_crowd', label: '[F] 🎤 Jam with the Karaoke Barkada (+24 Saya · Win Tips!)' };
    } else if (!ctx.nearbyTarget && w.farmGatePos && Math.hypot(p.x - w.farmGatePos.x, p.z - w.farmGatePos.z) < 4.4) ctx.nearbyTarget = { type: 'farm_gate', label: '[F] 🌾 Enter Big Backyard Farm (Bukid ni Jun-Jun)!' };
    else if (!ctx.nearbyTarget && w.balutMesh && w.balutMesh.visible && Math.hypot(p.x - (-13.8), p.z - 18.8) < 4.2) ctx.nearbyTarget = { type: 'balut_cart', label: '[F] 🥚 Dusk Balut, Penoy & Chicharon Kariton' };
    else if (!ctx.nearbyTarget && w.bagsakanGroup && w.bagsakanGroup.visible && Math.hypot(p.x - (-9.5), p.z - 15.6) < 4.5) ctx.nearbyTarget = { type: 'bagsakan', label: '[F] 🏆 Sunday Barangay Bagsakan Harvest Contest!' };
    else if (!ctx.nearbyTarget && Math.hypot(p.x - g.tanod.x, p.z - g.tanod.z) < 3.0) ctx.nearbyTarget = { type: 'tanod', label: '[F] Kausapin si Kuya Tanod 👮🏽' };
    else if (!ctx.nearbyTarget && Math.hypot(p.x - (-25.5), p.z - (-17.0)) < 3.0) ctx.nearbyTarget = { type: 'marites', label: '[F] Kausapin si Aling Marites 🗣️' };
    else if (!ctx.nearbyTarget && Math.hypot(p.x - w.bulletinBoardPos.x, p.z - w.bulletinBoardPos.z) < 3.6) ctx.nearbyTarget = { type: 'bulletin', label: '[F] 📋 Barangay Side-Quest Bulletin Board & Sipa!' };
    else if (!ctx.nearbyTarget && Math.hypot(p.x - (-58), p.z - 39) < 8.0) ctx.nearbyTarget = { type: 'hoop', label: '[F] Play Barangay Fiesta 3-Point Liga! 🏀' };
    if (!ctx.nearbyTarget) {
      for (const fs of CREEK_FISH_SPOTS) {
        if (Math.hypot(p.x - fs.x, p.z - fs.z) < 4.6) { ctx.nearbyTarget = { type: 'creek_fish', label: `[F] ${fs.label}` }; break; }
      }
    }
    if (!ctx.nearbyTarget) {
      for (const loc of LOCATIONS) {
        const isStall = ['videoke', 'ihaw', 'mybiz', 'halohalo', 'flowers', 'buko', 'baitshop', 'toda'].includes(loc.id);
        const doorZ = loc.z + (loc.face === 'south' ? loc.d / 2 + 2.0 : -(loc.d / 2 + 2.0));
        const hit = loc.id === 'perya'
          ? (Math.abs(p.x - loc.x) < 10.6 && Math.abs(p.z - loc.z) < 10.2)
          : isStall
            ? (Math.hypot(p.x - loc.x, p.z - loc.z) < Math.max(loc.w, loc.d) * 0.72 + 2.6)
            : (Math.abs(p.x - loc.x) < Math.max(4.0, loc.w * 0.58) && Math.abs(p.z - doorZ) < 3.8);
        if (hit) { ctx.nearbyTarget = { type: 'loc', obj: loc, label: `[F] ${loc.action}` }; break; }
      }
    }
    if (!ctx.nearbyTarget) { for (const t of w.trikeMeshes) { if (Math.hypot(p.x - t.mesh.position.x, p.z - t.mesh.position.z) < 4.6) { ctx.nearbyTarget = { type: 'vehicle', name: t.name, fare: 15, label: `[F] Para! Ride ${t.name}` }; break; } } }
    if (!ctx.nearbyTarget) { for (const j of w.jeepMeshes) { if (Math.hypot(p.x - j.mesh.position.x, p.z - j.mesh.position.z) < 5.6) { ctx.nearbyTarget = { type: 'vehicle', name: j.name, fare: 13, label: `[F] Para! Ride ${j.name}` }; break; } } }
    if (!ctx.nearbyTarget && Math.hypot(p.x - g.aspin.x, p.z - g.aspin.z) < 2.8) {
      ctx.nearbyTarget = { type: 'aspin', label: g.petAdopted ? '[F] Pet / Tricks & Outfits: Bantay 🐕' : '[F] Pet / Adopt Bantay the Aspin 🐕' };
    }
    if (!ctx.nearbyTarget && (g.gear.bug_net || g.creativeMode)) {
      if (Math.hypot(p.x, p.z - 10) < 9.5) ctx.nearbyTarget = { type: 'bug_catch', zone: 'plaza', label: '[F] 🦋 Swing Lambat Bug Net (Plaza Butterflies / Fireflies!)' };
      else if (Math.abs(p.z - 51.5) < 5.5) ctx.nearbyTarget = { type: 'bug_catch', zone: 'creek', label: '[F] 🦋 Swing Lambat Bug Net (Creekside Dragonflies!)' };
    }
  }

  // GPS Compass Bar & 3D Cyan Waypoint Beam (tracks TODA -> Medical Mission -> Eco-Patrol -> Delivery -> GPS Pin!)
  const gpsBar = document.getElementById('gps-compass');
  let activeTarget = null;
  if (g.todaShift) {
    const tgt = g.todaShift.phase === 'pickup' ? g.todaShift.pickup : g.todaShift.dropoff;
    activeTarget = {
      name: g.todaShift.phase === 'pickup' ? `🛺 PICK UP at ${tgt.name}` : `🛺 DROP OFF at ${tgt.name}`,
      x: tgt.x, z: tgt.z, isPin: false
    };
  } else if (g.medMission) {
    const rem = g.medMission.patients.filter(pt => !pt.done);
    if (rem.length) {
      rem.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      activeTarget = { name: `🩺 ${rem[0].patient} (${g.medMission.helped}/${g.medMission.patients.length})`, x: rem[0].x, z: rem[0].z, isPin: false };
    }
  } else if (g.ecoPatrol) {
    const rem = g.ecoPatrol.targets.filter(t => !t.done);
    if (rem.length) {
      rem.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      activeTarget = { name: `♻️ Eco-Patrol (${g.ecoPatrol.collected}/6)`, x: rem[0].x, z: rem[0].z, isPin: false };
    }
  } else if (g.delivery) {
    activeTarget = {
      name: (g.delivery.phase === 'pickup' ? '📦 ' + g.delivery.fromName : '🛵 ' + g.delivery.toName),
      x: (g.delivery.phase === 'pickup' ? g.delivery.fromX : g.delivery.toX),
      z: (g.delivery.phase === 'pickup' ? g.delivery.fromZ : g.delivery.toZ),
      isPin: false
    };
  } else if (ctx.gpsPin) {
    activeTarget = { name: '📍 ' + ctx.gpsPin.name, x: ctx.gpsPin.x, z: ctx.gpsPin.z, isPin: true };
  }

  if (w.gpsBeaconMesh) {
    if (ctx.gpsPin && g.sceneMode === 'town') {
      w.gpsBeaconMesh.visible = true;
      w.gpsBeaconMesh.position.set(ctx.gpsPin.x, 14, ctx.gpsPin.z);
      w.gpsBeaconMesh.rotation.y += dt * 1.4;
      if (Math.hypot(p.x - ctx.gpsPin.x, p.z - ctx.gpsPin.z) < 5.5) {
        ui.addToast(`📍 Arrived at ${ctx.gpsPin.name}!`, 'gold');
        ctx.AudioSys.sfxCoin();
        ctx.gpsPin = null;
      }
    } else w.gpsBeaconMesh.visible = false;
  }

  if (gpsBar) {
    if (activeTarget && g.sceneMode === 'town' && !document.body.classList.contains('zen-hud')) {
      const dx = activeTarget.x - p.x, dz = activeTarget.z - p.z;
      const distM = Math.round(Math.hypot(dx, dz));
      const worldAng = Math.atan2(dx, -dz);
      const relDeg = ((worldAng - g.camAngle) * 180) / Math.PI;
      gpsBar.style.display = 'flex';
      document.getElementById('gps-arrow').style.transform = `rotate(${relDeg}deg)`;
      document.getElementById('gps-label').textContent = activeTarget.name;
      document.getElementById('gps-dist').textContent = `${distM}m`;
      document.getElementById('gps-clear').style.display = activeTarget.isPin ? 'inline-block' : 'none';
    } else gpsBar.style.display = 'none';
  }

  // Context-Aware Desktop Action Card & Smart Mobile Contextual Action Pill!
  const hint = document.getElementById('interact-hint');
  const actBtn = document.getElementById('btn-act');
  const isMobileVp = window.innerWidth <= 820 || (window.innerHeight <= 500 && window.innerWidth > window.innerHeight);
  if (ctx.nearbyTarget) {
    hint.style.display = 'block';
    const raw = ctx.nearbyTarget.label.replace(/^\[F\]\s*/, '');
    const title = ctx.nearbyTarget.obj && ctx.nearbyTarget.obj.name ? ctx.nearbyTarget.obj.name : raw;
    const sub = ctx.nearbyTarget.obj && ctx.nearbyTarget.obj.action ? ctx.nearbyTarget.obj.action : 'Press [F] or Tap to interact';
    hint.innerHTML = `<div class="act-card-row"><span class="act-keycap">F</span><div><div class="act-title">${title}</div><div class="act-sub">${sub}</div></div></div>`;
    if (actBtn) {
      actBtn.classList.add('has-target');
      if (isMobileVp) {
        const cleanMob = raw.split('—')[0].split('(')[0].trim();
        actBtn.textContent = cleanMob.length > 16 ? (cleanMob.slice(0, 15) + '…') : cleanMob;
      } else {
        actBtn.textContent = 'ACT';
      }
    }
  } else {
    hint.style.display = 'none';
    if (actBtn) {
      actBtn.classList.remove('has-target');
      actBtn.textContent = 'ACT';
    }
  }

  // Throttled HUD (~8 FPS) & Minimap (~12 FPS)
  fpsHudAcc += dt; if (fpsHudAcc >= 0.12) { fpsHudAcc = 0; ui.updateHUD(); }
  fpsMmAcc += dt; if (fpsMmAcc >= 0.08) { fpsMmAcc = 0; ui.renderMinimap(); }
}

// Unified Studio 3D Frame Renderer (Custom Selective Emissive Bloom + Volumetric Golden-Hour God-Rays!)
function renderFrame() {
  const w = ctx.world;
  const g = ctx.game;
  if (!w || !w.renderer || !w.scene || !w.camera) return;
  const usePost = !!(w.postFX && w.postFX.supported && ctx.gfxSettings.cinemaGlow && ctx.gfxSettings.quality !== 'low');
  if (!usePost) {
    if (w.postFX) w.postFX.render(w.scene, w.camera, { enabled: false });
    else w.renderer.render(w.scene, w.camera);
    return;
  }

  const h = (g ? g.timeMin : 1020) / 60;
  const sm = g ? g.sceneMode : 'town';
  const weather = g ? g.weather : 'sunny';
  const isOutdoor = sm === 'town' || sm === 'baguio' || sm === 'farm';
  const isStorm = sm === 'town' && (weather === 'rain' || weather === 'typhoon');
  const nightW = h >= 19.2 || h < 5.2 ? 1.0 : (h >= 17.4 ? smoothstep(17.4, 19.2, h) : (h < 6.8 ? 1.0 - smoothstep(5.2, 6.8, h) : 0.0));
  const goldenW = isOutdoor && !isStorm ? Math.max(
    smoothstep(5.6, 6.6, h) * (1.0 - smoothstep(7.2, 8.4, h)),
    smoothstep(16.0, 17.3, h) * (1.0 - smoothstep(17.9, 18.8, h))
  ) : 0.0;
  const stormW = isStorm ? 1.0 : 0.0;

  // Tasteful, Non-Overstimulating Studio Bloom & Delicate True-Horizon Sun Glow!
  let tgtThresh = 0.87;
  let tgtBloom = 0.14;
  let tgtGodRay = 0.0;
  let tgtWarmth = 0.0;
  let vignette = 0.11;
  const godRayTint = h < 12 ? 0xffdfa0 : 0xffb86b;

  if (!isOutdoor) {
    tgtThresh = 0.84;
    tgtBloom = 0.17;
    vignette = 0.14;
  } else {
    const nightBloomMax = sm === 'baguio' ? 0.34 : 0.25;
    const nightThresh   = sm === 'baguio' ? 0.76 : 0.81;
    tgtBloom  = 0.14 + goldenW * 0.07 + nightW * (nightBloomMax - 0.14) + stormW * 0.06;
    tgtThresh = 0.87 - goldenW * 0.03 - nightW * (0.87 - nightThresh) - stormW * 0.03;
    tgtGodRay = goldenW * 0.36;
    tgtWarmth = goldenW * 0.28;
    vignette  = 0.11 + nightW * 0.05 + stormW * 0.05;
  }

  // Smooth frame-to-frame PostFX blending so dawn/dusk/weather shifts feel seamless!
  const pLerp = 0.18;
  postThreshSmooth += (tgtThresh - postThreshSmooth) * pLerp;
  postBloomSmooth  += (tgtBloom - postBloomSmooth) * pLerp;
  postGodRaySmooth += (tgtGodRay - postGodRaySmooth) * pLerp;
  postWarmthSmooth += (tgtWarmth - postWarmthSmooth) * pLerp;
  if (Math.abs(tgtGodRay - postGodRaySmooth) < 0.004) postGodRaySmooth = tgtGodRay;

  w.postFX.render(w.scene, w.camera, {
    enabled: true,
    threshold: postThreshSmooth,
    bloomStrength: postBloomSmooth,
    godRayFactor: postGodRaySmooth,
    godRayTint,
    sunWorldPos: (w.sunMesh && w.sunMesh.visible) ? w.sunMesh.position : null,
    warmth: postWarmthSmooth,
    vignette
  });
}

// Crash-safe requestAnimationFrame loop
let _modalRenderedOnce = false;
function loop(ts) {
  rafId = requestAnimationFrame(loop);
  if (!lastTime) lastTime = ts;
  const dt = Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  try {
    update(dt);
    // While a full-screen 2D modal/minigame is open, preserve 1 crisp WebGL backdrop frame
    // instead of re-rendering 77k 3D triangles underneath CSS blur — locks 2D minigames at 60 FPS!
    if (ctx.activeModal && ctx.game.started && !ctx.photoMode) {
      if (!_modalRenderedOnce || ctx._dirty3D) {
        renderFrame();
        _modalRenderedOnce = true;
        ctx._dirty3D = false;
      }
    } else {
      _modalRenderedOnce = false;
      ctx._dirty3D = false;
      renderFrame();
    }
  } catch (err) {
    console.error('Frame error:', err);
  }
}

function togglePhotoMode() {
  if (!ctx.game.started || ctx.activeModal || ctx.activeDialogue) return;
  ctx.photoMode = !ctx.photoMode;
  clearAllKeys();
  ctx.ui.toggleMobileDrawer(false);
  const hide = ctx.photoMode ? 'none' : '';
  ['hud', 'mobile-hud', 'mobile-subbar', 'quest-strip', 'minimap-box', 'touch-controls', 'interact-hint'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = hide;
  });
  document.getElementById('photo-bar').style.display = ctx.photoMode ? 'flex' : 'none';
  const sunSlider = document.getElementById('pm-sun');
  if (sunSlider && ctx.photoMode) sunSlider.value = String(Math.round(ctx.game.timeMin));
  if (!ctx.photoMode) {
    document.body.classList.remove('cinema-bars');
    ctx.ui.applyGfxSettings();
  }
  ctx.AudioSys.sfxClick();
}

function cyclePhotoFilter() {
  const names = ['NORMAL', 'GOLDEN MANILA', 'CYBER NEON', 'VINTAGE 90S'];
  const cls = ['', 'filter-golden', 'filter-cyber', 'filter-vintage'];
  ctx.photoFilterIdx = (ctx.photoFilterIdx + 1) % names.length;
  document.getElementById('gameCanvas').className = cls[ctx.photoFilterIdx];
  document.getElementById('pm-filter').textContent = '🎞️ FILTER: ' + names[ctx.photoFilterIdx];
  ctx.AudioSys.sfxClick();
}

function snapPhotoPostcard() {
  try {
    renderFrame();
    const a = document.createElement('a');
    a.download = `maligaya_crossing_day${ctx.game.day}.png`;
    a.href = document.getElementById('gameCanvas').toDataURL('image/png');
    a.click();
    ctx.AudioSys.sfxGood();
    ctx.ui.addToast('📸 Maligaya Crossing Postcard PNG saved!', 'gold');
  } catch (e) {
    ctx.ui.addToast('Snapshot captured in view!', 'gold');
  }
}

function toggleRide() {
  const g = ctx.game;
  if (g.sceneMode !== 'town' && g.sceneMode !== 'baguio') {
    ctx.ui.addToast('Bawal magmaneho sa loob ng gusali! Lumabas muna sa kalsada o Baguio.', 'warn');
    return;
  }
  const catalog = [
    { id: 'bmx',       icon: '🚲', name: 'BMX Bike',            spd: '1.55× Speed' },
    { id: 'ebike',     icon: '🛵', name: 'Barangay E-Bike',     spd: '1.85× Speed' },
    { id: 'tricycle',  icon: '🛺', name: 'TODA Tricycle #14',   spd: '1.94× Speed · Sidecar!' },
    { id: 'vespa',     icon: '🛵', name: 'Retro Vespa Scooter', spd: '2.05× Speed · Headlight' },
    { id: 'ownerjeep', icon: '🚙', name: 'Owner-Type Jeepney',  spd: '2.28× Speed · Custom Paint' }
  ];
  const owned = catalog.filter(v => g.rides[v.id] || (v.id === 'tricycle' && g.todaShift));
  // CRITICAL FIX: Never trap player inside a loaner TODA tricycle or vehicle when owned[] is empty!
  if (!owned.length) {
    if (g.riding) {
      g.riding = null;
      ctx.world.syncRideMesh();
      ctx.AudioSys.sfxClick();
      ctx.ui.addToast('🚶 Stepped out of vehicle — walking on foot!', '');
      return;
    }
    ctx.ui.addToast('Bumili muna ng BMX, E-Bike, TODA Tricycle, Vespa, o Jeep kay Mang Tony / TODA!', 'warn');
    return;
  }
  const mountVehicle = (vid) => {
    if (!vid) {
      g.riding = null;
      ctx.AudioSys.sfxClick();
      ctx.ui.addToast('🚶 Walking on foot.', '');
    } else {
      g.riding = vid;
      g.preferredVehicle = vid;
      unlockAch('bike_king');
      if (vid === 'ownerjeep' || vid === 'vespa' || vid === 'tricycle') ctx.AudioSys.sfxHorn();
      else ctx.AudioSys.sfxBikeBell();
      const found = catalog.find(x => x.id === vid);
      ctx.ui.addToast(`Driving ${found ? found.icon + ' ' + found.name : vid}!`, 'gold');
    }
    ctx.world.syncRideMesh();
  };
  if (owned.length === 1) {
    mountVehicle(g.riding ? null : owned[0].id);
    return;
  }
  ctx.ui.openModal('🚙 VEHICLE GARAGE — Choose Your Ride!', (body) => {
    body.innerHTML = `<p style="margin-top:0;">Pick which vehicle to drive around Barangay Maligaya &amp; Grand Baguio, or dismount to walk!</p><div class="item-list" id="vg-l"></div>`;
    const list = body.querySelector('#vg-l');
    const wr = document.createElement('div'); wr.className = 'item-row';
    wr.innerHTML = `<div class="item-info"><div class="item-name">🚶 Walk on Foot ${!g.riding ? '(ACTIVE)' : ''}</div><div class="item-desc">Best for strolling through the Perya, Plaza, and shops!</div></div>`;
    const wb = document.createElement('button'); wb.className = 'px-btn ' + (!g.riding ? '' : 'blue'); wb.textContent = !g.riding ? 'WALKING ✓' : 'WALK'; wb.disabled = !g.riding;
    wb.addEventListener('click', () => { mountVehicle(null); ctx.ui.closeModal(); });
    wr.appendChild(wb); list.appendChild(wr);
    owned.forEach(v => {
      const act = g.riding === v.id;
      const r = document.createElement('div'); r.className = 'item-row';
      if (act) r.style.borderColor = '#4ade80';
      r.innerHTML = `<div class="item-info"><div class="item-name">${v.icon} ${v.name} ${act ? '(DRIVING)' : ''}</div><div class="item-desc">${v.spd}${g.bikeTuned ? ' · 🔧 Turbo +20%' : ''}</div></div>`;
      const b = document.createElement('button'); b.className = 'px-btn ' + (act ? 'green' : 'primary'); b.textContent = act ? 'DRIVING ✓' : 'DRIVE'; b.disabled = act;
      b.addEventListener('click', () => { mountVehicle(v.id); ctx.ui.closeModal(); });
      r.appendChild(b); list.appendChild(r);
    });
  });
}

function setupControls() {
  const ui = ctx.ui;
  const keys = ctx.keys;

  const openContextualMap = () => {
    const sm = ctx.game.sceneMode;
    const reg = sm === 'baguio' ? 'baguio' : (sm === 'farm' ? 'farm' : (sm === 'cbd' ? 'cbd' : 'town'));
    ui.openFullMap('all', reg);
  };

  const cycleCamera = () => {
    ctx.AudioSys.init();
    ctx.AudioSys.sfxClick();
    ctx.game.camMode = (ctx.game.camMode + 1) % 4;
    ui.addToast(`🎥 Camera: ${['Third-Person 360°', 'Isometric', 'Close-Up', 'First-Person POV'][ctx.game.camMode]}`, 'gold');
  };

  window.addEventListener('pointerdown', () => ctx.AudioSys.init(), { passive: true });
  window.addEventListener('keydown', (e) => {
    ctx.AudioSys.init();
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    const g = ctx.game;
    const k = e.key.toLowerCase();

    if (window._rvHit && ['d', 'f', 'j', 'k'].includes(k)) { window._rvHit(['d', 'f', 'j', 'k'].indexOf(k)); return; }
    if (k === 'a' || k === 'arrowleft') keys.left = true;
    if (k === 'd' || k === 'arrowright') keys.right = true;
    if (k === 'w' || k === 'arrowup') keys.forward = true;
    if (k === 's' || k === 'arrowdown') keys.back = true;
    if (k === 'q') keys.rotL = true;
    if (k === 'e') keys.rotR = true;
    if (k === ' ') {
      const fb = document.getElementById('ih-flip')
        || document.getElementById('bk-shoot')
        || document.getElementById('bl-hit')
        || document.getElementById('fs-reel')
        || document.getElementById('bg-hit')
        || document.querySelector('#modal-body [data-space-act]');
      if (fb && ctx.activeModal) {
        e.preventDefault();
        if (!e.repeat && !fb.disabled) fb.click();
        return;
      }
      if (!ctx.activeModal && !ctx.activeDialogue) e.preventDefault();
      keys.jump = true;
    }
    if (k === 'f' || k === 'enter') { if (!ctx.activeModal && !ctx.activeDialogue && g.started) ui.handleInteract(); }
    if (k === 'tab' && g.started && !ctx.activeDialogue) { e.preventDefault(); ui.toggleRadialWheel(); return; }
    if (k === 'h' && g.started && !ctx.activeModal && !ctx.activeDialogue) { ui.toggleZenHud(); return; }
    if (e.key === '?' && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openControlsSheet(); return; }
    if (k === 'p' && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openSmartphone('home'); }
    if (k === 'k' && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openSkillsAndHearts(); }
    if (k === 'r' && g.started && !ctx.activeModal && !ctx.activeDialogue) toggleRide();
    if (k === 'f5' && g.started) { e.preventDefault(); ui.openSaveManager(); }
    if (k === 'o' && g.started && !ctx.activeModal && !ctx.activeDialogue) { togglePhotoMode(); return; }
    if (k === 'g' && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openGfxPanel(); return; }
    if (k === 'v' && g.started && !ctx.activeModal) { g.camMode = g.camMode === 3 ? 0 : 3; ui.addToast(g.camMode === 3 ? '👁️ First-Person POV!' : '🎥 Third-Person 360°', 'gold'); }
    if (k === 'c' && g.started && !ctx.activeModal) cycleCamera();
    if ((k === 'i' || k === 'b') && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openBagMenu(); }
    if (k === 'j' && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openQuestMenu(); }
    if (['1', '2', '3', '4'].includes(k) && ctx.activeModal) { const b = document.querySelector(`[data-mg-key="${k}"]`); if (b) b.click(); }
    // M stays strictly mapped to Full-Screen GPS Map (never silent mute!)
    if (k === 'm' && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else openContextualMap(); }
    if (k === 'escape') {
      if (ctx.photoMode) { togglePhotoMode(); return; }
      if (ctx.radialOpen) { ui.toggleRadialWheel(false); return; }
      const cbtn = document.getElementById('modal-close-btn');
      if (ctx.activeModal && cbtn && cbtn.style.display !== 'none') { cbtn.click(); return; }
      if (g.started && !ctx.activeDialogue && !ctx.activeModal) { ui.openGameMenu(); return; }
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || k === 'arrowleft') keys.left = false;
    if (k === 'd' || k === 'arrowright') keys.right = false;
    if (k === 'w' || k === 'arrowup') keys.forward = false;
    if (k === 's' || k === 'arrowdown') keys.back = false;
    if (k === 'q') keys.rotL = false;
    if (k === 'e') keys.rotR = false;
    if (k === ' ') keys.jump = false;
  });

  // Expose core camera/vehicle/photo helpers on ui so the complete ☰ Menu & Radial Wheel work cleanly
  ui.toggleRide = toggleRide;
  ui.togglePhotoMode = togglePhotoMode;
  ui.cycleCamera = cycleCamera;
  ui.openContextualMap = openContextualMap;

  // Smooth Adaptive Floating Left-Screen 360° Mobile Joystick + Right-Side 360°/Pitch Camera Look!
  const isMobileVp = () => window.innerWidth <= 820 || (window.innerHeight <= 500 && window.innerWidth > window.innerHeight);
  const joyZone = document.getElementById('joy-zone');
  const joyKnob = document.getElementById('joy-knob');
  let camPointerId = null, lastX = 0, lastY = 0;
  let joyPointerId = null;
  let joyCenterX = 0, joyCenterY = 0;
  const joyMaxR = 38;

  const updateJoyFromPoint = (clientX, clientY) => {
    const dx = clientX - joyCenterX;
    const dy = clientY - joyCenterY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(joyMaxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0.5 ? Math.sin(ang) * clamped : 0;
    if (joyKnob) joyKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    ctx.joyVec.x = kx / joyMaxR;
    ctx.joyVec.y = ky / joyMaxR;
  };

  const startFloatingJoy = (e, anchorAtTouch) => {
    if (!joyZone) return;
    ctx.AudioSys.init();
    joyPointerId = e.pointerId;
    const rect = joyZone.getBoundingClientRect();
    const hw = (rect.width || 104) / 2;
    const hh = (rect.height || 104) / 2;
    if (anchorAtTouch) {
      const cx = clamp(e.clientX, hw + 8, Math.max(hw + 12, window.innerWidth * 0.48));
      const cy = clamp(e.clientY, 72 + hh, window.innerHeight - hh - 8);
      joyCenterX = cx;
      joyCenterY = cy;
      joyZone.classList.add('floating-active');
      joyZone.style.position = 'fixed';
      joyZone.style.left = `${Math.round(cx - hw)}px`;
      joyZone.style.top = `${Math.round(cy - hh)}px`;
      joyZone.style.bottom = 'auto';
    } else {
      joyCenterX = rect.left + hw;
      joyCenterY = rect.top + hh;
      joyZone.classList.add('floating-active');
    }
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const endJoy = (e) => {
    if (e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    ctx.joyVec.x = 0;
    ctx.joyVec.y = 0;
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    if (joyZone) {
      joyZone.classList.remove('floating-active');
      joyZone.style.position = '';
      joyZone.style.left = '';
      joyZone.style.top = '';
      joyZone.style.bottom = '';
    }
  };

  const cEl = document.getElementById('gameCanvas');
  cEl.addEventListener('pointerdown', (e) => {
    if (ctx.mobileHudExpanded) ui.toggleMobileDrawer(false);
    // On mobile portrait OR landscape in Joystick mode, pressing ANYWHERE on the left half spawns/anchors the joystick under your thumb!
    if (
      ctx.game.started && !ctx.game.paused && !ctx.activeModal && !ctx.activeDialogue &&
      isMobileVp() && ctx.mobileControlMode === 'joystick' &&
      joyPointerId === null && e.clientX < window.innerWidth * 0.48 && e.clientY > 64
    ) {
      e.preventDefault();
      startFloatingJoy(e, true);
      return;
    }
    if (camPointerId !== null) return;
    camPointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  if (joyZone) {
    joyZone.addEventListener('pointerdown', (e) => {
      if (joyPointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();
      startFloatingJoy(e, isMobileVp());
    });
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerId === joyPointerId) {
      e.preventDefault();
      updateJoyFromPoint(e.clientX, e.clientY);
      return;
    }
    if (e.pointerId !== camPointerId || !ctx.game.started || ctx.game.paused) return;
    ctx.game.camAngle -= (e.clientX - lastX) * 0.008;
    const dy = e.clientY - lastY;
    ctx.game.camPitch = clamp((typeof ctx.game.camPitch === 'number' ? ctx.game.camPitch : 0.34) + dy * 0.0058, -0.35, 1.15);
    lastX = e.clientX;
    lastY = e.clientY;
  }, { passive: false });

  const endPointers = (e) => {
    if (e.pointerId === camPointerId) camPointerId = null;
    endJoy(e);
  };
  window.addEventListener('pointerup', endPointers);
  window.addEventListener('pointercancel', endPointers);

  const bindHold = (id, keyName) => {
    const el = document.getElementById(id); if (!el) return;
    const dn = (ev) => { ev.preventDefault(); ctx.AudioSys.init(); keys[keyName] = true; el.classList.add('pressed'); };
    const up = (ev) => { ev.preventDefault(); keys[keyName] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
  };
  bindHold('btn-left', 'left'); bindHold('btn-right', 'right'); bindHold('btn-up', 'forward');
  bindHold('btn-down', 'back'); bindHold('btn-jump', 'jump'); bindHold('btn-rot-l', 'rotL'); bindHold('btn-rot-r', 'rotR');

  const bindClick = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  bindClick('btn-act', () => { ctx.AudioSys.init(); ui.handleInteract(); });
  bindClick('interact-hint', () => { ctx.AudioSys.init(); ui.handleInteract(); });
  bindClick('btn-phone', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openSmartphone('home'); });
  bindClick('btn-skills', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openSkillsAndHearts(); });
  bindClick('btn-ride', () => { ctx.AudioSys.init(); if (ctx.game.started && !ctx.activeModal) toggleRide(); });
  bindClick('btn-bag', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openBagMenu(); });
  bindClick('btn-quest', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openQuestMenu(); });
  bindClick('btn-map', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) openContextualMap(); });
  bindClick('minimap-box', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) openContextualMap(); });
  bindClick('btn-wheel', () => { ctx.AudioSys.init(); ui.toggleRadialWheel(); });
  bindClick('btn-zen', () => { ctx.AudioSys.init(); ui.toggleZenHud(); });
  bindClick('zen-restore-btn', () => { ctx.AudioSys.init(); ui.toggleZenHud(); });
  bindClick('btn-help', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openControlsSheet(); });
  bindClick('btn-menu', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openGameMenu(); });

  // Ultra-Slim Mobile HUD, Drawer & Right-Thumb Extra Buttons!
  bindClick('mob-stats-btn', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); ui.toggleMobileDrawer(); });
  bindClick('mob-btn-phone', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openSmartphone('home'); });
  bindClick('mob-btn-wheel', () => { ctx.AudioSys.init(); ui.toggleRadialWheel(); });
  bindClick('mob-btn-menu',  () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openGameMenu(); });
  bindClick('mob-loc-pill',  () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) openContextualMap(); });
  bindClick('mob-fest-pill', () => {
    ctx.AudioSys.init();
    const g = ctx.game;
    if (g.started && (g.todaShift || g.medMission || g.ecoPatrol || g.delivery)) ui.quitActiveShift();
  });
  bindClick('mob-d-bag',     () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); ui.toggleMobileDrawer(false); if (ctx.game.started && !ctx.activeDialogue) ui.openBagMenu(); });
  bindClick('mob-d-skills',  () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); ui.toggleMobileDrawer(false); if (ctx.game.started && !ctx.activeDialogue) ui.openSkillsAndHearts(); });
  bindClick('mob-d-map',     () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); ui.toggleMobileDrawer(false); if (ctx.game.started && !ctx.activeDialogue) openContextualMap(); });
  bindClick('mob-d-save',    () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); ui.toggleMobileDrawer(false); if (ctx.game.started && !ctx.activeDialogue) ui.openSaveManager(); });
  bindClick('btn-cam-mob',   () => { if (ctx.game.started && !ctx.activeModal) cycleCamera(); });
  bindClick('btn-ride-mob',  () => { ctx.AudioSys.init(); if (ctx.game.started && !ctx.activeModal) toggleRide(); });

  bindClick('gps-clear', () => { ctx.gpsPin = null; ctx.AudioSys.sfxClick(); });
  bindClick('rad-close', () => ui.toggleRadialWheel(false));
  bindClick('radial-overlay', (e) => { if (e.target.id === 'radial-overlay') ui.toggleRadialWheel(false); });
  document.querySelectorAll('.radial-btn').forEach(btn => btn.addEventListener('click', () => {
    const act = btn.dataset.rad; ui.toggleRadialWheel(false);
    if (act === 'phone') ui.openSmartphone('home');
    else if (act === 'map') openContextualMap();
    else if (act === 'ride') toggleRide();
    else if (act === 'bag') ui.openBagMenu();
    else if (act === 'skills') ui.openSkillsAndHearts();
    else if (act === 'story') ui.openQuestMenu();
    else if (act === 'cam') cycleCamera();
    else if (act === 'photo') togglePhotoMode();
    else if (act === 'gfx') ui.openGfxPanel();
    else if (act === 'save') ui.openSaveManager();
    else if (act === 'menu') ui.openGameMenu();
  }));
  bindClick('btn-save', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openSaveManager(); });
  bindClick('btn-photo', () => { ctx.AudioSys.init(); togglePhotoMode(); });
  bindClick('btn-gfx', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openGfxPanel(); });
  bindClick('pm-filter', () => cyclePhotoFilter());
  bindClick('pm-snap', () => snapPhotoPostcard());
  const pmSun = document.getElementById('pm-sun');
  if (pmSun) pmSun.addEventListener('input', (e) => { ctx.game.timeMin = Number(e.target.value); ui.updateHUD(); });
  bindClick('pm-bars', () => { ctx.AudioSys.sfxClick(); document.body.classList.toggle('cinema-bars'); });
  bindClick('pm-exit', () => togglePhotoMode());
  bindClick('btn-cam', () => cycleCamera());
  bindClick('btn-weather-toggle', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); const ws = ['sunny', 'rain', 'typhoon', 'brownout']; ctx.game.weather = ws[(ws.indexOf(ctx.game.weather) + 1) % 4]; ui.addToast(`🌦️ Weather: ${ctx.game.weather.toUpperCase()}`, 'gold'); ui.updateHUD(); });
  bindClick('btn-audio', () => ctx.AudioSys.toggle());
  bindClick('btn-skip-commute', () => ui.finishCommuterRide());
  bindClick('modal-close-btn', () => {
    const btn = document.getElementById('modal-close-btn');
    const isForfeit = !!(btn && btn.dataset.forfeit === '1');
    if (isForfeit) ctx.AudioSys.sfxBad(); else ctx.AudioSys.sfxClick();
    ui.closeModal();
    if (isForfeit) ui.addToast('🏳️ Quit ongoing game — potential gains forfeited.', 'warn');
  });

  const setMode = (m) => {
    ctx.selectedMode = m;
    document.getElementById('opt-mode-story').classList.toggle('active-opt', m === 'story');
    document.getElementById('opt-mode-sandbox').classList.toggle('active-opt', m === 'sandbox');
    document.getElementById('diff-row').style.opacity = m === 'sandbox' ? '0.45' : '1';
  };
  const setDiff = (d) => {
    ctx.selectedDiff = d;
    ['easy', 'normal', 'hard'].forEach(k => document.getElementById('opt-diff-' + k).classList.toggle('active-opt', k === d));
  };
  document.getElementById('opt-mode-story').addEventListener('click', () => setMode('story'));
  document.getElementById('opt-mode-sandbox').addEventListener('click', () => setMode('sandbox'));
  document.getElementById('opt-diff-easy').addEventListener('click', () => setDiff('easy'));
  document.getElementById('opt-diff-normal').addEventListener('click', () => setDiff('normal'));
  document.getElementById('opt-diff-hard').addEventListener('click', () => setDiff('hard'));

  const contBtn = document.getElementById('btn-continue-game');
  const syncTitleSaveBtns = () => {
    const meta = getSlotMeta('auto');
    if (meta && contBtn) {
      contBtn.style.display = 'inline-block';
      contBtn.textContent = `▶ CONTINUE (Day ${meta.day || 1} · ₱${Math.round(meta.money || 0).toLocaleString()})`;
    } else if (contBtn) {
      contBtn.style.display = 'none';
    }
  };
  ui.syncTitleSaveBtns = syncTitleSaveBtns;
  syncTitleSaveBtns();
  restoreMissingFromIDB().then((restored) => {
    if (restored > 0) {
      syncTitleSaveBtns();
      if (ui.addToast) ui.addToast(`🛡️ Restored ${restored} save slot(s) from browser IndexedDB backup!`, 'gold');
    }
  });
  const titleCloudBtn = document.getElementById('btn-title-cloud');
  if (titleCloudBtn) {
    titleCloudBtn.addEventListener('click', () => {
      ctx.AudioSys.init(); ctx.AudioSys.sfxClick();
      ui.openSaveManager(true);
    });
  }

  document.getElementById('btn-start-game').addEventListener('click', () => {
    ctx.AudioSys.init(); ctx.AudioSys.sfxGood();
    const hadSave = !!getSlotMeta('auto');
    ctx.game = defaultState(ctx.selectedMode, ctx.selectedDiff);
    ctx.game.started = true;
    ctx.displayedMoney = ctx.game.money;
    ctx.lastTrackedMoney = ctx.game.money;
    resetPlayerAccessories();
    // Write fresh Day 1 state cleanly to autosave so launching New Game starts completely fresh!
    saveGame('auto');
    syncTitleSaveBtns();
    ctx.world.syncSceneMode(); ctx.world.syncRideMesh(); ctx.world.syncBahayRenoMeshes();
    ctx.world.syncTownUpgrades(); ctx.world.applyPlayerOutfit(); ctx.world.spawnDailyCollectibles();
    if (ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
    if (ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();
    if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
    if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
    document.body.classList.remove('on-title');
    document.getElementById('title-screen').style.display = 'none';
    ui.syncMobileControlMode();
    ui.updateHUD();
    ui.syncHudLayout();
    if (hadSave) ui.addToast('🆕 Started a completely fresh Day 1 game!', 'gold');
    if (ctx.game.mode === 'story' && ui.playActCutscene) {
      ui.playActCutscene(1, 'intro');
    } else {
      ui.showMessengerPopup('👩🏽', 'Nanay Rosa', 'Magandang hapon, Jun-Jun! Explore the expanded 2× Maligaya Crossing, curved Ilog Maligaya, East Rotonda, or relax in your Backyard Farm!');
    }
  });

  contBtn.addEventListener('click', () => {
    ctx.AudioSys.init(); ctx.AudioSys.sfxGood();
    if (loadFromSlot('auto')) {
      ctx.game.started = true;
      ctx.world.spawnDailyCollectibles();
      if (ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
      if (ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();
      if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
      if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
      document.body.classList.remove('on-title');
      document.getElementById('title-screen').style.display = 'none';
      ui.syncMobileControlMode();
      ui.updateHUD();
      ui.syncHudLayout();
    }
  });
}

function bootstrap() {
  ctx.game = defaultState();
  const ui = createHudSystem(clearAllKeys);
  ctx.ui = ui;
  ctx.AudioSys = createAudioSystem(() => ctx.game, ui.addToast);
  loadGfxPrefs();
  ctx.world = createWorld();
  ctx.minigames = createMinigames();
  attachModalsAndInteractions(ui);

  ctx.world.init3DScene();
  setupControls();
  ctx.world.spawnDailyCollectibles();
  ctx.world.applyPlayerOutfit();
  ctx.world.syncPlayerAccessories();
  ctx.world.syncRideMesh();
  ctx.world.syncBahayRenoMeshes();
  ctx.world.syncTownUpgrades();
  if (ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
  if (ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();
  if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
  if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
  ui.applyGfxSettings();
  ui.syncMobileControlMode();
  ui.updateHUD();
  ui.syncHudLayout();

  window.addEventListener('resize', () => { ctx.world.resize3D(); ctx._dirty3D = true; ui.syncHudLayout(); });
  window.addEventListener('blur', () => { clearAllKeys(); lastTime = 0; });
  window.addEventListener('focus', () => { clearAllKeys(); lastTime = 0; });
  document.addEventListener('visibilitychange', () => {
    clearAllKeys();
    lastTime = 0;
    ctx.AudioSys.handleVisibility(document.hidden);
  });

  // Expose lightweight runtime inspection API for automated smoke tests & telemetry
  window.__MALIGAYA__ = {
    getState: () => ctx.game,
    getGfx: () => ctx.gfxSettings,
    getAcc: () => ctx.playerAccState,
    getMobileCtrl: () => ctx.mobileControlMode,
    setMobileCtrl: (mode) => { ctx.mobileControlMode = mode; ui.syncMobileControlMode(); },
    getRenderStats: () => {
      const pf = ctx.world.postFX && ctx.world.postFX.lastStats;
      return {
        calls: (pf && pf.calls > 0) ? pf.calls : ctx.world.renderer.info.render.calls,
        triangles: (pf && pf.triangles > 0) ? pf.triangles : ctx.world.renderer.info.render.triangles,
        geometries: ctx.world.renderer.info.memory.geometries,
        textures: ctx.world.renderer.info.memory.textures,
        postFXActive: !!(pf && pf.active)
      };
    },
    teleport: (x, z, camAngle = 0) => {
      ctx.debugCamLock = false;
      ctx.game.player.x = x; ctx.game.player.z = z; ctx.game.player.y = 0;
      ctx.game.camAngle = camAngle;
    },
    enterScene: (mode, sx, sz) => {
      ctx.debugCamLock = false;
      ctx.game.sceneMode = mode;
      ctx.game.player.x = sx; ctx.game.player.z = sz; ctx.game.player.y = 0;
      ctx.game.camAngle = 0;
      ctx.world.syncSceneMode();
      if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
      if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
      if (ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();
      ui.updateHUD();
    },
    syncAll: () => {
      ctx.world.syncTownUpgrades();
      ctx.world.syncBahayRenoMeshes();
      ctx.world.syncRideMesh();
      if (ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
      if (ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();
      if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
      if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
      ui.updateHUD();
    },
    syncFarm: () => { if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes(); },
    syncMuseum: () => { if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes(); },
    setTimeMin: (m) => { ctx.game.timeMin = m; ui.updateHUD(); },
    setWeather: (wx) => { ctx.game.weather = wx; ui.updateHUD(); },
    setFestival: (id) => { ctx.game.festivalOverride = id; ui.updateHUD(); },
    setCamera: (x, y, z, lx, ly, lz) => {
      ctx.debugCamLock = true;
      ctx.world.camera.position.set(x, y, z);
      ctx.world.camera.lookAt(lx, ly, lz);
      renderFrame();
    },
    getLampStats: () => ({
      totalPools: (ctx.world.lampGroundPools || []).length,
      litPools: (ctx.world.lampGroundPools || []).filter(p => p.visible).length,
      totalCones: (ctx.world.lampCones || []).length,
      litCones: (ctx.world.lampCones || []).filter(c => c.visible).length,
      totalHalos: (ctx.world.lampHalos || []).length,
      litHalos: (ctx.world.lampHalos || []).filter(h => h.visible).length,
      hasSkyShader: !!ctx.world.skyShaderMat,
      hasWaterShader: !!ctx.world.waterShaderMat,
      hasPostFX: !!(ctx.world.postFX && ctx.world.postFX.supported),
      postFXActive: !!(ctx.world.postFX && ctx.world.postFX.lastStats && ctx.world.postFX.lastStats.active),
      bloomStrength: (ctx.world.postFX && ctx.world.postFX.lastStats) ? ctx.world.postFX.lastStats.bloom : 0,
      godRays: (ctx.world.postFX && ctx.world.postFX.lastStats) ? ctx.world.postFX.lastStats.godRays : 0,
      hasWetPuddleShader: !!ctx.world.wetPuddleMat,
      puddleCount: (ctx.world.rainPuddles || []).length,
      visiblePuddles: (ctx.world.rainPuddles || []).filter(p => p.visible).length,
      windShaderCount: ctx.world.windShaderCount || 0,
      todaBeaconVis: !!(ctx.world.todaBeacon && ctx.world.todaBeacon.visible),
      todaNpcVis: !!(ctx.world.todaPickupNpc && ctx.world.todaPickupNpc.visible),
      cityExpanded: !!ctx.world.cityExpanded,
      expansionShopCount: ctx.world.expansionShopCount || 0,
      expansionHouseCount: ctx.world.expansionHouseCount || 0,
      expansionTreeCount: ctx.world.expansionTreeCount || 0,
      expansionNpcCount: ctx.world.expansionNpcCount || 0,
      expansionVehicleCount: ctx.world.expansionVehicleCount || 0,
      riverWaterDepth: getRiverWaterDepth(ctx.game.player.x, ctx.game.player.z, false),
      playerMeshY: ctx.world.playerMesh ? ctx.world.playerMesh.position.y : 0
    }),
    getRiverCenterZ: (x) => getRiverCenterZ(x),
    getRiverWaterDepth: (x, z, veh = false) => getRiverWaterDepth(x, z, veh),
    getRiverClearance: (x, z) => getRiverClearance(x, z),
    getRoadClearance: (x, z) => getRoadSpatialIndex().getMinRoadClearance(x, z),
    getQaAudit: () => ctx.world.qaAudit || null,
    getRoutineStats: () => (ctx.world.ambientRoutines ? ctx.world.ambientRoutines.counts : null),
    openSaveManager: (fromTitle = false) => ui.openSaveManager && ui.openSaveManager(fromTitle),
    renderCam: (px, py, pz, lx, ly, lz) => {
      const w = ctx.world;
      w.camera.position.set(px, py, pz);
      w.camera.lookAt(lx, ly, lz);
      w.camera.updateMatrixWorld();
      renderFrame();
    },
    toggleRide: () => ui.toggleRide && ui.toggleRide(),
    quitActiveShift: () => ui.quitActiveShift && ui.quitActiveShift(),
    triggerRandomBubble: () => ui.triggerRandomNpcBubble && ui.triggerRandomNpcBubble(),
    getNearby: () => ctx.nearbyTarget,
    stepOnce: () => update(0.016),
    renderNow: () => renderFrame()
  };

  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
