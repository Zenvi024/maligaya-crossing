// =========================================================================
// WALKABLE 3D INTERIORS & INTERCITY MAPS (MALL, BAHAY, CAMPUS, CHURCH, CBD, BAGUIO)
// Uses InstancedBatcher for repeated pews, classroom desk legs & book rows!
// =========================================================================

import { MALL_STALLS, FISH_SPECIES, BUG_SPECIES, CROPS } from '../data.js';
import { ctx } from '../state.js';
import { makeTileTex, makeSignTexture, makeRoadTex } from './textures.js';
import { InstancedBatcher } from '../vfx/instancing.js';
import { buildBackyardFarm } from './farm.js';

export function buildAllInteriors(w) {
  const { scene, buildVoxelPerson } = w;

  // -----------------------------------------------------------------------
  // 1. MALIGAYA SUPERMALL
  // -----------------------------------------------------------------------
  w.mallGroup = new THREE.Group();
  w.mallGroup.visible = false;
  scene.add(w.mallGroup);

  const mF = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 42),
    new THREE.MeshLambertMaterial({ map: makeTileTex('#f1f5f9', '#cbd5e1', 16, 16) })
  );
  mF.rotation.x = -Math.PI / 2;
  w.mallGroup.add(mF);

  const mw = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  [[0, 6, -20.5, 42, 12, 1], [-20.5, 6, 0, 1, 12, 42], [20.5, 6, 0, 1, 12, 42]].forEach(([x, y, z, bw, bh, bd]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mw);
    m.position.set(x, y, z);
    w.mallGroup.add(m);
  });

  const fB = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.7, 14), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
  fB.position.set(0, 0.35, 0);
  w.mallGroup.add(fB);
  const fW = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.55, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  fW.position.set(0, 0.48, 0);
  w.mallGroup.add(fW);
  w.mallColliders.push({ minX: -3.2, maxX: 3.2, minZ: -3.2, maxZ: 3.2 });

  MALL_STALLS.forEach(st => {
    if (st.id === 'mallexit') {
      const mat = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.06, 1.5), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }));
      mat.position.set(st.x, 0.03, st.z + 1.4);
      w.mallGroup.add(mat);
      const bolM = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      [-4.1, 4.1].forEach(bx => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.15, 8), bolM);
        b.position.set(st.x + bx, 0.575, st.z + 1.6);
        w.mallGroup.add(b);
      });
      return;
    }
    const box = new THREE.Mesh(new THREE.BoxGeometry(st.w, 5.2, st.d), new THREE.MeshLambertMaterial({ color: st.color }));
    box.position.set(st.x, 2.6, st.z);
    w.mallGroup.add(box);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(st.w, 7.6), 1.15), new THREE.MeshBasicMaterial({ map: makeSignTexture(st.sign, '#111827', '#ffd166', '#ffd166') }));
    if (st.z < -8) sg.position.set(st.x, 4.4, st.z + st.d / 2 + 0.1);
    else {
      sg.position.set(st.x + (st.x < 0 ? st.w / 2 + 0.1 : -(st.w / 2 + 0.1)), 4.4, st.z);
      sg.rotation.y = st.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    w.mallGroup.add(sg);
    w.mallColliders.push({ minX: st.x - st.w / 2 - 0.5, maxX: st.x + st.w / 2 + 0.5, minZ: st.z - st.d / 2 - 0.5, maxZ: st.z + st.d / 2 + 0.5 });
  });

  const balcMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const railGlass = new THREE.MeshPhongMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.35, shininess: 90 });
  [[0, 6.2, -18.5, 40, 0.4, 3.6], [-18.5, 6.2, 0, 3.6, 0.4, 40], [18.5, 6.2, 0, 3.6, 0.4, 40]].forEach(([x, y, z, bw, bh, bd]) => {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), balcMat);
    fl.position.set(x, y, z);
    w.mallGroup.add(fl);
  });
  [[0, 7.1, -16.8, 34, 1.3, 0.14], [-16.8, 7.1, 0, 0.14, 1.3, 34], [16.8, 7.1, 0, 0.14, 1.3, 34]].forEach(([x, y, z, bw, bh, bd]) => {
    const gl = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), railGlass);
    gl.position.set(x, y, z);
    w.mallGroup.add(gl);
  });

  const beamMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  for (let sx = -12; sx <= 12; sx += 8) {
    const bm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 40), beamMat);
    bm.position.set(sx, 11.4, 0);
    w.mallGroup.add(bm);
  }
  const cordMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(([lx, lz]) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 5), cordMat);
    cord.position.set(lx, 10.2, lz);
    w.mallGroup.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), bulbMat);
    bulb.position.set(lx, 9.0, lz);
    w.mallGroup.add(bulb);
  });

  const fTier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.4, 12), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
  fTier.position.set(0, 1.0, 0);
  w.mallGroup.add(fTier);
  const mfMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });
  const mfGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  for (let i = 0; i < 8; i++) {
    const dr = new THREE.Mesh(mfGeo, mfMat);
    dr.userData = { ang: (i / 8) * Math.PI * 2, phase: Math.random() };
    w.mallGroup.add(dr);
    w.mallFountainDrops.push(dr);
  }

  const potM = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const leafM = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  const trunkM = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const benchM = new THREE.MeshLambertMaterial({ color: 0x92400e });
  [[-6.2, -6.2], [6.2, -6.2], [-6.2, 6.2], [6.2, 6.2]].forEach(([px, pz]) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.48, 0.9, 8), potM); pot.position.set(px, 0.45, pz); w.mallGroup.add(pot);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.6, 6), trunkM); tr.position.set(px, 1.9, pz); w.mallGroup.add(tr);
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), leafM); cr.position.set(px, 3.4, pz); w.mallGroup.add(cr);
  });
  [[0, -5.8, 0], [0, 5.8, 0], [-5.8, 0, Math.PI / 2], [5.8, 0, Math.PI / 2]].forEach(([bx, bz, rot]) => {
    const bg = new THREE.Group(); bg.position.set(bx, 0, bz); bg.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.72), benchM); seat.position.y = 0.55; bg.add(seat);
    [-1.0, 1.0].forEach(lx => { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.6), cordMat); lg.position.set(lx, 0.275, 0); bg.add(lg); });
    w.mallGroup.add(bg);
  });

  const kBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.45), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
  kBase.position.set(0, 1.2, 11.5);
  w.mallGroup.add(kBase);
  const kScr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ map: makeSignTexture('SUPERMALL DIRECTORY', '#0f172a', '#38bdf8', '#ffd166') }));
  kScr.position.set(0, 1.65, 11.75);
  w.mallGroup.add(kScr);
  w.mallColliders.push({ minX: -1.1, maxX: 1.1, minZ: 11.1, maxZ: 11.9 });

  const arcScrMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  [-0.5, 2.0, 4.5].forEach((az, ai) => {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 1.1), new THREE.MeshLambertMaterial({ color: [0xec4899, 0x38bdf8, 0xfacc15][ai] }));
    cab.position.set(-9.4, 1.0, az);
    w.mallGroup.add(cab);
    const ascr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.6), arcScrMat);
    ascr.position.set(-8.93, 1.35, az);
    ascr.rotation.y = Math.PI / 2;
    w.mallGroup.add(ascr);
  });

  const escStepM = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const escStepGeo = new THREE.BoxGeometry(2.0, 0.22, 0.55);
  for (let s = 0; s < 12; s++) {
    const f = s / 11;
    const st = new THREE.Mesh(escStepGeo, escStepM);
    st.position.set(-14.5, 0.4 + f * 5.6, -10.5 - f * 6.0);
    w.mallGroup.add(st);
    w.escalatorSteps.push({ mesh: st, baseF: f });
  }
  [-1.05, 1.05].forEach(ex => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 8.6), railGlass);
    rail.position.set(-14.5 + ex, 3.6, -13.5);
    rail.rotation.x = 0.76;
    w.mallGroup.add(rail);
  });
  const ml = new THREE.PointLight(0xfff7ed, 1.15, 72);
  ml.position.set(0, 10.5, 0);
  w.mallGroup.add(ml);

  // -----------------------------------------------------------------------
  // 2. BAHAY NI NANAY #14 (3D RENOVATIONS + TROPHY SHELF)
  // -----------------------------------------------------------------------
  w.bahayGroup = new THREE.Group();
  w.bahayGroup.visible = false;
  scene.add(w.bahayGroup);

  const bf = new THREE.Mesh(new THREE.PlaneGeometry(24, 22), new THREE.MeshLambertMaterial({ map: makeTileTex('#8d5b4c', '#6f4539', 10, 10) }));
  bf.rotation.x = -Math.PI / 2;
  w.bahayGroup.add(bf);
  const bwMat = new THREE.MeshLambertMaterial({ color: 0xfde68a });
  [[0, 4.5, -10.5, 24, 9, 1], [-11.5, 4.5, 0, 1, 9, 22], [11.5, 4.5, 0, 1, 9, 22]].forEach(([x, y, z, bw, bh, bd]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bwMat);
    m.position.set(x, y, z);
    w.bahayGroup.add(m);
  });

  // Default Banig (automatically hidden when upgraded 3D Bed is installed!)
  const banig = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 5.2), new THREE.MeshLambertMaterial({ color: 0x10b981 }));
  banig.position.set(-7, 0.06, -6);
  w.bahayGroup.add(banig);
  w.renoMeshes.banig = banig;

  w.renoMeshes.bed = new THREE.Group();
  const bFrame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.75, 5.4), trunkM); bFrame.position.set(-7, 0.375, -6);
  const bMatt = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.45, 5.0), new THREE.MeshLambertMaterial({ color: 0x38bdf8 })); bMatt.position.set(-7, 0.95, -6);
  const bPillow = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.24, 0.9), new THREE.MeshLambertMaterial({ color: 0xf8fafc })); bPillow.position.set(-7, 1.28, -7.8);
  w.renoMeshes.bed.add(bFrame, bMatt, bPillow);
  w.renoMeshes.bed.visible = false;
  w.bahayGroup.add(w.renoMeshes.bed);

  const desk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 1.8), trunkM);
  desk.position.set(7, 0.65, -6.5);
  w.bahayGroup.add(desk);
  w.renoMeshes.pc = new THREE.Group();
  const mon = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.15), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); mon.position.set(7, 2.0, -6.8);
  const kb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.45), new THREE.MeshLambertMaterial({ color: 0x1e293b })); kb.position.set(7, 1.35, -6.1);
  w.renoMeshes.pc.add(mon, kb);
  w.renoMeshes.pc.visible = false;
  w.bahayGroup.add(w.renoMeshes.pc);
  w.bahayColliders.push({ minX: 5.1, maxX: 8.9, minZ: -7.6, maxZ: -5.4 });

  w.renoMeshes.aircon = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 0.65), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
  w.renoMeshes.aircon.position.set(0, 6.2, -9.8);
  w.renoMeshes.aircon.visible = false;
  w.bahayGroup.add(w.renoMeshes.aircon);

  w.renoMeshes.tv = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.3, 0.2), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  w.renoMeshes.tv.position.set(0, 3.6, -9.9);
  w.renoMeshes.tv.visible = false;
  w.bahayGroup.add(w.renoMeshes.tv);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 8.5), trunkM);
  shelf.position.set(10.6, 3.2, 0);
  w.bahayGroup.add(shelf);
  const cupGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.48, 8);
  const cupMat = new THREE.MeshLambertMaterial({ color: 0xffd166, emissive: 0x553300 });
  for (let i = 0; i < 12; i++) {
    const cup = new THREE.Mesh(cupGeo, cupMat);
    cup.position.set(10.6, 3.55, -3.6 + i * 0.65);
    cup.visible = false;
    w.bahayGroup.add(cup);
    w.renoMeshes.trophies.push(cup);
  }

  const stove = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.3, 1.6), new THREE.MeshLambertMaterial({ color: 0x475569 })); stove.position.set(-7, 0.65, 3); w.bahayGroup.add(stove);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 0.6, 10), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })); pot.position.set(-7, 1.6, 3); w.bahayGroup.add(pot);
  w.bahayColliders.push({ minX: -8.8, maxX: -5.2, minZ: 2.0, maxZ: 4.0 });

  const fanStand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 2.2, 8), cordMat); fanStand.position.set(-2.8, 1.1, -8.4); w.bahayGroup.add(fanStand);
  w.homeFanBlades = new THREE.Group();
  w.homeFanBlades.position.set(-2.8, 2.3, -8.2);
  const fanBlue = new THREE.MeshLambertMaterial({ color: 0x38bdf8 });
  w.homeFanBlades.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.06), fanBlue), new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.4, 0.06), fanBlue));
  w.bahayGroup.add(w.homeFanBlades);

  // Back Door leading directly out to the Big Backyard Farm ("Likod-Bahay Bukid")!
  const backDoor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.1, 0.16), new THREE.MeshLambertMaterial({ color: 0x5c3317 }));
  backDoor.position.set(0, 1.55, -9.92);
  w.bahayGroup.add(backDoor);
  const backDoorMat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 1.0), new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.72 }));
  backDoorMat.position.set(0, 0.03, -9.2);
  w.bahayGroup.add(backDoorMat);
  const backDoorSign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.62), new THREE.MeshBasicMaterial({ map: makeSignTexture('🌾 LIKOD-BAHAY FARM', '#14532d', '#fde047', '#fff') }));
  backDoorSign.position.set(0, 3.55, -9.85);
  w.bahayGroup.add(backDoorSign);

  const nanayIn = buildVoxelPerson({ shirt: 0xf4a261, pants: 0x6b21a8, hair: 0x2d2d34 });
  nanayIn.position.set(5, 0, 3);
  w.bahayGroup.add(nanayIn);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.05, 4.8), new THREE.MeshLambertMaterial({ color: 0xd97706 })); rug.position.set(0, 0.025, 0.5); w.bahayGroup.add(rug);
  const rugIn = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 3.6), new THREE.MeshLambertMaterial({ color: 0xfef3c7 })); rugIn.position.set(0, 0.03, 0.5); w.bahayGroup.add(rugIn);

  const dTbl = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 1.8), trunkM); dTbl.position.set(-0.5, 1.1, 3.2); w.bahayGroup.add(dTbl);
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x451a03 });
  [[-1.3, 2.5], [0.3, 2.5], [-1.3, 3.9], [0.3, 3.9]].forEach(([lx, lz]) => {
    const lg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), darkWood); lg.position.set(lx, 0.55, lz); w.bahayGroup.add(lg);
  });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.35, 0.08, 10), new THREE.MeshLambertMaterial({ color: 0xf8fafc })); plate.position.set(-0.8, 1.22, 3.2); w.bahayGroup.add(plate);
  const pan = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), new THREE.MeshLambertMaterial({ color: 0xd97706 })); pan.position.set(-0.8, 1.35, 3.2); w.bahayGroup.add(pan);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 8), fanBlue); mug.position.set(0.1, 1.3, 3.0); w.bahayGroup.add(mug);
  w.bahayColliders.push({ minX: -2.2, maxX: 1.2, minZ: 2.1, maxZ: 4.3 });

  const picCream = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  [[-5.2, 4.2, 0x92400e], [-3.2, 4.2, 0x1e3a8a], [4.2, 4.2, 0xb91c1c]].forEach(([fx, fy, fc]) => {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 0.12), new THREE.MeshLambertMaterial({ color: fc })); fr.position.set(fx, fy, -9.9); w.bahayGroup.add(fr);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), picCream); pic.position.set(fx, fy, -9.82); w.bahayGroup.add(pic);
  });
  const capizWin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 3.2), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); capizWin.position.set(-10.9, 4.2, -1.5); w.bahayGroup.add(capizWin);
  const altarSh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 1.6), trunkM); altarSh.position.set(-10.6, 3.4, 5.5); w.bahayGroup.add(altarSh);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.38, 6), new THREE.MeshLambertMaterial({ color: 0xf8fafc })); candle.position.set(-10.6, 3.66, 5.5); w.bahayGroup.add(candle);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfde047 })); flame.position.set(-10.6, 3.92, 5.5); w.bahayGroup.add(flame);
  const hBeam = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6.2), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
  hBeam.rotation.x = -Math.PI / 2; hBeam.position.set(-7.6, 0.04, -1.5); w.bahayGroup.add(hBeam);
  const hl = new THREE.PointLight(0xffe4b5, 1.15, 40); hl.position.set(0, 7, 0); w.bahayGroup.add(hl);

  // -----------------------------------------------------------------------
  // 3. PAMANTASAN CLASSROOM & LIBRARY (Instanced Desks, Chairs & Books!)
  // -----------------------------------------------------------------------
  w.campusGroup = new THREE.Group();
  w.campusGroup.visible = false;
  scene.add(w.campusGroup);

  const cf = new THREE.Mesh(new THREE.PlaneGeometry(30, 26), new THREE.MeshLambertMaterial({ map: makeTileTex('#e2e8f0', '#cbd5e1', 12, 10) }));
  cf.rotation.x = -Math.PI / 2;
  w.campusGroup.add(cf);
  const cw = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  [[0, 5, -12.5, 30, 10, 1], [-14.5, 5, 0, 1, 10, 26], [14.5, 5, 0, 1, 10, 26]].forEach(([x, y, z, bw, bh, bd]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), cw);
    m.position.set(x, y, z);
    w.campusGroup.add(m);
  });

  const bb = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 0.2), new THREE.MeshLambertMaterial({ color: 0x14532d })); bb.position.set(0, 3.6, -11.9); w.campusGroup.add(bb);
  const prof = buildVoxelPerson({ shirt: 0x334155, pants: 0x0f172a, hair: 0x9ca3af }); prof.position.set(0, 0, -10); w.campusGroup.add(prof);
  const beaIn = buildVoxelPerson({ shirt: 0xf8f9fa, pants: 0x7f1d1d, pack: 0xffd166 }); beaIn.position.set(-9, 0, -2); beaIn.rotation.y = Math.PI / 2; w.campusGroup.add(beaIn);
  const shady = buildVoxelPerson({ shirt: 0x111827, pants: 0x1f2937, hat: 0x111827 }); shady.position.set(-10, 0, 6); shady.rotation.y = Math.PI / 2; w.campusGroup.add(shady);

  const bbTxt = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 2.6), new THREE.MeshBasicMaterial({ map: makeSignTexture('FINALS WEEK · KAYA MO YAN!', '#14532d', '#f8fafc', '#d97706') }));
  bbTxt.position.set(0, 3.6, -11.76); w.campusGroup.add(bbTxt);
  const podium = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 1.2), trunkM); podium.position.set(0, 0.575, -8.2); w.campusGroup.add(podium);
  const flPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 6), new THREE.MeshLambertMaterial({ color: 0xd97706 })); flPole.position.set(-6.8, 2.2, -10.8); w.campusGroup.add(flPole);
  const flB = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.08), new THREE.MeshLambertMaterial({ color: 0x0038a8 })); flB.position.set(-6.05, 4.0, -10.8); w.campusGroup.add(flB);
  const flR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.08), new THREE.MeshLambertMaterial({ color: 0xce1126 })); flR.position.set(-6.05, 3.55, -10.8); w.campusGroup.add(flR);

  // GPU-instanced classroom desks, chairs, legs & library books!
  const campusBatch = new InstancedBatcher(w.campusGroup);
  const woodM = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const chairM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const whiteLam = new THREE.MeshLambertMaterial({ color: 0xffffff });
  campusBatch
    .define('deskTop', new THREE.BoxGeometry(1.7, 0.10, 1.05), woodM)
    .define('deskLeg', new THREE.BoxGeometry(0.10, 1.05, 0.10), chairM)
    .define('notebook', new THREE.BoxGeometry(0.45, 0.06, 0.35), fanBlue)
    .define('chairSeat', new THREE.BoxGeometry(0.85, 0.10, 0.75), woodM)
    .define('chairBack', new THREE.BoxGeometry(0.85, 0.75, 0.10), woodM)
    .define('chairLeg', new THREE.BoxGeometry(0.08, 0.62, 0.08), chairM)
    .define('book', new THREE.BoxGeometry(0.4, 0.72, 0.52), whiteLam);

  [[-4.2, -3.5], [0.8, -3.5], [-4.2, 1.5], [0.8, 1.5], [-4.2, 6.0], [0.8, 6.0]].forEach(([dx, dz]) => {
    campusBatch.add('deskTop', [dx, 1.05, dz]);
    [[-0.72, -0.4], [0.72, -0.4], [-0.72, 0.4], [0.72, 0.4]].forEach(([lx, lz]) => campusBatch.add('deskLeg', [dx + lx, 0.525, dz + lz]));
    campusBatch.add('notebook', [dx - 0.2, 1.13, dz]);
    campusBatch.add('chairSeat', [dx, 0.62, dz + 0.88]);
    campusBatch.add('chairBack', [dx, 1.02, dz + 1.22]);
    [[-0.35, 0.58], [0.35, 0.58], [-0.35, 1.18], [0.35, 1.18]].forEach(([cx, cz]) => campusBatch.add('chairLeg', [dx + cx, 0.31, dz + cz]));
    w.campusColliders.push({ minX: dx - 1.0, maxX: dx + 1.0, minZ: dz - 0.6, maxZ: dz + 1.35 });
  });

  const bkCols = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xa855f7];
  [-5, 0, 5].forEach((sz, si) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.4, 3.6), trunkM);
    sh.position.set(11.5, 2.2, sz);
    w.campusGroup.add(sh);
    [1.0, 2.1, 3.2].forEach((by, bi) => {
      for (let b = 0; b < 5; b++) {
        campusBatch.add('book', [10.42, by, sz - 1.2 + b * 0.6], null, null, bkCols[(b + bi + si) % 5]);
      }
    });
    w.campusColliders.push({ minX: 10.2, maxX: 12.8, minZ: sz - 2.0, maxZ: sz + 2.0 });
  });
  campusBatch.build();

  const libTbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 4.6), woodM); libTbl.position.set(6.5, 0.55, 0); w.campusGroup.add(libTbl);
  const lShade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.35, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e })); lShade.position.set(6.5, 1.85, 0); w.campusGroup.add(lShade);
  const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.7, 6), new THREE.MeshLambertMaterial({ color: 0xd97706 })); lStem.position.set(6.5, 1.45, 0); w.campusGroup.add(lStem);
  w.campusColliders.push({ minX: 5.2, maxX: 7.8, minZ: -2.4, maxZ: 2.4 });

  [[-12.5, -10.5], [12.5, -10.5], [12.5, 9.5]].forEach(([px, pz]) => {
    const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 7), potM); pt.position.set(px, 0.35, pz); w.campusGroup.add(pt);
    const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), leafM); lf.position.set(px, 1.25, pz); w.campusGroup.add(lf);
  });
  const fanWhite = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  [-4, 4].forEach(fx => {
    const cfan = new THREE.Group(); cfan.position.set(fx, 8.6, 0);
    cfan.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.28), fanWhite));
    cfan.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 3.4), fanWhite));
    w.campusGroup.add(cfan);
    w.campusFans.push(cfan);
  });
  const cl = new THREE.PointLight(0xfffbeb, 1.15, 56); cl.position.set(0, 8.5, 0); w.campusGroup.add(cl);

  // -----------------------------------------------------------------------
  // 4. MAKATI / CUBAO CBD 3D CITY MAP
  // -----------------------------------------------------------------------
  w.cbdGroup = new THREE.Group();
  w.cbdGroup.visible = false;
  scene.add(w.cbdGroup);

  const cbdFloor = new THREE.Mesh(new THREE.PlaneGeometry(66, 56), new THREE.MeshLambertMaterial({ map: makeTileTex('#334155', '#1e293b', 18, 16) }));
  cbdFloor.rotation.x = -Math.PI / 2;
  w.cbdGroup.add(cbdFloor);
  const cbdAve = new THREE.Mesh(new THREE.PlaneGeometry(10, 56), new THREE.MeshLambertMaterial({ map: makeRoadTex(true) }));
  cbdAve.rotation.x = -Math.PI / 2;
  cbdAve.position.y = 0.02;
  w.cbdGroup.add(cbdAve);

  const glassMat = new THREE.MeshPhongMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, shininess: 90 });
  const cbdBuildings = [
    { x: -19, z: -10, w: 12, h: 24, d: 10, col: 0x0f172a, sign: 'BPO NIGHT SHIFT TOWER' },
    { x: 19,  z: -10, w: 12, h: 18, d: 10, col: 0x1e3a8a, sign: 'RECTO REVIEW CENTER' },
    { x: -19, z: 8,   w: 12, h: 12, d: 10, col: 0x7c2d12, sign: 'MAKATI CINEPLEX' },
    { x: 19,  z: 8,   w: 12, h: 26, d: 10, col: 0x312e81, sign: 'MAKATI STUDIO CONDO' }
  ];
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const beaconGeo = new THREE.SphereGeometry(0.45, 6, 6);
  cbdBuildings.forEach(b => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), new THREE.MeshLambertMaterial({ color: b.col }));
    m.position.set(b.x, b.h / 2, b.z);
    w.cbdGroup.add(m);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.2, b.h * 0.72, b.d * 0.75), glassMat);
    gl.position.set(b.x, b.h * 0.55, b.z);
    w.cbdGroup.add(gl);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.3), new THREE.MeshBasicMaterial({ map: makeSignTexture(b.sign, '#0f172a', '#38bdf8', '#ffd166') }));
    sg.position.set(b.x + (b.x < 0 ? b.w / 2 + 0.15 : -(b.w / 2 + 0.15)), 4.6, b.z);
    sg.rotation.y = b.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    w.cbdGroup.add(sg);
    const bc = new THREE.Mesh(beaconGeo, beaconMat);
    bc.position.set(b.x, b.h + 0.65, b.z);
    w.cbdGroup.add(bc);
    w.cbdBeacons.push(bc);
    w.cbdColliders.push({ minX: b.x - b.w / 2 - 0.5, maxX: b.x + b.w / 2 + 0.5, minZ: b.z - b.d / 2 - 0.5, maxZ: b.z + b.d / 2 + 0.5 });
  });

  const kyle = buildVoxelPerson({ shirt: 0xf43f5e, pants: 0xf8fafc, hair: 0xfacc15 });
  kyle.position.set(0, 0, -4);
  w.cbdGroup.add(kyle);
  const lrtGate = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.3), new THREE.MeshBasicMaterial({ map: makeSignTexture('LRT-2 BACK TO MALIGAYA', '#0284c7', '#fff', '#ffd166') }));
  lrtGate.position.set(0, 4.2, 20.5);
  lrtGate.rotation.y = Math.PI;
  w.cbdGroup.add(lrtGate);

  const tc = document.createElement('canvas');
  tc.width = 256; tc.height = 36;
  w.cbdTickerCtx = tc.getContext('2d');
  w.cbdTickerTex = new THREE.CanvasTexture(tc);
  w.cbdTickerTex.magFilter = THREE.NearestFilter;
  const tScr = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.4), new THREE.MeshBasicMaterial({ map: w.cbdTickerTex }));
  tScr.position.set(0, 11.5, -18);
  w.cbdGroup.add(tScr);
  const cbdL = new THREE.PointLight(0xbae6fd, 1.2, 95);
  cbdL.position.set(0, 18, 0);
  w.cbdGroup.add(cbdL);

  // -----------------------------------------------------------------------
  // 5. BAGUIO CITY — BURNHAM PARK & PINE TREES
  // -----------------------------------------------------------------------
  w.baguioGroup = new THREE.Group();
  w.baguioGroup.visible = false;
  scene.add(w.baguioGroup);

  const bagGrass = new THREE.Mesh(new THREE.PlaneGeometry(66, 56), new THREE.MeshLambertMaterial({ color: 0x2f6f4e }));
  bagGrass.rotation.x = -Math.PI / 2;
  w.baguioGroup.add(bagGrass);
  w.burnhamLakeMesh = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 0.14, 24), new THREE.MeshPhongMaterial({ color: 0x0284c7, specular: 0xbae6fd, shininess: 110 }));
  w.burnhamLakeMesh.position.set(0, 0.07, -2);
  w.baguioGroup.add(w.burnhamLakeMesh);
  const lakeRim = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.26, 8, 28), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
  lakeRim.rotation.x = Math.PI / 2;
  lakeRim.position.set(0, 0.14, -2);
  w.baguioGroup.add(lakeRim);
  w.baguioColliders.push({ minX: -7.2, maxX: 7.2, minZ: -9.2, maxZ: 5.2 });

  const swWhite = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const swBeak = new THREE.MeshLambertMaterial({ color: 0xf97316 });
  [0, 2.1, 4.2].forEach((ang, si) => {
    const sb = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.7), swWhite); hull.position.y = 0.22; sb.add(hull);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.24), swWhite); neck.position.set(0, 0.72, 0.72); sb.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.26, 0.38), swWhite); head.position.set(0, 1.15, 0.84); sb.add(head);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.22), swBeak); beak.position.set(0, 1.12, 1.08); sb.add(beak);
    w.baguioGroup.add(sb);
    w.swanBoats.push({ mesh: sb, ang, rad: 4.2 + si * 1.1, speed: 0.32 + si * 0.08 });
  });

  const mistMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22, depthWrite: false });
  const mistGeo = new THREE.BoxGeometry(11, 1.4, 5.5);
  for (let mi = 0; mi < 8; mi++) {
    const ms = new THREE.Mesh(mistGeo, mistMat);
    ms.position.set(-28 + mi * 8, 2.8 + (mi % 2) * 1.2, -16 + (mi % 3) * 12);
    w.baguioGroup.add(ms);
    w.baguioMist.push({ mesh: ms, speed: 1.4 + (mi % 3) * 0.45 });
  }

  const bagBatch = new InstancedBatcher(w.baguioGroup);
  const pMat = new THREE.MeshLambertMaterial({ color: 0x14532d });
  const ptMat = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
  const stLanM = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const lanGlowM = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const padM = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  const lotM = new THREE.MeshBasicMaterial({ color: 0xf472b6 });

  bagBatch
    .define('pineTrunk', new THREE.CylinderGeometry(0.3, 0.4, 3.0, 6), ptMat)
    .define('pineCone1', new THREE.ConeGeometry(2.4, 5.2, 7), pMat)
    .define('pineCone2', new THREE.ConeGeometry(1.7, 3.8, 7), pMat)
    .define('lanPost', new THREE.BoxGeometry(0.45, 2.2, 0.45), stLanM)
    .define('lanGlow', new THREE.BoxGeometry(0.55, 0.55, 0.55), lanGlowM)
    .define('lanCap', new THREE.ConeGeometry(0.65, 0.45, 4), stLanM)
    .define('lilyPad', new THREE.CylinderGeometry(0.55, 0.55, 0.05, 8), padM)
    .define('lotus', new THREE.DodecahedronGeometry(0.18, 0), lotM);

  [[-20, -16], [-14, -18], [14, -18], [20, -16], [-20, 0], [20, 0], [-18, 14], [18, 14]].forEach(([px, pz]) => {
    bagBatch.add('pineTrunk', [px, 1.5, pz]);
    bagBatch.add('pineCone1', [px, 4.8, pz]);
    bagBatch.add('pineCone2', [px, 7.2, pz]);
  });
  for (let li = 0; li < 6; li++) {
    const ang = (li / 6) * Math.PI * 2;
    const lx = Math.cos(ang) * 9.8, lz = -2 + Math.sin(ang) * 9.8;
    bagBatch.add('lanPost', [lx, 1.1, lz]);
    bagBatch.add('lanGlow', [lx, 2.35, lz]);
    bagBatch.add('lanCap', [lx, 2.85, lz]);
  }
  for (let lp = 0; lp < 10; lp++) {
    const a = lp * 1.15, r = 2.0 + (lp % 3) * 2.1;
    const px = Math.cos(a) * r, pz = -2 + Math.sin(a) * r;
    bagBatch.add('lilyPad', [px, 0.16, pz]);
    if (lp % 2 === 0) bagBatch.add('lotus', [px, 0.25, pz]);
  }
  bagBatch.build();

  [[-14, -8, 0xe11d48, 'BAGUIO STRAWBERRY STALL'], [14, -8, 0x9333ea, 'BAGUIO NIGHT UKAY']].forEach(([sx, sz, col, txt]) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(6, 4.2, 4.5), new THREE.MeshLambertMaterial({ color: col })); st.position.set(sx, 2.1, sz); w.baguioGroup.add(st);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), new THREE.MeshBasicMaterial({ map: makeSignTexture(txt, '#111', '#ffd166', '#fff') })); sg.position.set(sx, 3.6, sz + 2.35); w.baguioGroup.add(sg);
    w.baguioColliders.push({ minX: sx - 3.3, maxX: sx + 3.3, minZ: sz - 2.6, maxZ: sz + 2.6 });
  });
  const busBack = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.2), new THREE.MeshBasicMaterial({ map: makeSignTexture('BUS BACK TO MANILA', '#b91c1c', '#ffd166', '#fff') }));
  busBack.position.set(0, 3.8, 18.5);
  busBack.rotation.y = Math.PI;
  w.baguioGroup.add(busBack);
  const bagL = new THREE.PointLight(0xe0f2fe, 1.1, 90);
  bagL.position.set(0, 16, 0);
  w.baguioGroup.add(bagL);

  // -----------------------------------------------------------------------
  // 6. SIMBAHAN NG SAN ISIDRO — BAROQUE CHURCH INTERIOR (Instanced Pews!)
  // -----------------------------------------------------------------------
  w.churchGroup = new THREE.Group();
  w.churchGroup.visible = false;
  scene.add(w.churchGroup);

  const chFloor = new THREE.Mesh(new THREE.PlaneGeometry(28, 34), new THREE.MeshLambertMaterial({ map: makeTileTex('#e7dec8', '#cfc2a5', 14, 16) }));
  chFloor.rotation.x = -Math.PI / 2;
  w.churchGroup.add(chFloor);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 26), new THREE.MeshLambertMaterial({ color: 0x991b1b }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.02, 0.5);
  w.churchGroup.add(carpet);

  const chWallM = new THREE.MeshLambertMaterial({ color: 0xede0c8 });
  const chGoldM = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 90 });
  const pewWoodM = new THREE.MeshLambertMaterial({ color: 0x5c3317 });
  [[0, 6.5, -16.5, 28, 13, 1], [-13.5, 6.5, 0, 1, 13, 34], [13.5, 6.5, 0, 1, 13, 34]].forEach(([x, y, z, bw, bh, bd]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), chWallM);
    m.position.set(x, y, z);
    w.churchGroup.add(m);
  });

  const sgCols = [0xf59e0b, 0x38bdf8, 0xf43f5e, 0x22c55e];
  [-9, -2, 5].forEach((wz, wi) => {
    [-12.9, 12.9].forEach((wx, side) => {
      const col = sgCols[(wi + side) % 4];
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 2.2), new THREE.MeshBasicMaterial({ color: col }));
      win.position.set(wx, 6.2, wz);
      w.churchGroup.add(win);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(wx > 0 ? 9.5 : -9.5, 0.03, wz);
      w.churchGroup.add(sh);
    });
  });

  const sanct = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 6.5), new THREE.MeshLambertMaterial({ color: 0xd6c29f })); sanct.position.set(0, 0.3, -13.0); w.churchGroup.add(sanct);
  const altarTbl = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.3, 1.8), new THREE.MeshLambertMaterial({ color: 0xf8fafc })); altarTbl.position.set(0, 1.25, -12.0); w.churchGroup.add(altarTbl);
  const retFrame = new THREE.Mesh(new THREE.BoxGeometry(9.4, 8.6, 0.85), new THREE.MeshLambertMaterial({ color: 0x451a03 })); retFrame.position.set(0, 4.7, -15.65); w.churchGroup.add(retFrame);
  const retablo = new THREE.Mesh(new THREE.BoxGeometry(8.2, 7.6, 0.9), new THREE.MeshPhongMaterial({ color: 0xd97706, emissive: 0x451a03, shininess: 85 })); retablo.position.set(0, 4.6, -15.45); w.churchGroup.add(retablo);
  const crossGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const rCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.45), crossGlow); rCrossV.position.set(0, 9.6, -15.2); w.churchGroup.add(rCrossV);
  const rCrossH = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 0.45), crossGlow); rCrossH.position.set(0, 10.2, -15.2); w.churchGroup.add(rCrossH);
  w.churchColliders.push({ minX: -2.8, maxX: 2.8, minZ: -13.2, maxZ: -10.8 });

  // GPU-instanced rows of dark-wood church pews (40 meshes -> 3 draw calls!)
  const pewBatch = new InstancedBatcher(w.churchGroup);
  pewBatch
    .define('seat', new THREE.BoxGeometry(5.6, 0.14, 0.72), pewWoodM)
    .define('back', new THREE.BoxGeometry(5.6, 0.85, 0.14), pewWoodM)
    .define('leg',  new THREE.BoxGeometry(0.18, 0.65, 0.7), pewWoodM);

  [-5.8, 5.8].forEach(px => {
    [-3.5, 0, 3.5, 7.0, 10.5].forEach(pz => {
      pewBatch.add('seat', [px, 0.65, pz]);
      pewBatch.add('back', [px, 1.05, pz + 0.34]);
      pewBatch.add('leg',  [px - 2.5, 0.325, pz]);
      pewBatch.add('leg',  [px + 2.5, 0.325, pz]);
      w.churchColliders.push({ minX: px - 2.9, maxX: px + 2.9, minZ: pz - 0.5, maxZ: pz + 0.6 });
    });
  });
  pewBatch.build();

  const cStand = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 1.2), cordMat);
  cStand.position.set(-9, 0.55, -6);
  w.churchGroup.add(cStand);
  w.churchColliders.push({ minX: -10.5, maxX: -7.5, minZ: -6.8, maxZ: -5.2 });
  const waxGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.42, 6);
  const waxMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const flGeo = new THREE.SphereGeometry(0.09, 6, 6);
  const flMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  for (let ci = 0; ci < 6; ci++) {
    const wax = new THREE.Mesh(waxGeo, waxMat); wax.position.set(-10.0 + ci * 0.4, 1.31, -6); w.churchGroup.add(wax);
    const fl = new THREE.Mesh(flGeo, flMat); fl.position.set(-10.0 + ci * 0.4, 1.58, -6); w.churchGroup.add(fl);
    w.churchVotiveFlames.push(fl);
  }
  const padre = buildVoxelPerson({ shirt: 0xf8fafc, pants: 0x1e293b, hair: 0xe2e8f0 });
  padre.position.set(9, 0, -6);
  padre.rotation.y = -Math.PI / 4;
  w.churchGroup.add(padre);
  // Grounded illuminated doorway threshold (replaces floating vertical slab)
  const chExitMat = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 1.4), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72 }));
  chExitMat.position.set(0, 0.03, 15.6);
  w.churchGroup.add(chExitMat);
  [-2.5, 2.5].forEach(dx => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.45, 0.32), pewWoodM);
    post.position.set(dx, 0.725, 16.0);
    w.churchGroup.add(post);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), flMat);
    orb.position.set(dx, 1.6, 16.0);
    w.churchGroup.add(orb);
  });
  const chL1 = new THREE.PointLight(0xffe4b5, 1.25, 55); chL1.position.set(0, 10, -8); w.churchGroup.add(chL1);
  const chL2 = new THREE.PointLight(0xffd27d, 0.9, 45); chL2.position.set(0, 9, 8); w.churchGroup.add(chL2);

  // -----------------------------------------------------------------------
  // 7. MALIGAYA NATURE MUSEUM & COLLECTOR'S HALL (Animal Crossing Blathers Vibe!)
  // -----------------------------------------------------------------------
  w.museumGroup = new THREE.Group();
  w.museumGroup.visible = false;
  scene.add(w.museumGroup);
  w.museumColliders = [];
  w.museumFishMeshes = [];
  w.museumBugMeshes = [];
  w.museumCropMeshes = [];

  const musFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshLambertMaterial({ map: makeTileTex('#e2e8f0', '#cbd5e1', 16, 16) })
  );
  musFloor.rotation.x = -Math.PI / 2;
  w.museumGroup.add(musFloor);
  const musCarpet = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 26), new THREE.MeshLambertMaterial({ color: 0x1e3a8a }));
  musCarpet.rotation.x = -Math.PI / 2; musCarpet.position.set(0, 0.02, 0.5);
  w.museumGroup.add(musCarpet);

  const musWallM = new THREE.MeshLambertMaterial({ color: 0xfef9c3 });
  [[0, 6, -16.5, 34, 12, 1], [-16.5, 6, 0, 1, 12, 34], [16.5, 6, 0, 1, 12, 34]].forEach(([x, y, z, bw, bh, bd]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), musWallM);
    m.position.set(x, y, z);
    w.museumGroup.add(m);
  });

  // Museum Header & Curator Ate Clara Desk
  const musTitle = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 1.6),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🏛️ MALIGAYA NATURE MUSEUM · HERITAGE HALL', '#1e3a8a', '#ffd166', '#ffd166') })
  );
  musTitle.position.set(0, 8.8, -15.8);
  w.museumGroup.add(musTitle);

  const curDesk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.25, 1.8), pewWoodM);
  curDesk.position.set(0, 0.625, -10.5);
  w.museumGroup.add(curDesk);
  w.museumColliders.push({ minX: -3.0, maxX: 3.0, minZ: -11.6, maxZ: -9.4 });
  const clara = buildVoxelPerson({ shirt: 0x0d9488, pants: 0x1e293b, hair: 0x1c1917 });
  clara.position.set(0, 0, -12.0);
  w.museumGroup.add(clara);

  // West Wing — Glowing Maligaya Creek Aquarium Tank + Rocks & Seaweed
  const aqBase = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.2, 12.0), pewWoodM); aqBase.position.set(-12.5, 0.6, -2.0); w.museumGroup.add(aqBase);
  const aqSand = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.18, 11.2), new THREE.MeshLambertMaterial({ color: 0xd6d3d1 })); aqSand.position.set(-12.5, 1.28, -2.0); w.museumGroup.add(aqSand);
  const seaweedM = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  const coralM = new THREE.MeshLambertMaterial({ color: 0xf97316 });
  [-6.2, -3.5, -0.5, 2.2].forEach((sz, si) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1 + (si % 2) * 0.45, 0.18), seaweedM);
    sw.position.set(-13.4 + (si % 2) * 1.4, 1.85, sz); w.museumGroup.add(sw);
    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), si % 2 ? coralM : new THREE.MeshLambertMaterial({ color: 0x64748b }));
    rk.position.set(-12.0 - (si % 2) * 0.8, 1.5, sz + 0.7); w.museumGroup.add(rk);
  });
  const aqWater = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 11.4), new THREE.MeshPhongMaterial({ color: 0x0284c7, transparent: true, opacity: 0.42, shininess: 100 }));
  aqWater.position.set(-12.5, 3.0, -2.0);
  w.museumGroup.add(aqWater);
  const aqSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.0), new THREE.MeshBasicMaterial({ map: makeSignTexture('🐟 MALIGAYA CREEK AQUARIUM', '#0369a1', '#fef08a', '#38bdf8') }));
  aqSign.position.set(-10.5, 5.6, -2.0); aqSign.rotation.y = Math.PI / 2;
  w.museumGroup.add(aqSign);
  w.museumColliders.push({ minX: -14.8, maxX: -10.2, minZ: -8.3, maxZ: 4.3 });

  FISH_SPECIES.forEach((f, fi) => {
    const fg = new THREE.Group();
    const fM = new THREE.MeshLambertMaterial({ color: f.color });
    const fb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, 0.72), fM);
    const ft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 4), fM); ft.rotation.x = Math.PI / 2; ft.position.z = -0.48;
    fg.add(fb, ft);
    fg.position.set(-12.5 + (fi % 2 ? 0.65 : -0.65), 2.1 + (fi % 3) * 0.78, -6.2 + fi * 1.8);
    fg.visible = false;
    w.museumGroup.add(fg);
    w.museumFishMeshes.push({ id: 'fish_' + f.id, mesh: fg, baseZ: -6.2 + fi * 1.8, phase: fi * 1.3 });
  });

  // East Wing — Lush Butterfly & Firefly Glass Terrarium + Potted Ferns & Blooms
  const terBase = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.2, 12.0), pewWoodM); terBase.position.set(12.5, 0.6, -2.0); w.museumGroup.add(terBase);
  const terSoil = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 11.4), new THREE.MeshLambertMaterial({ color: 0x15803d })); terSoil.position.set(12.5, 1.3, -2.0); w.museumGroup.add(terSoil);
  [-5.8, -2.2, 1.6].forEach((tz, ti) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), new THREE.MeshLambertMaterial({ color: ti % 2 ? 0x22c55e : 0x16a34a }));
    bush.position.set(12.8 - (ti % 2) * 0.7, 1.75, tz); w.museumGroup.add(bush);
    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), new THREE.MeshLambertMaterial({ color: [0xf43f5e, 0xfacc15, 0xa855f7][ti] }));
    fl.position.set(12.8 - (ti % 2) * 0.7, 2.35, tz); w.museumGroup.add(fl);
  });
  const terGlass = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 11.4), new THREE.MeshPhongMaterial({ color: 0xbbf7d0, transparent: true, opacity: 0.28, shininess: 90 }));
  terGlass.position.set(12.5, 3.1, -2.0);
  w.museumGroup.add(terGlass);
  const terSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.0), new THREE.MeshBasicMaterial({ map: makeSignTexture('🦋 BUTTERFLY & FIREFLY TERRARIUM', '#14532d', '#fde047', '#4ade80') }));
  terSign.position.set(10.5, 5.6, -2.0); terSign.rotation.y = -Math.PI / 2;
  w.museumGroup.add(terSign);
  w.museumColliders.push({ minX: 10.2, maxX: 14.8, minZ: -8.3, maxZ: 4.3 });

  BUG_SPECIES.forEach((b, bi) => {
    const bg = new THREE.Group();
    const bm = new THREE.MeshBasicMaterial({ color: b.color });
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.35), bm);
    bg.add(w1);
    bg.position.set(12.5 + (bi % 2 ? 0.55 : -0.55), 2.3 + (bi % 3) * 0.72, -5.6 + bi * 2.0);
    bg.visible = false;
    w.museumGroup.add(bg);
    w.museumBugMeshes.push({ id: 'bug_' + b.id, mesh: bg, baseY: 2.3 + (bi % 3) * 0.72, phase: bi * 1.4 });
  });

  // Corner Tropical Museum Palms flanking the Grand Hall
  const musPotM = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const musPalmLeafM = new THREE.MeshLambertMaterial({ color: 0x15803d });
  [[-13.5, -13.5], [13.5, -13.5], [-13.5, 11.5], [13.5, 11.5]].forEach(([px, pz]) => {
    const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.5, 0.9, 8), musPotM); pt.position.set(px, 0.45, pz); w.museumGroup.add(pt);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 6), pewWoodM); tr.position.set(px, 1.8, pz); w.museumGroup.add(tr);
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), musPalmLeafM); cr.position.set(px, 3.1, pz); w.museumGroup.add(cr);
  });

  // Center Hall — Symmetrical Prize Harvest & Heritage Pedestals Flanking the Grand Carpet Aisle!
  const cropKeys = Object.keys(CROPS).slice(0, 6);
  cropKeys.forEach((ck, ci) => {
    const px = ci < 3 ? -5.0 : 5.0;
    const pz = -4.5 + (ci % 3) * 4.5;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 1.5), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
    ped.position.set(px, 0.625, pz);
    w.museumGroup.add(ped);
    const vel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 1.3), new THREE.MeshLambertMaterial({ color: 0x991b1b }));
    vel.position.set(px, 1.31, pz);
    w.museumGroup.add(vel);
    const disp = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), new THREE.MeshLambertMaterial({ color: CROPS[ck].fruitColor }));
    disp.position.set(px, 1.85, pz);
    disp.visible = false;
    w.museumGroup.add(disp);
    w.museumCropMeshes.push({ id: 'crop_' + ck, mesh: disp });
  });

  // Illuminated Museum Exit Threshold
  const musExitMat = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 1.4), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }));
  musExitMat.position.set(0, 0.03, 15.6);
  w.museumGroup.add(musExitMat);
  const musL1 = new THREE.PointLight(0xffffff, 1.15, 65); musL1.position.set(0, 10.5, -4); w.museumGroup.add(musL1);
  const musL2 = new THREE.PointLight(0xe0f2fe, 0.85, 55); musL2.position.set(0, 10, 10); w.museumGroup.add(musL2);

  w.syncMuseumMeshes = () => {
    const don = (ctx.game && ctx.game.almanac && ctx.game.almanac.donated) || {};
    w.museumFishMeshes.forEach(m => { m.mesh.visible = !!don[m.id]; });
    w.museumBugMeshes.forEach(m => { m.mesh.visible = !!don[m.id]; });
    w.museumCropMeshes.forEach(m => { m.mesh.visible = !!don[m.id]; });
  };

  // 8. Build the Big 3D Backyard Farm ("Likod-Bahay Bukid") behind Bahay #14!
  buildBackyardFarm(w);
}
