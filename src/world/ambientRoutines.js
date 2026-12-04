// =========================================================================
// 24-HOUR AMBIENT LIVING TOWN ROUTINES — BATCH 4
// - 5:00–8:00 AM: Dawn Metro Aide Street Sweepers (Hi-Vis Vests, Salakot & Walis Tingting!)
// - 6:30–8:45 AM & 3:30–5:15 PM: Filipino School Kids Walking in Uniforms + Backpacks!
// - 8:30 AM–2:30 PM: Palengke Market Shoppers Carrying Woven Bayong Baskets!
// - 10:00 AM–4:30 PM: Interactive Roving 3D Sorbetes ("Dirty Ice Cream") Cart!
// - 4:30–6:30 PM: Golden-Hour Plaza Zumba Dancers & Rotonda Sunset Joggers!
// - 6:30–11:30 PM: Evening Karaoke Barkada Crowd (Mic, Disco Glow, Rising Notes) & Ihaw Diners!
// - 10:30 PM–5:00 AM: Late-Night Barangay Tanod Patrol with Sweeping 3D Flashlight Cones!
// =========================================================================

import { ROTONDA_CENTER, getRoadSpatialIndex } from './riverMath.js';
import { makeSignTexture } from './textures.js';

/**
 * Returns human-readable ambient routine badge for current hour [0..24].
 */
export function getActiveRoutineSummary(hour) {
  if (hour >= 5.0 && hour < 6.5)  return { id: 'sweepers', icon: '🧹', label: 'Dawn Street Sweepers' };
  if (hour >= 6.5 && hour < 8.75) return { id: 'school_am', icon: '🎒', label: 'Morning School Rush' };
  if (hour >= 8.75 && hour < 10.0) return { id: 'palengke', icon: '🧺', label: 'Palengke Market Morning' };
  if (hour >= 10.0 && hour < 15.5) return { id: 'sorbetes', icon: '🍦', label: 'Sorbetes Cart Out!' };
  if (hour >= 15.5 && hour < 16.5) return { id: 'school_pm', icon: '🎒', label: 'School Dismissal' };
  if (hour >= 16.5 && hour < 18.5) return { id: 'zumba',    icon: '💃', label: 'Sunset Zumba & Joggers' };
  if (hour >= 18.5 && hour < 21.5) return { id: 'karaoke',  icon: '🎤', label: 'Evening Karaoke & Ihaw' };
  return { id: 'tanod_night', icon: '🔦', label: 'Night Tanod Patrol' };
}

function animateRoutineLimbs(npc, phase, moving, waveArms = false) {
  const L = npc.userData && npc.userData.limbs;
  if (!L) return;
  if (waveArms) {
    L.armL.rotation.x = -2.2 + Math.sin(phase * 1.4) * 0.45;
    L.armR.rotation.x = -2.2 + Math.cos(phase * 1.4) * 0.45;
    L.legL.rotation.x = Math.sin(phase) * 0.18;
    L.legR.rotation.x = -Math.sin(phase) * 0.18;
    return;
  }
  const s = moving ? Math.sin(phase) : 0;
  L.armL.rotation.x = s * 0.65;
  L.armR.rotation.x = -s * 0.65;
  L.legL.rotation.x = -s * 0.72;
  L.legR.rotation.x = s * 0.72;
}

export function buildAmbientTownRoutines(w) {
  const grp = new THREE.Group();
  const { buildVoxelPerson } = w;
  const roadIdx = getRoadSpatialIndex();

  const state = {
    group: grp,
    sweepers: [],
    schoolKids: [],
    palengkeShoppers: [],
    sorbetes: null,
    zumbaDancers: [],
    joggers: [],
    karaokeGroup: null,
    karaokeCrowd: [],
    karaokeNotes: [],
    karaokeDiscoMat: null,
    ihawDiners: [],
    nightTanods: [],
    lastRoutineId: null,
    counts: {}
  };

  const woodM = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const bristleM = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  const salakotM = new THREE.MeshLambertMaterial({ color: 0xca8a04 });
  const bayongM = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  const bayongLeafM = new THREE.MeshLambertMaterial({ color: 0x22c55e });
  const silverM = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const darkM = new THREE.MeshLambertMaterial({ color: 0x1e293b });

  // -----------------------------------------------------------------------
  // 1. DAWN METRO AIDE STREET SWEEPERS (5:00 AM – 8:00 AM)
  // -----------------------------------------------------------------------
  const sweeperRoutes = [
    { kind: 'line', x0: -56, z0: -15.4, x1: -20, z1: -15.4, spd: 2.1 },
    { kind: 'line', x0: 14,  z0: -15.4, x1: 52,  z1: -15.4, spd: 2.0 },
    { kind: 'line', x0: -56, z0: 19.6,  x1: -22, z1: 19.6,  spd: 2.2 },
    { kind: 'orbit', cx: ROTONDA_CENTER.x, cz: ROTONDA_CENTER.z, rad: ROTONDA_CENTER.outerR + 0.85, spd: 0.12 },
    { kind: 'spline', splineId: 'avenida_rizal', sideOff: -(8.4 * 0.5 + 0.85), t0: 0.35, t1: 0.65, spd: 0.014 }
  ];
  sweeperRoutes.forEach((rt, i) => {
    const npc = buildVoxelPerson({ shirt: 0xf97316, pants: 0x1e293b, skin: i % 2 ? 0xc68642 : 0xb5743c });
    // Conical Filipino Salakot Hat + High-Vis Reflective Vest Stripe + Walis Tingting Broom!
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.30, 12), salakotM);
    hat.position.y = 2.42;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.312, 0.295, 0.14, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    stripe.scale.set(1.06, 1.0, 0.80);
    stripe.position.y = 1.16;
    const broom = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.55, 5), woodM);
    handle.position.y = 0.78;
    const brush = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 6), bristleM);
    brush.position.y = 0.18;
    broom.add(handle, brush);
    broom.position.set(0.42, 0.12, 0.42);
    broom.rotation.x = 0.45;
    npc.add(hat, stripe, broom);
    npc.visible = false;
    grp.add(npc);

    const curveObj = rt.splineId ? roadIdx.splineCurves[rt.splineId] : null;
    state.sweepers.push({
      mesh: npc, broom, route: rt, curve: curveObj ? curveObj.curve : null,
      t: (i * 0.23) % 1, dir: 1, ang: i * 1.4, phase: i * 1.3
    });
  });

  // -----------------------------------------------------------------------
  // 2. 7:00 AM SCHOOL KIDS RUSH & AFTERNOON DISMISSAL (6:30–8:45 AM & 3:30–5:15 PM)
  // -----------------------------------------------------------------------
  const packCols = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899, 0x22c55e, 0xa855f7, 0xf97316, 0x06b6d4];
  const kidRoutes = [
    { x0: -60, z0: 20.0,  x1: 48,  z1: 20.0,  t0: 0.12, spd: 3.1 },
    { x0: -58, z0: 19.3,  x1: 50,  z1: 19.3,  t0: 0.15, spd: 3.1 },
    { x0: -18, z0: 29.8,  x1: 56,  z1: 29.8,  t0: 0.25, spd: 3.3 },
    { x0: -16, z0: 30.4,  x1: 58,  z1: 30.4,  t0: 0.28, spd: 3.3 },
    { x0: 5.2, z0: 1.5,   x1: 5.2, z1: 44.0,  t0: 0.20, spd: 2.9 },
    { x0: 5.8, z0: 2.0,   x1: 5.8, z1: 44.5,  t0: 0.24, spd: 2.9 },
    { x0: -86.6, z0: -4,  x1: -86.6, z1: 44,  t0: 0.35, spd: 3.0 },
    { x0: 86.6,  z0: -4,  x1: 86.6,  z1: 44,  t0: 0.55, spd: 3.0 }
  ];
  kidRoutes.forEach((kr, i) => {
    // Crisp White Polo Uniform + Navy Pants/Skirt + Colorful School Backpack!
    const kid = buildVoxelPerson({ shirt: 0xf8fafc, pants: 0x1e3a8a, skin: i % 2 ? 0xd49a6a : 0xc68642, pack: packCols[i % packCols.length] });
    kid.scale.set(0.78, 0.78, 0.78);
    kid.visible = false;
    grp.add(kid);
    state.schoolKids.push({ mesh: kid, route: kr, t: kr.t0, dir: 1, phase: i * 1.1 });
  });

  // -----------------------------------------------------------------------
  // 3. PALENGKE MORNING MARKET SHOPPERS (8:30 AM – 2:30 PM)
  // -----------------------------------------------------------------------
  const shopShirtCols = [0xf472b6, 0x38bdf8, 0x4ade80, 0xfbbf24];
  [
    { x0: -72, z0: -4.2,  x1: -28, z1: -4.2,  spd: 2.2 },
    { x0: -56, z0: -15.6, x1: -22, z1: -15.6, spd: 2.0 },
    { x0: -70, z0: 19.6,  x1: -36, z1: 19.6,  spd: 2.3 },
    { x0: -20, z0: -4.2,  x1: 24,  z1: -4.2,  spd: 2.1 }
  ].forEach((sr, i) => {
    const npc = buildVoxelPerson({ shirt: shopShirtCols[i], pants: 0x334155, skin: i % 2 ? 0xc68642 : 0xb5743c });
    // Woven Filipino Bayong Market Basket filled with fresh greens!
    const bayong = new THREE.Group();
    const bBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.24), bayongM);
    const bVeg = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), bayongLeafM);
    bVeg.position.y = 0.26;
    bayong.add(bBody, bVeg);
    bayong.position.set(-0.42, 0.65, 0.14);
    npc.add(bayong);
    npc.visible = false;
    grp.add(npc);
    state.palengkeShoppers.push({ mesh: npc, route: sr, t: (i * 0.28) % 1, dir: i % 2 ? 1 : -1, phase: i * 1.5 });
  });

  // -----------------------------------------------------------------------
  // 4. INTERACTIVE ROVING 3D SORBETES ("DIRTY ICE CREAM") CART (10:00 AM – 4:30 PM)
  // -----------------------------------------------------------------------
  const sorbGrp = new THREE.Group();
  const sBlueM = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const sRedM = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  const sYlwM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const sCartBody = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.92, 0.96), sBlueM);
  sCartBody.position.set(0, 0.78, 0); sCartBody.castShadow = true;
  const sStripe1 = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.22, 1.00), sYlwM); sStripe1.position.set(0, 0.95, 0);
  const sStripe2 = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.18, 1.00), sRedM); sStripe2.position.set(0, 0.54, 0);
  const sTop = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.10, 1.04), silverM); sTop.position.set(0, 1.28, 0);
  // 3 Stainless-steel Ice Cream Canister Lids (Cheese, Ube, Mango!)
  [-0.44, 0, 0.44].forEach(lx => {
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.08, 10), silverM);
    lid.position.set(lx, 1.37, 0);
    sorbGrp.add(lid);
  });
  // Striped Tropical Cart Umbrella + Signboard
  const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 6), silverM);
  sPole.position.set(0, 2.25, -0.15);
  const sUmb = new THREE.Mesh(new THREE.ConeGeometry(1.32, 0.56, 8), sRedM);
  sUmb.position.set(0, 3.25, -0.15);
  const sUmbTrim = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.07, 6, 16), sYlwM);
  sUmbTrim.rotation.x = Math.PI / 2; sUmbTrim.position.set(0, 2.98, -0.15);
  const sSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 0.44),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🍦 SORBETES · ₱15', '#1e3a8a', '#fde047', '#f43f5e'), side: THREE.DoubleSide })
  );
  sSign.position.set(0, 1.68, 0.54);
  // Spoked Cart Wheels
  const sWheels = [];
  [-0.58, 0.58].forEach(wx => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.10, 10), woodM);
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.36, 0.52);
    const wh2 = wh.clone(); wh2.position.z = -0.52;
    sorbGrp.add(wh, wh2);
    sWheels.push(wh, wh2);
  });
  // Manong Sorbetero pushing the cart + ringing brass bell!
  const manong = buildVoxelPerson({ shirt: 0x38bdf8, pants: 0x1e293b, skin: 0xb5743c });
  const mHat = new THREE.Mesh(new THREE.ConeGeometry(0.50, 0.28, 12), salakotM);
  mHat.position.y = 2.42;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 6), sYlwM);
  bell.position.set(0.42, 1.32, 0.38);
  manong.add(mHat, bell);
  manong.position.set(-1.25, 0, 0);
  manong.rotation.y = Math.PI / 2;
  sorbGrp.add(sCartBody, sStripe1, sStripe2, sTop, sPole, sUmb, sUmbTrim, sSign, manong);
  sorbGrp.position.set(2.0, 0, 19.2);
  sorbGrp.visible = false;
  grp.add(sorbGrp);
  state.sorbetes = { mesh: sorbGrp, vendor: manong, bell, wheels: sWheels, x: 2.0, z: 19.2, dir: 1, bellTimer: 4, phase: 0 };

  // -----------------------------------------------------------------------
  // 5. GOLDEN-HOUR PLAZA ZUMBA & SUNSET JOGGERS (4:30 PM – 6:30 PM)
  // -----------------------------------------------------------------------
  const zumbaCols = [0xec4899, 0x22c55e, 0xfacc15, 0x38bdf8];
  [-5.2, -1.8, 1.8, 5.2].forEach((zx, i) => {
    const npc = buildVoxelPerson({ shirt: zumbaCols[i], pants: 0x0f172a, skin: i % 2 ? 0xd49a6a : 0xc68642 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.042, 6, 16), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    band.rotation.x = Math.PI / 2;
    band.position.y = 2.12;
    npc.add(band);
    npc.position.set(zx, 0, 15.8);
    npc.rotation.y = Math.PI;
    npc.visible = false;
    grp.add(npc);
    state.zumbaDancers.push({ mesh: npc, baseX: zx, phase: i * 0.7 });
  });

  // 4 Sunset Joggers looping Plaza Perimeter & East Rotonda!
  [
    { cx: 0,  cz: 10, rx: 13.4, rz: 9.2,  ang: 0.4, spd: 0.46, col: 0xf97316 },
    { cx: 0,  cz: 10, rx: 13.4, rz: 9.2,  ang: 3.5, spd: 0.48, col: 0x22c55e },
    { cx: ROTONDA_CENTER.x, cz: ROTONDA_CENTER.z, rx: ROTONDA_CENTER.outerR + 0.9, rz: ROTONDA_CENTER.outerR + 0.9, ang: 1.0, spd: 0.28, col: 0x38bdf8 },
    { cx: ROTONDA_CENTER.x, cz: ROTONDA_CENTER.z, rx: ROTONDA_CENTER.outerR + 0.9, rz: ROTONDA_CENTER.outerR + 0.9, ang: 4.1, spd: 0.30, col: 0xf43f5e }
  ].forEach((jg, i) => {
    const npc = buildVoxelPerson({ shirt: jg.col, pants: 0x1e293b, skin: i % 2 ? 0xc68642 : 0xd49a6a });
    npc.visible = false;
    grp.add(npc);
    state.joggers.push({ mesh: npc, ...jg, phase: i * 1.3 });
  });

  // -----------------------------------------------------------------------
  // 6. EVENING KARAOKE BARKADA CROWD (6:30 PM – 11:30 PM) & IHAW-IHAW DINERS
  // -----------------------------------------------------------------------
  const karGrp = new THREE.Group();
  karGrp.position.set(-26, 0, 4.2);
  // Subtle pulsing disco ground light pool outside Kanto Rhythm Videoke!
  const discoMat = new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending });
  const discoPool = new THREE.Mesh(new THREE.CircleGeometry(3.8, 16), discoMat);
  discoPool.rotation.x = -Math.PI / 2; discoPool.position.y = 0.06;
  karGrp.add(discoPool);
  state.karaokeDiscoMat = discoMat;

  // Lead Singer holding microphone + 4 cheering Barkada friends!
  const karSpecs = [
    { x: 0,    z: 0.2,  rot: 0,     shirt: 0xf43f5e, isSinger: true },
    { x: -1.9, z: -0.5, rot: 0.72,  shirt: 0x38bdf8, isSinger: false },
    { x: -0.9, z: -1.3, rot: 0.28,  shirt: 0xfacc15, isSinger: false },
    { x: 1.0,  z: -1.3, rot: -0.28, shirt: 0x4ade80, isSinger: false },
    { x: 2.0,  z: -0.5, rot: -0.72, shirt: 0xc084fc, isSinger: false }
  ];
  karSpecs.forEach((ks, i) => {
    const npc = buildVoxelPerson({ shirt: ks.shirt, pants: 0x1e293b, skin: i % 2 ? 0xd49a6a : 0xc68642 });
    npc.position.set(ks.x, 0, ks.z);
    npc.rotation.y = ks.rot;
    if (ks.isSinger) {
      const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.34, 6), darkM);
      mic.position.set(0.32, 1.48, 0.32); mic.rotation.x = 0.7;
      const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), silverM);
      micHead.position.set(0.32, 1.62, 0.44);
      npc.add(mic, micHead);
    } else {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 5), new THREE.MeshBasicMaterial({ color: ks.shirt }));
      stick.position.set(0.38, 1.85, 0.16);
      npc.add(stick);
    }
    karGrp.add(npc);
    state.karaokeCrowd.push({ mesh: npc, isSinger: ks.isSinger, phase: i * 1.1 });
  });

  // 6 Rising Colorful Musical Notes floating above Kanto Videoke!
  const noteCols = [0xfde047, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c, 0xc084fc];
  for (let ni = 0; ni < 6; ni++) {
    const ng = new THREE.Group();
    const nm = new THREE.MeshBasicMaterial({ color: noteCols[ni] });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), nm);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), nm); stem.position.set(0.10, 0.22, 0);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.06), nm); flag.position.set(0.20, 0.40, 0);
    ng.add(head, stem, flag);
    karGrp.add(ng);
    state.karaokeNotes.push({ mesh: ng, phase: ni * 1.05, offX: (ni - 2.5) * 0.72 });
  }
  karGrp.visible = false;
  grp.add(karGrp);
  state.karaokeGroup = karGrp;

  // 3 Evening Ihaw-Ihaw Street-Food Diners outside Kuya Boy's (x = -16, z = -17.4)
  [
    { x: -17.8, z: -17.4, rot: 2.75, shirt: 0xfb923c },
    { x: -16.0, z: -16.9, rot: Math.PI, shirt: 0x38bdf8 },
    { x: -14.2, z: -17.4, rot: -2.75, shirt: 0x4ade80 }
  ].forEach((dn, i) => {
    const npc = buildVoxelPerson({ shirt: dn.shirt, pants: 0x1e293b, skin: i % 2 ? 0xc68642 : 0xd49a6a });
    npc.position.set(dn.x, 0, dn.z);
    npc.rotation.y = dn.rot;
    npc.visible = false;
    grp.add(npc);
    state.ihawDiners.push({ mesh: npc, phase: i * 1.4 });
  });

  // -----------------------------------------------------------------------
  // 7. LATE-NIGHT BARANGAY TANOD FLASHLIGHT PATROL (10:30 PM – 5:00 AM)
  // -----------------------------------------------------------------------
  const flashBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  });
  const flashConeGeo = new THREE.ConeGeometry(0.95, 4.4, 8, 1, true);
  [
    { kind: 'line', x0: -42, z0: -15.4, x1: 42, z1: -15.4, spd: 2.3 },
    { kind: 'line', x0: -56, z0: 65.2,  x1: 56, z1: 65.2,  spd: 2.4 },
    { kind: 'orbit', cx: ROTONDA_CENTER.x, cz: ROTONDA_CENTER.z, rad: ROTONDA_CENTER.outerR + 0.9, spd: 0.14 }
  ].forEach((rt, i) => {
    const npc = buildVoxelPerson({ shirt: 0x1d4ed8, pants: 0x0f172a, hat: 0x1e3a8a, skin: i % 2 ? 0xb5743c : 0xc68642 });
    const torch = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 6), darkM);
    body.rotation.x = Math.PI / 2;
    const beam = new THREE.Mesh(flashConeGeo, flashBeamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.z = 2.35;
    torch.add(body, beam);
    torch.position.set(0.36, 1.12, 0.34);
    npc.add(torch);
    npc.visible = false;
    grp.add(npc);
    state.nightTanods.push({ mesh: npc, torch, route: rt, t: (i * 0.37) % 1, dir: 1, ang: i * 2.1, phase: i * 1.2 });
  });

  w.townGroup.add(grp);
  w.ambientRoutines = state;
  return state;
}

/**
 * Updates all 24-hour ambient town life routines every frame based on game timeMin & weather.
 */
export function updateAmbientTownRoutines(w, g, dt, tNow, onAngelus, onSorbetesBell) {
  const ar = w.ambientRoutines;
  if (!ar) return;
  const h = g.timeMin / 60;
  const isTown = g.sceneMode === 'town';
  const isTyphoon = g.weather === 'typhoon';
  ar.group.visible = isTown;
  if (!isTown) return;

  // 1. Dawn Street Sweepers (5:00 AM – 8:00 AM, pause during severe typhoon)
  const sweepActive = !isTyphoon && h >= 5.0 && h < 8.0;
  let visSweepers = 0;
  ar.sweepers.forEach((sw) => {
    sw.mesh.visible = sweepActive;
    if (!sweepActive) return;
    visSweepers++;
    sw.phase += dt * 6.5;
    if (sw.route.kind === 'line') {
      const len = Math.hypot(sw.route.x1 - sw.route.x0, sw.route.z1 - sw.route.z0) || 1;
      sw.t += sw.dir * (sw.route.spd / len) * dt;
      if (sw.t >= 1) { sw.t = 1; sw.dir = -1; }
      if (sw.t <= 0) { sw.t = 0; sw.dir = 1; }
      const x = sw.route.x0 + (sw.route.x1 - sw.route.x0) * sw.t;
      const z = sw.route.z0 + (sw.route.z1 - sw.route.z0) * sw.t;
      sw.mesh.position.set(x, 0, z);
      sw.mesh.rotation.y = Math.atan2((sw.route.x1 - sw.route.x0) * sw.dir, (sw.route.z1 - sw.route.z0) * sw.dir);
    } else if (sw.route.kind === 'orbit') {
      sw.ang += sw.route.spd * dt;
      sw.mesh.position.set(sw.route.cx + Math.cos(sw.ang) * sw.route.rad, 0, sw.route.cz + Math.sin(sw.ang) * sw.route.rad);
      sw.mesh.rotation.y = Math.atan2(-Math.sin(sw.ang), Math.cos(sw.ang));
    } else if (sw.curve) {
      sw.t += sw.dir * sw.route.spd * dt;
      if (sw.t >= sw.route.t1) { sw.t = sw.route.t1; sw.dir = -1; }
      if (sw.t <= sw.route.t0) { sw.t = sw.route.t0; sw.dir = 1; }
      const p = sw.curve.getPoint(sw.t);
      const tan = sw.curve.getTangent(sw.t);
      const nl = Math.hypot(tan.x, tan.z) || 1;
      sw.mesh.position.set(p.x + (-tan.z / nl) * sw.route.sideOff, 0, p.z + (tan.x / nl) * sw.route.sideOff);
      sw.mesh.rotation.y = Math.atan2(tan.x * sw.dir, tan.z * sw.dir);
    }
    sw.broom.rotation.z = Math.sin(sw.phase * 1.4) * 0.42;
    animateRoutineLimbs(sw.mesh, sw.phase, true);
  });

  // 2. School Kids Rush (6:30–8:45 AM heading to Pamantasan; 3:30–5:15 PM heading home!)
  const schoolMorning = !isTyphoon && h >= 6.5 && h < 8.75;
  const schoolAfternoon = !isTyphoon && h >= 15.5 && h < 17.25;
  const schoolActive = schoolMorning || schoolAfternoon;
  let visKids = 0;
  ar.schoolKids.forEach((sk) => {
    sk.mesh.visible = schoolActive;
    if (!schoolActive) return;
    visKids++;
    const dirSign = schoolMorning ? 1 : -1;
    const len = Math.hypot(sk.route.x1 - sk.route.x0, sk.route.z1 - sk.route.z0) || 1;
    sk.t += dirSign * (sk.route.spd / len) * dt;
    if (sk.t > 1) sk.t -= 1;
    if (sk.t < 0) sk.t += 1;
    const x = sk.route.x0 + (sk.route.x1 - sk.route.x0) * sk.t;
    const z = sk.route.z0 + (sk.route.z1 - sk.route.z0) * sk.t;
    sk.phase += dt * 9.5;
    sk.mesh.position.set(x, Math.abs(Math.sin(sk.phase)) * 0.09, z);
    sk.mesh.rotation.y = Math.atan2((sk.route.x1 - sk.route.x0) * dirSign, (sk.route.z1 - sk.route.z0) * dirSign);
    animateRoutineLimbs(sk.mesh, sk.phase, true);
  });

  // 3. Palengke Shoppers (8:30 AM – 2:30 PM)
  const marketActive = !isTyphoon && h >= 8.5 && h < 14.5;
  let visShoppers = 0;
  ar.palengkeShoppers.forEach((ps) => {
    ps.mesh.visible = marketActive;
    if (!marketActive) return;
    visShoppers++;
    const len = Math.hypot(ps.route.x1 - ps.route.x0, ps.route.z1 - ps.route.z0) || 1;
    ps.t += ps.dir * (ps.route.spd / len) * dt;
    if (ps.t >= 1) { ps.t = 1; ps.dir = -1; }
    if (ps.t <= 0) { ps.t = 0; ps.dir = 1; }
    ps.phase += dt * 7.2;
    ps.mesh.position.set(ps.route.x0 + (ps.route.x1 - ps.route.x0) * ps.t, 0, ps.route.z0 + (ps.route.z1 - ps.route.z0) * ps.t);
    ps.mesh.rotation.y = Math.atan2((ps.route.x1 - ps.route.x0) * ps.dir, (ps.route.z1 - ps.route.z0) * ps.dir);
    animateRoutineLimbs(ps.mesh, ps.phase, true);
  });

  // 4. Midday Roving Sorbetes Cart (10:00 AM – 4:30 PM, dry weather!)
  const sorbActive = !isTyphoon && g.weather !== 'rain' && h >= 10.0 && h < 16.5;
  const sb = ar.sorbetes;
  if (sb) {
    sb.mesh.visible = sorbActive;
    if (sorbActive) {
      sb.x += sb.dir * 1.45 * dt;
      if (sb.x > 12.0) { sb.x = 12.0; sb.dir = -1; }
      if (sb.x < -8.5) { sb.x = -8.5; sb.dir = 1; }
      sb.mesh.position.set(sb.x, 0, sb.z);
      sb.mesh.rotation.y = sb.dir > 0 ? 0 : Math.PI;
      sb.phase += dt * 6.5;
      sb.wheels.forEach(wh => { wh.rotation.y += dt * 3.8 * sb.dir; });
      sb.bell.rotation.z = Math.sin(tNow * 14) * 0.35;
      animateRoutineLimbs(sb.vendor, sb.phase, true);
      sb.bellTimer -= dt;
      if (sb.bellTimer <= 0) {
        sb.bellTimer = 14 + Math.random() * 8;
        if (onSorbetesBell && g.started && Math.hypot(g.player.x - sb.x, g.player.z - sb.z) < 26) {
          onSorbetesBell(sb.x, sb.z);
        }
      }
    }
  }

  // 5. Golden-Hour Plaza Zumba & Sunset Joggers (4:30 PM – 6:30 PM)
  const zumbaActive = !isTyphoon && h >= 16.5 && h < 18.5;
  let visZumba = 0;
  ar.zumbaDancers.forEach((zd) => {
    zd.mesh.visible = zumbaActive;
    if (!zumbaActive) return;
    visZumba++;
    zd.phase += dt * 8.4;
    zd.mesh.position.set(zd.baseX + Math.sin(zd.phase * 0.5) * 0.42, Math.abs(Math.sin(zd.phase)) * 0.22, 15.8);
    animateRoutineLimbs(zd.mesh, zd.phase, true, true);
  });
  let visJoggers = 0;
  ar.joggers.forEach((jg) => {
    jg.mesh.visible = zumbaActive;
    if (!zumbaActive) return;
    visJoggers++;
    jg.ang += jg.spd * dt;
    jg.phase += dt * 11.2;
    const x = jg.cx + Math.cos(jg.ang) * jg.rx;
    const z = jg.cz + Math.sin(jg.ang) * jg.rz;
    jg.mesh.position.set(x, Math.abs(Math.sin(jg.phase)) * 0.11, z);
    jg.mesh.rotation.y = Math.atan2(-Math.sin(jg.ang) * jg.rx, Math.cos(jg.ang) * jg.rz);
    animateRoutineLimbs(jg.mesh, jg.phase, true);
  });

  // 6. Evening Karaoke Barkada Crowd & Ihaw-Ihaw Diners (6:30 PM – 11:30 PM)
  const karActive = !isTyphoon && h >= 18.5 && h < 23.5;
  if (ar.karaokeGroup) {
    ar.karaokeGroup.visible = karActive;
    if (karActive) {
      if (ar.karaokeDiscoMat) {
        const hue = (tNow * 0.18) % 1;
        ar.karaokeDiscoMat.color.setHSL(hue, 0.85, 0.62);
        ar.karaokeDiscoMat.opacity = 0.20 + Math.sin(tNow * 5.2) * 0.08;
      }
      ar.karaokeCrowd.forEach((kc) => {
        kc.phase += dt * (kc.isSinger ? 5.5 : 7.5);
        kc.mesh.position.y = Math.abs(Math.sin(kc.phase)) * (kc.isSinger ? 0.08 : 0.16);
        animateRoutineLimbs(kc.mesh, kc.phase, true, !kc.isSinger);
      });
      ar.karaokeNotes.forEach((kn) => {
        const cyc = (tNow * 0.55 + kn.phase) % 1;
        kn.mesh.position.set(kn.offX + Math.sin(tNow * 2.5 + kn.phase) * 0.35, 2.2 + cyc * 3.2, 0.4 + Math.cos(tNow * 2 + kn.phase) * 0.3);
        kn.mesh.rotation.y = tNow * 1.8 + kn.phase;
        const sc = Math.sin(cyc * Math.PI);
        kn.mesh.scale.setScalar(Math.max(0.01, sc * 1.15));
      });
    }
  }
  ar.ihawDiners.forEach((dn) => {
    dn.mesh.visible = karActive;
    if (!karActive) return;
    dn.phase += dt * 2.8;
    dn.mesh.position.y = Math.abs(Math.sin(dn.phase)) * 0.04;
  });

  // 7. 6:00 PM Orasyon (Simbahan Angelus Church Bell — once per day!)
  if (g.started && h >= 18.0 && h < 18.35 && g.flags && g.flags.angelusDay !== g.day) {
    g.flags.angelusDay = g.day;
    if (onAngelus) onAngelus();
  }

  // 8. Late-Night Barangay Tanod Flashlight Patrol (9:30 PM – 5:00 AM)
  const tanodActive = (h >= 21.5 || h < 5.0);
  let visTanods = 0;
  ar.nightTanods.forEach((tn) => {
    tn.mesh.visible = tanodActive;
    if (!tanodActive) return;
    visTanods++;
    tn.phase += dt * 6.4;
    if (tn.route.kind === 'line') {
      const len = Math.hypot(tn.route.x1 - tn.route.x0, tn.route.z1 - tn.route.z0) || 1;
      tn.t += tn.dir * (tn.route.spd / len) * dt;
      if (tn.t >= 1) { tn.t = 1; tn.dir = -1; }
      if (tn.t <= 0) { tn.t = 0; tn.dir = 1; }
      tn.mesh.position.set(tn.route.x0 + (tn.route.x1 - tn.route.x0) * tn.t, 0, tn.route.z0 + (tn.route.z1 - tn.route.z0) * tn.t);
      tn.mesh.rotation.y = Math.atan2((tn.route.x1 - tn.route.x0) * tn.dir, (tn.route.z1 - tn.route.z0) * tn.dir);
    } else {
      tn.ang += tn.route.spd * dt;
      tn.mesh.position.set(tn.route.cx + Math.cos(tn.ang) * tn.route.rad, 0, tn.route.cz + Math.sin(tn.ang) * tn.route.rad);
      tn.mesh.rotation.y = Math.atan2(-Math.sin(tn.ang), Math.cos(tn.ang));
    }
    tn.torch.rotation.y = Math.sin(tNow * 2.2 + tn.phase) * 0.42;
    animateRoutineLimbs(tn.mesh, tn.phase, true);
  });

  ar.counts = {
    routine: getActiveRoutineSummary(h),
    sweepers: visSweepers,
    schoolKids: visKids,
    palengkeShoppers: visShoppers,
    sorbetesActive: !!(sb && sb.mesh.visible),
    sorbetesPos: sb ? { x: +sb.x.toFixed(1), z: +sb.z.toFixed(1) } : null,
    zumbaDancers: visZumba,
    joggers: visJoggers,
    karaokeCrowd: karActive ? ar.karaokeCrowd.length : 0,
    ihawDiners: karActive ? ar.ihawDiners.length : 0,
    nightTanods: visTanods
  };
}
