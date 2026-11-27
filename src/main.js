// =========================================================================
// MALIGAYA CROSSING - PHILIPPINES SIMULATOR — MAIN ENTRY & GAME LOOP
// =========================================================================

import {
  TOWN_MIN_X, TOWN_MAX_X, TOWN_MIN_Z, TOWN_MAX_Z,
  DIFFICULTIES, LOCATIONS, MALL_STALLS, BAHAY_SPOTS, CAMPUS_SPOTS,
  CBD_SPOTS, BAGUIO_SPOTS, CHURCH_SPOTS, FARM_SPOTS, MUSEUM_SPOTS,
  CREEK_FISH_SPOTS, INTERIOR_CAM_BOUNDS
} from './data.js';
import { createAudioSystem } from './audio.js';
import {
  ctx, clamp, defaultState, saveGame, loadFromSlot, getSlotMeta, loadGfxPrefs,
  unlockAch, gainXP, resetPlayerAccessories
} from './state.js';
import { createWorld } from './world/town.js';
import { createHudSystem } from './ui/hud.js';
import { attachModalsAndInteractions } from './ui/modals.js';
import { createMinigames } from './minigames/index.js';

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

function clearAllKeys() {
  ctx.keys.left = false;
  ctx.keys.right = false;
  ctx.keys.forward = false;
  ctx.keys.back = false;
  ctx.keys.jump = false;
  ctx.keys.rotL = false;
  ctx.keys.rotR = false;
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
  if (riding) {
    lb.legL.rotation.x = -0.6; lb.legR.rotation.x = -0.6;
    lb.armL.rotation.x = -0.7; lb.armR.rotation.x = -0.7;
    return;
  }
  const sw = moving ? Math.sin(phase) * 0.6 : 0;
  lb.legL.rotation.x = sw; lb.legR.rotation.x = -sw;
  lb.armL.rotation.x = -sw * 0.75; lb.armR.rotation.x = sw * 0.75;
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
    if (g.sceneMode === 'town') {
      const ph = g.timeMin / 60;
      w.updateSkyDome(ph, g.weather);
      const sAng = ((ph - 6) / 13) * Math.PI;
      w.sunLight.position.set(g.player.x + Math.cos(sAng) * 35, Math.max(10, Math.sin(sAng) * 45), g.player.z + 20);
      w.sunMesh.visible = ph >= 6.0 && ph < 18.2;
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

  // Ambient world motion (always alive even on title flyover!)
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
    if (w.burnhamLakeMesh) w.burnhamLakeMesh.material.color.setHex(Math.sin(tNow * 2.2) > 0 ? 0x0284c7 : 0x0ea5e9);
    w.swanBoats.forEach(sb => {
      sb.ang += dt * sb.speed;
      sb.mesh.position.set(Math.cos(sb.ang) * sb.rad, 0.08 + Math.sin(tNow * 3 + sb.ang) * 0.04, -2 + Math.sin(sb.ang) * sb.rad);
      sb.mesh.rotation.y = -sb.ang;
    });
    w.baguioMist.forEach(ms => { ms.mesh.position.x += ms.speed * dt; if (ms.mesh.position.x > 34) ms.mesh.position.x = -34; });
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
    w.sampayanClothes.forEach((cl, i) => { cl.rotation.x = Math.sin(tNow * 2.2 + i) * 0.14; });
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
    if (w.lrtTrainGroup) { w.lrtTrainGroup.position.x += dt * 24; if (w.lrtTrainGroup.position.x > 145) w.lrtTrainGroup.position.x = -165; }
    const windMult = g.weather === 'typhoon' ? 3.5 : (g.weather === 'rain' ? 2.0 : 1.0);
    w.swayPalms.forEach((cr, i) => { cr.rotation.z = Math.sin(tNow * 1.8 * windMult + i) * 0.08 * windMult; });
    if (w.flagBannerGroup) w.flagBannerGroup.rotation.y = Math.sin(tNow * 3.2 * windMult) * 0.22 * windMult;
    w.mayaBirds.forEach(b => {
      const d = Math.hypot(g.player.x - b.mesh.position.x, g.player.z - b.mesh.position.z);
      if (d < 4.5) b.flyY = Math.min(4.5, b.flyY + dt * 7);
      else b.flyY = Math.max(0, b.flyY - dt * 2.5);
      b.mesh.position.y = 0.22 + b.flyY + (b.flyY > 0.1 ? Math.sin(tNow * 18 + b.phase) * 0.2 : Math.abs(Math.sin(tNow * 4 + b.phase)) * 0.12);
    });
    if (w.ferrisWheelMesh) w.ferrisWheelMesh.rotation.z += dt * 0.45;
    if (w.waterRippleTex) w.waterRippleTex.offset.x = (tNow * 0.12) % 1;
    w.sampaguitaGarlands.forEach((sg, si) => { sg.rotation.x = Math.sin(tNow * 5.2 + si) * 0.28; });
    w.banderitaFlags.forEach((fl, fi) => { fl.rotation.z = Math.sin(tNow * 3.5 + fi * 0.5) * 0.25; });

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

  // Movement & Physics
  if (keys.rotL) g.camAngle -= dt * 2.1;
  if (keys.rotR) g.camAngle += dt * 2.1;

  let speed = (g.sceneMode === 'town' && g.weather === 'typhoon' && !g.gear.payong) ? 7.5 : 12.2;
  if (g.gear.tsinelas) speed *= 1.2;
  speed *= (1 + g.skills.tibay * 0.08);
  const tuneMult = g.bikeTuned ? 1.2 : 1.0;
  if (g.sceneMode === 'town' && g.riding === 'bmx') speed *= 1.65 * tuneMult;
  if (g.sceneMode === 'town' && g.riding === 'ebike') speed *= 2.15 * tuneMult;

  let inX = 0, inZ = 0;
  if (keys.left) inX -= 1;
  if (keys.right) inX += 1;
  if (keys.forward) inZ -= 1;
  if (keys.back) inZ += 1;
  if (inX !== 0 || inZ !== 0) {
    const len = Math.hypot(inX, inZ); inX /= len; inZ /= len;
    const cos = Math.cos(g.camAngle), sin = Math.sin(g.camAngle);
    const wx = inX * cos + inZ * sin, wz = -inX * sin + inZ * cos;
    p.vx = wx * speed; p.vz = wz * speed; p.yaw = Math.atan2(wx, wz); p.walkPhase += dt * 11;
  } else {
    p.vx *= 0.72; p.vz *= 0.72;
    if (Math.abs(p.vx) < 0.1) p.vx = 0;
    if (Math.abs(p.vz) < 0.1) p.vz = 0;
  }
  if (keys.jump && p.onGround) { p.vy = 11.2; p.onGround = false; ctx.AudioSys.sfxJump(); }
  p.vy -= 28 * dt;

  if (g.sceneMode === 'mall')        { p.x = clamp(p.x + p.vx * dt, -19, 19); p.z = clamp(p.z + p.vz * dt, -19, 19); resolveCollisions(p, w.mallColliders); }
  else if (g.sceneMode === 'bahay')  { p.x = clamp(p.x + p.vx * dt, -10.5, 10.5); p.z = clamp(p.z + p.vz * dt, -9.5, 9.8); resolveCollisions(p, w.bahayColliders); }
  else if (g.sceneMode === 'campus') { p.x = clamp(p.x + p.vx * dt, -13.5, 13.5); p.z = clamp(p.z + p.vz * dt, -11.5, 11.8); resolveCollisions(p, w.campusColliders); }
  else if (g.sceneMode === 'cbd')    { p.x = clamp(p.x + p.vx * dt, -26, 26); p.z = clamp(p.z + p.vz * dt, -22, 22); resolveCollisions(p, w.cbdColliders); }
  else if (g.sceneMode === 'baguio') { p.x = clamp(p.x + p.vx * dt, -26, 26); p.z = clamp(p.z + p.vz * dt, -22, 20); resolveCollisions(p, w.baguioColliders); }
  else if (g.sceneMode === 'church') { p.x = clamp(p.x + p.vx * dt, -12.5, 12.5); p.z = clamp(p.z + p.vz * dt, -14.5, 15.2); resolveCollisions(p, w.churchColliders); }
  else if (g.sceneMode === 'farm')   { p.x = clamp(p.x + p.vx * dt, -28.5, 28.5); p.z = clamp(p.z + p.vz * dt, -21.5, 22.5); resolveCollisions(p, w.farmColliders); }
  else if (g.sceneMode === 'museum') { p.x = clamp(p.x + p.vx * dt, -14.8, 14.8); p.z = clamp(p.z + p.vz * dt, -14.8, 15.2); resolveCollisions(p, w.museumColliders); }
  else { p.x = clamp(p.x + p.vx * dt, TOWN_MIN_X, TOWN_MAX_X); p.z = clamp(p.z + p.vz * dt, TOWN_MIN_Z, TOWN_MAX_Z); resolveCollisions(p, w.townColliders); }
  p.y += p.vy * dt;
  if (p.y <= 0) { p.y = 0; p.vy = 0; p.onGround = true; }

  // Player Mesh, Gear & Accessories
  w.playerMesh.visible = g.camMode !== 3;
  w.playerMesh.position.set(p.x, p.y + (g.riding && g.sceneMode === 'town' ? 0.35 : 0), p.z);
  w.playerMesh.rotation.y = p.yaw;
  animateLimbs(w.playerMesh, p.walkPhase, (Math.abs(p.vx) > 0.5 || Math.abs(p.vz) > 0.5) && p.onGround, !!(g.riding && g.sceneMode === 'town'));
  w.playerUmbrella.visible = ((g.sceneMode === 'town' || g.sceneMode === 'farm') && (g.weather === 'rain' || g.weather === 'typhoon') && g.gear.payong);

  const pSpd = Math.hypot(p.vx, p.vz);
  if (g.riding === 'bmx' && pSpd > 0.4) w.bikeWheels.forEach(wh => { wh.rotation.x += pSpd * dt * 2.4; });
  if (g.riding === 'ebike' && pSpd > 0.4) w.ebikeWheels.forEach(wh => { wh.rotation.x += pSpd * dt * 2.8; });
  if (w.playerGearMeshes.headphones) w.playerGearMeshes.headphones.visible = (ctx.AudioSys.enabled && (ctx.AudioSys.trackMode !== 'auto' || g.outfit === 'hoodie'));
  if (w.playerGearMeshes.book) w.playerGearMeshes.book.visible = (!!g.gear.reviewer && !g.riding && !ctx.phoneModalOpen);
  if (w.playerGearMeshes.phone) w.playerGearMeshes.phone.visible = ctx.phoneModalOpen;

  const isStorm = g.weather === 'rain' || g.weather === 'typhoon';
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

  // TOWN LIGHTING, WEATHER, NPCS & POOLED VFX
  if (g.sceneMode === 'town') {
    const h = g.timeMin / 60;
    const isNight = h >= 18.0 || h < 6.2;
    const brownout = g.weather === 'brownout';
    // CRITICAL ANTI-REGRESSION GUARDRAIL: lampsOn & bistroOn hoisted cleanly at top!
    const lampsOn = isNight && (!brownout || g.townProj.solar);
    const bistroOn = (h >= 17.0 || h < 6.4) && !brownout;

    w.balutMesh.visible = (h >= 17.0 || h < 4.5);
    if (w.bagsakanGroup) w.bagsakanGroup.visible = (g.day % 7 === 0);
    w.peryaBooth.visible = isNight;
    w.floodWaterMesh.visible = g.weather === 'typhoon';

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

    w.updateSkyDome(h, g.weather);
    w.skyDome.position.set(p.x, 0, p.z);
    const fogHex = isStorm ? (isNight ? 0x0f172a : 0x64748b) : (h < 7.5 ? 0xfdba74 : (h < 16.5 ? 0x93c5fd : (h < 18.8 ? 0xea580c : 0x0f172a)));
    w.targetFogCol.setHex(fogHex);
    if (g.lightningAlpha > 0) { g.lightningAlpha = Math.max(0, g.lightningAlpha - dt * 2.5); w.scene.fog.color.setHex(0xffffff); }
    else w.scene.fog.color.lerp(w.targetFogCol, Math.min(1, dt * 1.8));
    if (w.roadMatRef) { w.roadMatRef.shininess = isStorm ? 95 : 10; w.roadMatRef.specular.setHex(isStorm ? 0x93c5fd : 0x111111); }

    const sunAng = ((h - 6) / 13) * Math.PI;
    w.sunLight.position.set(p.x + Math.cos(sunAng) * 35, Math.max(10, Math.sin(sunAng) * 45), p.z + 20);
    w.sunLight.target.position.set(p.x, 0, p.z);

    let tSunI = 1.05, tHemiI = 0.52, tAmbI = 0.14, tSunHex = 0xfff1c9;
    if (isNight) { tSunI = 0.14; tSunHex = 0x6384c8; tHemiI = brownout ? 0.10 : 0.18; tAmbI = brownout ? 0.05 : 0.09; }
    else if (isStorm) { tSunI = 0.48; tSunHex = 0x94a3b8; tHemiI = 0.34; tAmbI = 0.12; }
    else if (h < 7.5) { tSunI = 0.92; tSunHex = 0xffb86c; tHemiI = 0.44; tAmbI = 0.14; }
    else if (h >= 16.5 && h < 18.8) { tSunI = 0.95; tSunHex = 0xff7b3a; tHemiI = 0.38; tAmbI = 0.14; }
    const lSpd = Math.min(1, dt * 2.2);
    w.sunLight.intensity += (tSunI - w.sunLight.intensity) * lSpd;
    w.hemiLight.intensity += (tHemiI - w.hemiLight.intensity) * lSpd;
    w.ambientLight.intensity += (tAmbI - w.ambientLight.intensity) * lSpd;
    w.targetSunCol.setHex(tSunHex); w.sunLight.color.lerp(w.targetSunCol, lSpd);

    w.rainPuddles.forEach(pd => { pd.visible = isStorm || (isNight && g.day % 2 === 0); });
    const goldenHr = !isStorm && ((h >= 6.0 && h <= 8.2) || (h >= 16.2 && h <= 18.3));
    w.sunBeams.forEach(bm => { bm.visible = goldenHr && ctx.gfxSettings.vfx; });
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

    w.sunMesh.visible = !isNight && !isStorm;
    w.sunMesh.position.set(p.x - Math.cos(sunAng) * 65, Math.sin(sunAng) * 48 + 4, -58);
    if (w.sunHaloSprite) { w.sunHaloSprite.visible = w.sunMesh.visible; w.sunHaloSprite.position.copy(w.sunMesh.position); }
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
    w.moonMesh.position.set(p.x + 28, 36, -58);
    if (w.moonHaloSprite) { w.moonHaloSprite.visible = w.moonMesh.visible; w.moonHaloSprite.position.copy(w.moonMesh.position); }
    if (w.starFieldPoints) { w.starFieldPoints.visible = isNight && !isStorm; w.starFieldPoints.position.set(p.x, 0, p.z); w.starFieldPoints.rotation.y += dt * 0.008; }
    if (w.dustMotes) { w.dustMotes.visible = goldenHr && ctx.gfxSettings.vfx; w.dustMotes.position.y = Math.sin(tNow * 0.6) * 0.4; }
    w.lampHalos.forEach(lh => { lh.visible = lampsOn; });
    w.skylineWinMats.forEach((wm, i) => wm.color.setHex(isNight ? (Math.sin(tNow * 2 + i) > -0.7 ? 0xfde047 : 0x38bdf8) : 0x334155));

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
    w.porchLightMats.forEach(pm => pm.color.setHex(bistroOn ? 0xfde047 : 0x64748b));
    if (w.karinTvMat) w.karinTvMat.color.setHex([0x38bdf8, 0x4ade80, 0xfef08a, 0xf472b6][Math.floor(tNow * 4) % 4]);

    // Pooled Typhoon Wind Debris
    if (g.weather === 'typhoon' && ctx.gfxSettings.vfx && Math.random() < dt * 8) {
      w.particles.spawnWindDebris(p.x - 28, 1.0 + Math.random() * 6, p.z + (Math.random() - 0.5) * 26);
    }

    w.lampBulbMaterials.forEach(m => m.color.setHex(lampsOn ? (g.townProj.solar ? 0xe0f2fe : 0xfff3bf) : 0x6c757d));
    w.bistroBulbs.forEach(bm => bm.color.setHex(bistroOn ? 0xfde047 : 0x94a3b8));
    w.courtFloodMats.forEach(fm => fm.color.setHex(bistroOn ? 0xfef9c3 : 0x94a3b8));
    const clCol = isStorm ? 0x94a3b8 : ((h >= 16.2 && h <= 18.4) || (h >= 6.0 && h <= 7.8) ? 0xffcba4 : (isNight ? 0x334155 : 0xffffff));
    if (w.cloudMeshes[0] && w.cloudMeshes[0].mesh.children[0]) w.cloudMeshes[0].mesh.children[0].material.color.setHex(clCol);

    w.lampCones.forEach(cn => { cn.visible = lampsOn; });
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

    // Dynamic Nearest-4 Streetlamp Point Lights across ALL town streets, avenues & creek!
    lampNearestTimer -= dt;
    if (lampsOn && w.allLampPositions && w.allLampPositions.length >= 4) {
      if (lampNearestTimer <= 0) {
        lampNearestTimer = 0.35;
        const ranked = w.allLampPositions
          .map(lp => ({ lp, d2: (lp.x - p.x) * (lp.x - p.x) + (lp.z - p.z) * (lp.z - p.z) }))
          .sort((a, b) => a.d2 - b.d2);
        w.streetPointLights.forEach((pl, i) => {
          const hit = ranked[i];
          if (hit) { pl.position.set(hit.lp.x, 7.2, hit.lp.z); pl.intensity = 2.4; }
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
      if (g.day === 6) {
        fiestaFwTimer -= dt;
        if (fiestaFwTimer <= 0) {
          fiestaFwTimer = 4.5 + Math.random() * 3;
          w.launchFireworkBurst((Math.random() - 0.5) * 22, 16 + Math.random() * 6, 8 + (Math.random() - 0.5) * 10);
        }
      }
    }
  }

  // Dynamic Bike Speed FOV & Smooth Camera with Interior Wall-Avoidance!
  const targetFov = ctx.gfxSettings.fov + (g.riding && pSpd > 6 ? Math.min(8, (pSpd - 6) * 0.6) : 0);
  if (Math.abs(w.camera.fov - targetFov) > 0.05) {
    w.camera.fov += (targetFov - w.camera.fov) * Math.min(1, dt * 6);
    w.camera.updateProjectionMatrix();
  }

  if (ctx.debugCamLock) {
    // Hold deterministic inspection camera until enterScene/teleport/clearCameraLock
  } else if (g.camMode === 3) {
    const eyeY = p.y + 1.85 + (g.riding && g.sceneMode === 'town' ? 0.35 : 0);
    w.camera.position.set(p.x, eyeY, p.z);
    w.camera.lookAt(p.x - Math.sin(g.camAngle) * 12, eyeY - 0.35, p.z - Math.cos(g.camAngle) * 12);
  } else {
    const isOutdoor = g.sceneMode === 'town' || g.sceneMode === 'farm';
    const baseDist = !isOutdoor ? 12.5 : (g.camMode === 0 ? 18 : (g.camMode === 1 ? 24 : 10));
    const dist = ctx.activeDialogue ? baseDist * 0.68 : baseDist;
    const height = !isOutdoor ? 7.5 : (g.camMode === 0 ? 10.5 : (g.camMode === 1 ? 18 : 4.8));
    const desiredX = p.x + Math.sin(g.camAngle) * dist;
    const desiredY = p.y + (ctx.activeDialogue ? height * 0.72 : height);
    const desiredZ = p.z + Math.cos(g.camAngle) * dist;

    const bounds = INTERIOR_CAM_BOUNDS[g.sceneMode];
    if (bounds) {
      computeSafeInteriorCamPos(p.x, p.y, p.z, desiredX, desiredY, desiredZ, bounds, w.tmpCamVec);
    } else {
      w.tmpCamVec.set(desiredX, desiredY, desiredZ);
    }
    w.camera.position.lerp(w.tmpCamVec, 0.15);
    w.camera.lookAt(p.x, p.y + 1.6, p.z);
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

  // Proximity Interaction Detection
  ctx.nearbyTarget = null;
  if (g.sceneMode === 'mall') {
    for (const st of MALL_STALLS) { if (Math.hypot(p.x - st.x, p.z - st.z) < Math.max(st.w, st.d) * 0.72 + 2.2) { ctx.nearbyTarget = { type: 'mallstall', obj: st, label: `[F] ${st.action}` }; break; } }
  } else if (g.sceneMode === 'bahay') {
    for (const sp of BAHAY_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 3.4) { ctx.nearbyTarget = { type: 'bahayspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (g.sceneMode === 'campus') {
    for (const sp of CAMPUS_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 3.6) { ctx.nearbyTarget = { type: 'campusspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (g.sceneMode === 'cbd') {
    for (const sp of CBD_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 5.0) { ctx.nearbyTarget = { type: 'cbdspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (g.sceneMode === 'baguio') {
    for (const sp of BAGUIO_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 5.0) { ctx.nearbyTarget = { type: 'baguiospot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (g.sceneMode === 'church') {
    for (const sp of CHURCH_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 4.4) { ctx.nearbyTarget = { type: 'churchspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (g.sceneMode === 'museum') {
    for (const sp of MUSEUM_SPOTS) { if (Math.hypot(p.x - sp.x, p.z - sp.z) < 4.6) { ctx.nearbyTarget = { type: 'museumspot', obj: sp, label: `[F] ${sp.label}` }; break; } }
  } else if (g.sceneMode === 'farm') {
    for (const sp of FARM_SPOTS) {
      const r = ['farm_plots', 'farm_orchard', 'farm_pond', 'farm_pasture'].includes(sp.id) ? 5.8 : 4.4;
      if (Math.hypot(p.x - sp.x, p.z - sp.z) < r) { ctx.nearbyTarget = { type: 'farmspot', obj: sp, label: `[F] ${sp.label}` }; break; }
    }
    if (!ctx.nearbyTarget && Math.abs(p.x) < 9.5 && p.z > -9.5 && p.z < 8.8) {
      const sp = FARM_SPOTS.find(s => s.id === 'farm_plots');
      if (sp) ctx.nearbyTarget = { type: 'farmspot', obj: sp, label: `[F] ${sp.label}` };
    }
  } else {
    for (const t of w.trikeMeshes) { if (Math.hypot(p.x - t.mesh.position.x, p.z - t.mesh.position.z) < 4.6) { ctx.nearbyTarget = { type: 'vehicle', name: t.name, fare: 15, label: `[F] Para! Ride ${t.name}` }; break; } }
    if (!ctx.nearbyTarget) { for (const j of w.jeepMeshes) { if (Math.hypot(p.x - j.mesh.position.x, p.z - j.mesh.position.z) < 5.6) { ctx.nearbyTarget = { type: 'vehicle', name: j.name, fare: 13, label: `[F] Para! Ride ${j.name}` }; break; } } }
    if (!ctx.nearbyTarget && Math.hypot(p.x - g.taho.x, p.z - g.taho.z) < 3.0) ctx.nearbyTarget = { type: 'taho', label: '[F] Bumili ng Taho (₱20)' };
    else if (!ctx.nearbyTarget && w.farmGatePos && Math.hypot(p.x - w.farmGatePos.x, p.z - w.farmGatePos.z) < 4.4) ctx.nearbyTarget = { type: 'farm_gate', label: '[F] 🌾 Enter Big Backyard Farm (Bukid ni Jun-Jun)!' };
    else if (!ctx.nearbyTarget && w.balutMesh && w.balutMesh.visible && Math.hypot(p.x - (-13.8), p.z - 18.8) < 4.2) ctx.nearbyTarget = { type: 'balut_cart', label: '[F] 🥚 Dusk Balut, Penoy & Chicharon Kariton' };
    else if (!ctx.nearbyTarget && w.bagsakanGroup && w.bagsakanGroup.visible && Math.hypot(p.x - (-9.5), p.z - 15.6) < 4.5) ctx.nearbyTarget = { type: 'bagsakan', label: '[F] 🏆 Sunday Barangay Bagsakan Harvest Contest!' };
    else if (!ctx.nearbyTarget && Math.hypot(p.x - g.aspin.x, p.z - g.aspin.z) < 2.8) ctx.nearbyTarget = { type: 'aspin', label: g.petAdopted ? '[F] Pet Companion Bantay 🐕' : '[F] Pet / Adopt Bantay the Aspin 🐕' };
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
        const isStall = ['videoke', 'ihaw', 'mybiz', 'halohalo', 'flowers', 'buko', 'baitshop'].includes(loc.id);
        const doorZ = loc.z + (loc.face === 'south' ? loc.d / 2 + 2.0 : -(loc.d / 2 + 2.0));
        const hit = isStall
          ? (Math.hypot(p.x - loc.x, p.z - loc.z) < Math.max(loc.w, loc.d) * 0.72 + 2.6)
          : (Math.abs(p.x - loc.x) < Math.max(4.0, loc.w * 0.58) && Math.abs(p.z - doorZ) < 3.8);
        if (hit) { ctx.nearbyTarget = { type: 'loc', obj: loc, label: `[F] ${loc.action}` }; break; }
      }
    }
    if (!ctx.nearbyTarget && (g.gear.bug_net || g.creativeMode)) {
      if (Math.hypot(p.x, p.z - 10) < 9.5) ctx.nearbyTarget = { type: 'bug_catch', zone: 'plaza', label: '[F] 🦋 Swing Lambat Bug Net (Plaza Butterflies / Fireflies!)' };
      else if (Math.abs(p.z - 51.5) < 5.5) ctx.nearbyTarget = { type: 'bug_catch', zone: 'creek', label: '[F] 🦋 Swing Lambat Bug Net (Creekside Dragonflies!)' };
    }
  }

  // GPS Compass Bar & 3D Cyan Waypoint Beam
  const gpsBar = document.getElementById('gps-compass');
  const activeTarget = g.delivery
    ? { name: (g.delivery.phase === 'pickup' ? '📦 ' + g.delivery.fromName : '🛵 ' + g.delivery.toName), x: (g.delivery.phase === 'pickup' ? g.delivery.fromX : g.delivery.toX), z: (g.delivery.phase === 'pickup' ? g.delivery.fromZ : g.delivery.toZ), isPin: false }
    : (ctx.gpsPin ? { name: '📍 ' + ctx.gpsPin.name, x: ctx.gpsPin.x, z: ctx.gpsPin.z, isPin: true } : null);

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

  // Context-Aware Action Card
  const hint = document.getElementById('interact-hint');
  if (ctx.nearbyTarget) {
    hint.style.display = 'block';
    const raw = ctx.nearbyTarget.label.replace(/^\[F\]\s*/, '');
    const title = ctx.nearbyTarget.obj && ctx.nearbyTarget.obj.name ? ctx.nearbyTarget.obj.name : raw;
    const sub = ctx.nearbyTarget.obj && ctx.nearbyTarget.obj.action ? ctx.nearbyTarget.obj.action : 'Press [F] or Tap to interact';
    hint.innerHTML = `<div class="act-card-row"><span class="act-keycap">F</span><div><div class="act-title">${title}</div><div class="act-sub">${sub}</div></div></div>`;
  } else hint.style.display = 'none';

  // Throttled HUD (~8 FPS) & Minimap (~12 FPS)
  fpsHudAcc += dt; if (fpsHudAcc >= 0.12) { fpsHudAcc = 0; ui.updateHUD(); }
  fpsMmAcc += dt; if (fpsMmAcc >= 0.08) { fpsMmAcc = 0; ui.renderMinimap(); }
}

// Crash-safe requestAnimationFrame loop
function loop(ts) {
  rafId = requestAnimationFrame(loop);
  if (!lastTime) lastTime = ts;
  const dt = Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  try {
    update(dt);
    ctx.world.renderer.render(ctx.world.scene, ctx.world.camera);
  } catch (err) {
    console.error('Frame error:', err);
  }
}

function togglePhotoMode() {
  if (!ctx.game.started || ctx.activeModal || ctx.activeDialogue) return;
  ctx.photoMode = !ctx.photoMode;
  clearAllKeys();
  const hide = ctx.photoMode ? 'none' : '';
  ['hud', 'quest-strip', 'minimap-box', 'touch-controls', 'interact-hint'].forEach(id => {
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
    ctx.world.renderer.render(ctx.world.scene, ctx.world.camera);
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
  if (g.sceneMode !== 'town') { ctx.ui.addToast('Bawal mag-bike sa loob ng gusali!', 'warn'); return; }
  if (!g.rides.bmx && !g.rides.ebike) { ctx.ui.addToast('Bumili muna ng BMX/E-Bike kay Mang Tony!', 'warn'); return; }
  if (g.riding) { g.riding = null; ctx.AudioSys.sfxClick(); }
  else {
    g.riding = g.rides.ebike ? 'ebike' : 'bmx';
    unlockAch('bike_king');
    ctx.AudioSys.sfxBikeBell();
    ctx.ui.addToast(`🚲 Riding ${g.riding.toUpperCase()}!`, 'gold');
  }
  ctx.world.syncRideMesh();
}

function setupControls() {
  const ui = ctx.ui;
  const keys = ctx.keys;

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
      const fb = document.getElementById('ih-flip') || document.getElementById('bk-shoot') || document.getElementById('bl-hit');
      if (fb && ctx.activeModal) { e.preventDefault(); fb.click(); return; }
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
    if (k === 'c' && g.started && !ctx.activeModal) { g.camMode = (g.camMode + 1) % 4; ui.addToast(`🎥 Camera: ${['Third-Person 360°', 'Isometric', 'Close-Up', 'First-Person POV'][g.camMode]}`, 'gold'); }
    if ((k === 'i' || k === 'b') && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openBagMenu(); }
    if (k === 'j' && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openQuestMenu(); }
    if (['1', '2', '3', '4'].includes(k) && ctx.activeModal) { const b = document.querySelector(`[data-mg-key="${k}"]`); if (b) b.click(); }
    // M stays strictly mapped to Full-Screen GPS Map (never silent mute!)
    if (k === 'm' && g.started && !ctx.activeDialogue) { if (ctx.activeModal) ui.closeModal(); else ui.openFullMap('all', 'town'); }
    if (k === 'escape') {
      if (ctx.photoMode) { togglePhotoMode(); return; }
      if (ctx.radialOpen) { ui.toggleRadialWheel(false); return; }
      if (ctx.activeModal && document.getElementById('modal-close-btn').style.display !== 'none') { ui.closeModal(); return; }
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

  let dragging = false, lastX = 0;
  const cEl = document.getElementById('gameCanvas');
  cEl.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; });
  window.addEventListener('pointermove', (e) => { if (!dragging || !ctx.game.started || ctx.game.paused) return; ctx.game.camAngle -= (e.clientX - lastX) * 0.008; lastX = e.clientX; });
  window.addEventListener('pointerup', () => { dragging = false; });

  const bindHold = (id, keyName) => {
    const el = document.getElementById(id); if (!el) return;
    const dn = (ev) => { ev.preventDefault(); ctx.AudioSys.init(); keys[keyName] = true; el.classList.add('pressed'); };
    const up = (ev) => { ev.preventDefault(); keys[keyName] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
  };
  bindHold('btn-left', 'left'); bindHold('btn-right', 'right'); bindHold('btn-up', 'forward');
  bindHold('btn-down', 'back'); bindHold('btn-jump', 'jump'); bindHold('btn-rot-l', 'rotL'); bindHold('btn-rot-r', 'rotR');

  document.getElementById('btn-act').addEventListener('click', () => { ctx.AudioSys.init(); ui.handleInteract(); });
  document.getElementById('interact-hint').addEventListener('click', () => { ctx.AudioSys.init(); ui.handleInteract(); });
  document.getElementById('btn-phone').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openSmartphone('home'); });
  document.getElementById('btn-skills').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openSkillsAndHearts(); });
  document.getElementById('btn-ride').addEventListener('click', () => { ctx.AudioSys.init(); if (ctx.game.started && !ctx.activeModal) toggleRide(); });
  document.getElementById('btn-bag').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openBagMenu(); });
  document.getElementById('btn-quest').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openQuestMenu(); });
  document.getElementById('btn-map').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openFullMap('all', 'town'); });
  document.getElementById('minimap-box').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openFullMap('all', 'town'); });
  document.getElementById('btn-wheel').addEventListener('click', () => { ctx.AudioSys.init(); ui.toggleRadialWheel(); });
  document.getElementById('btn-zen').addEventListener('click', () => { ctx.AudioSys.init(); ui.toggleZenHud(); });
  document.getElementById('zen-restore-btn').addEventListener('click', () => { ctx.AudioSys.init(); ui.toggleZenHud(); });
  document.getElementById('btn-help').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openControlsSheet(); });
  document.getElementById('btn-menu').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openGameMenu(); });
  document.getElementById('gps-clear').addEventListener('click', () => { ctx.gpsPin = null; ctx.AudioSys.sfxClick(); });
  document.getElementById('rad-close').addEventListener('click', () => ui.toggleRadialWheel(false));
  document.getElementById('radial-overlay').addEventListener('click', (e) => { if (e.target.id === 'radial-overlay') ui.toggleRadialWheel(false); });
  document.querySelectorAll('.radial-btn').forEach(btn => btn.addEventListener('click', () => {
    const act = btn.dataset.rad; ui.toggleRadialWheel(false);
    if (act === 'phone') ui.openSmartphone('home');
    else if (act === 'map') ui.openFullMap('all', 'town');
    else if (act === 'ride') toggleRide();
    else if (act === 'bag') ui.openBagMenu();
    else if (act === 'skills') ui.openSkillsAndHearts();
    else if (act === 'photo') togglePhotoMode();
    else if (act === 'gfx') ui.openGfxPanel();
    else if (act === 'menu') ui.openGameMenu();
  }));
  document.getElementById('btn-save').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openSaveManager(); });
  document.getElementById('btn-photo').addEventListener('click', () => { ctx.AudioSys.init(); togglePhotoMode(); });
  document.getElementById('btn-gfx').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); if (ctx.game.started && !ctx.activeDialogue) ui.openGfxPanel(); });
  document.getElementById('pm-filter').addEventListener('click', () => cyclePhotoFilter());
  document.getElementById('pm-snap').addEventListener('click', () => snapPhotoPostcard());
  document.getElementById('pm-sun').addEventListener('input', (e) => { ctx.game.timeMin = Number(e.target.value); ui.updateHUD(); });
  document.getElementById('pm-bars').addEventListener('click', () => { ctx.AudioSys.sfxClick(); document.body.classList.toggle('cinema-bars'); });
  document.getElementById('pm-exit').addEventListener('click', () => togglePhotoMode());
  document.getElementById('btn-cam').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); ctx.game.camMode = (ctx.game.camMode + 1) % 4; ui.addToast(`🎥 Camera: ${['Third-Person 360°', 'Isometric', 'Close-Up', 'First-Person POV'][ctx.game.camMode]}`, 'gold'); });
  document.getElementById('btn-weather-toggle').addEventListener('click', () => { ctx.AudioSys.init(); ctx.AudioSys.sfxClick(); const ws = ['sunny', 'rain', 'typhoon', 'brownout']; ctx.game.weather = ws[(ws.indexOf(ctx.game.weather) + 1) % 4]; ui.addToast(`🌦️ Weather: ${ctx.game.weather.toUpperCase()}`, 'gold'); ui.updateHUD(); });
  document.getElementById('btn-audio').addEventListener('click', () => ctx.AudioSys.toggle());
  document.getElementById('btn-skip-commute').addEventListener('click', () => ui.finishCommuterRide());
  document.getElementById('modal-close-btn').addEventListener('click', () => { ctx.AudioSys.sfxClick(); ui.closeModal(); });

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

  document.getElementById('btn-start-game').addEventListener('click', () => {
    ctx.AudioSys.init(); ctx.AudioSys.sfxGood();
    ctx.game = defaultState(ctx.selectedMode, ctx.selectedDiff);
    ctx.game.started = true;
    ctx.displayedMoney = ctx.game.money;
    ctx.lastTrackedMoney = ctx.game.money;
    resetPlayerAccessories();
    ctx.world.syncSceneMode(); ctx.world.syncRideMesh(); ctx.world.syncBahayRenoMeshes();
    ctx.world.syncTownUpgrades(); ctx.world.applyPlayerOutfit(); ctx.world.spawnDailyCollectibles();
    if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
    if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
    document.body.classList.remove('on-title');
    document.getElementById('title-screen').style.display = 'none';
    ui.updateHUD();
    ui.syncHudLayout();
    ui.showMessengerPopup('👩🏽', 'Nanay Rosa', 'Magandang hapon, Jun-Jun! Visit your Big Backyard Farm behind Bahay #14, explore the 10 new shops, or press [M] for the GPS Map!');
  });

  const contBtn = document.getElementById('btn-continue-game');
  if (getSlotMeta('auto')) contBtn.style.display = 'inline-block';
  contBtn.addEventListener('click', () => {
    ctx.AudioSys.init(); ctx.AudioSys.sfxGood();
    if (loadFromSlot('auto')) {
      ctx.game.started = true;
      ctx.world.spawnDailyCollectibles();
      if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
      if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
      document.body.classList.remove('on-title');
      document.getElementById('title-screen').style.display = 'none';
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
  if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
  if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
  ui.applyGfxSettings();
  ui.updateHUD();
  ui.syncHudLayout();

  window.addEventListener('resize', () => { ctx.world.resize3D(); ui.syncHudLayout(); });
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
    getRenderStats: () => ({
      calls: ctx.world.renderer.info.render.calls,
      triangles: ctx.world.renderer.info.render.triangles,
      geometries: ctx.world.renderer.info.memory.geometries,
      textures: ctx.world.renderer.info.memory.textures
    }),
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
      ui.updateHUD();
    },
    syncFarm: () => { if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes(); },
    syncMuseum: () => { if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes(); },
    setTimeMin: (m) => { ctx.game.timeMin = m; ui.updateHUD(); },
    setCamera: (x, y, z, lx, ly, lz) => {
      ctx.debugCamLock = true;
      ctx.world.camera.position.set(x, y, z);
      ctx.world.camera.lookAt(lx, ly, lz);
      ctx.world.renderer.render(ctx.world.scene, ctx.world.camera);
    },
    renderNow: () => ctx.world.renderer.render(ctx.world.scene, ctx.world.camera)
  };

  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
