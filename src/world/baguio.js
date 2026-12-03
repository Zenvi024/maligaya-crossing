// =========================================================================
// GRAND 3X BAGUIO CITY — BURNHAM PARK, SESSION ROAD, CATHEDRAL, WRIGHT PARK,
// CAMP JOHN HAY, MINES VIEW & TWINKLING CORDILLERA MOUNTAIN VILLAGES!
// Uses InstancedBatcher heavily so 300+ pines, 260+ hillside houses, and
// 320+ glowing mountain city lights cost < 25 draw calls!
// =========================================================================

import { makeSignTexture, makeTileTex, makeRoadTex } from './textures.js';
import { InstancedBatcher } from '../vfx/instancing.js';
import { applyWindShader } from '../vfx/windShader.js';

export function buildGrandBaguio(w) {
  const { scene, buildVoxelPerson } = w;

  w.baguioGroup = new THREE.Group();
  w.baguioGroup.visible = false;
  scene.add(w.baguioGroup);

  w.baguioColliders = [];
  w.swanBoats = [];
  w.baguioMist = [];
  w.baguioTaxis = [];
  w.baguioPonies = [];
  w.baguioTourists = [];
  w.baguioLampGlows = [];
  w.baguioCityLightMeshes = [];

  // -----------------------------------------------------------------------
  // 1. EXPANDED 3X VALLEY TERRAIN, ROADS & PROMENADES (156m x 132m)
  // -----------------------------------------------------------------------
  const valleyGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(176, 152),
    new THREE.MeshLambertMaterial({ map: makeTileTex('#2f6f4e', '#286043', 28, 24) })
  );
  valleyGrass.rotation.x = -Math.PI / 2;
  valleyGrass.receiveShadow = true;
  w.baguioGroup.add(valleyGrass);

  // Outer deep valley floor beneath mountain slopes so there are zero void gaps
  const outerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 440),
    new THREE.MeshLambertMaterial({ color: 0x1e4631 })
  );
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.35;
  w.baguioGroup.add(outerFloor);

  // Paved Burnham Loop & Connecting Boulevards
  const roadTexH = makeRoadTex(false);
  const roadTexV = makeRoadTex(true);
  const roadMatH = new THREE.MeshLambertMaterial({ map: roadTexH });
  const roadMatV = new THREE.MeshLambertMaterial({ map: roadTexV });
  const cobbleMat = new THREE.MeshLambertMaterial({ map: makeTileTex('#94a3b8', '#64748b', 16, 10) });
  const stoneDeckMat = new THREE.MeshLambertMaterial({ map: makeTileTex('#cbd5e1', '#94a3b8', 14, 14) });

  // South-North central spine (Victory Liner -> Burnham -> Mines View)
  const northSpur = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 28), roadMatV);
  northSpur.rotation.x = -Math.PI / 2; northSpur.position.set(0, 0.02, -33);
  w.baguioGroup.add(northSpur);

  const southSpur = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 36), roadMatV);
  southSpur.rotation.x = -Math.PI / 2; southSpur.position.set(0, 0.02, 34);
  w.baguioGroup.add(southSpur);

  // Burnham Rectangular Scenic Loop (x = ±22, z = -28 & z = +24) — Taxi Loop!
  [-22, 22].forEach(rx => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 58), roadMatV);
    r.rotation.x = -Math.PI / 2; r.position.set(rx, 0.025, -2);
    w.baguioGroup.add(r);
  });
  [-28, 24].forEach(rz => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(52, 8.0), roadMatH);
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0.026, rz);
    w.baguioGroup.add(r);
  });

  // Session Road Heritage Cobblestone Strip (East Side)
  const sessionCobble = new THREE.Mesh(new THREE.PlaneGeometry(11, 40), cobbleMat);
  sessionCobble.rotation.x = -Math.PI / 2; sessionCobble.position.set(29.5, 0.03, -8);
  w.baguioGroup.add(sessionCobble);

  // Harrison Road Night Market Promenade (West Side)
  const harrisonWalk = new THREE.Mesh(new THREE.PlaneGeometry(12, 38), cobbleMat);
  harrisonWalk.rotation.x = -Math.PI / 2; harrisonWalk.position.set(-36, 0.03, -12);
  w.baguioGroup.add(harrisonWalk);

  // Scenic Lakeside Promenade around Burnham Lagoon (center: 0, -6)
  const lakePlaza = new THREE.Mesh(new THREE.CircleGeometry(17.8, 36), stoneDeckMat);
  lakePlaza.rotation.x = -Math.PI / 2; lakePlaza.position.set(0, 0.02, -6);
  w.baguioGroup.add(lakePlaza);

  // -----------------------------------------------------------------------
  // 2. EXPANDED BURNHAM LAGOON, WOODEN PIER, ARCHED FOOTBRIDGE & 5 SWAN BOATS
  // -----------------------------------------------------------------------
  w.burnhamLakeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(13.5, 13.5, 0.16, 32),
    new THREE.MeshPhongMaterial({ color: 0x0284c7, specular: 0xbae6fd, shininess: 110 })
  );
  w.burnhamLakeMesh.position.set(0, 0.08, -6);
  w.baguioGroup.add(w.burnhamLakeMesh);

  const lakeRim = new THREE.Mesh(
    new THREE.TorusGeometry(13.65, 0.34, 8, 36),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  lakeRim.rotation.x = Math.PI / 2; lakeRim.position.set(0, 0.18, -6);
  w.baguioGroup.add(lakeRim);
  w.baguioColliders.push({ minX: -12.4, maxX: 12.4, minZ: -18.4, maxZ: 6.4 });

  // South Burnham Boat Pier Dock (at bag_lake x:0, z:10)
  const pierWoodM = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 4.4), pierWoodM);
  pierDeck.position.set(0, 0.22, 8.2);
  w.baguioGroup.add(pierDeck);
  const boatBooth = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.8, 2.2), new THREE.MeshLambertMaterial({ color: 0x0369a1 }));
  boatBooth.position.set(-4.6, 1.4, 9.6);
  w.baguioGroup.add(boatBooth);
  const boatSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.9),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🚣 BURNHAM SWAN BOATS', '#0c4a6e', '#fde047', '#38bdf8') })
  );
  boatSign.position.set(-4.6, 3.1, 10.8);
  w.baguioGroup.add(boatSign);

  // Decorative Arched Red-Wood Footbridge spanning North Cove of Burnham Lagoon
  const bridgeWood = new THREE.MeshLambertMaterial({ color: 0x991b1b });
  const bridgeFloor = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  for (let bi = -3; bi <= 3; bi++) {
    const archY = 1.05 - (bi * bi) * 0.085;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 2.6), bridgeFloor);
    plank.position.set(-7.5 + bi * 1.15, archY, -16.8);
    w.baguioGroup.add(plank);
    [-1.2, 1.2].forEach(rz => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), bridgeWood);
      post.position.set(-7.5 + bi * 1.15, archY + 0.5, -16.8 + rz);
      w.baguioGroup.add(post);
    });
  }

  // 5 Floating Animated Swan Boats!
  const swWhite = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const swBeak = new THREE.MeshLambertMaterial({ color: 0xf97316 });
  const swStripe = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899, 0x22c55e];
  [0, 1.25, 2.5, 3.8, 5.1].forEach((ang, si) => {
    const sb = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 1.85), swWhite); hull.position.y = 0.24; sb.add(hull);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.2), new THREE.MeshLambertMaterial({ color: swStripe[si] })); trim.position.y = 0.34; sb.add(trim);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.24), swWhite); neck.position.set(0, 0.74, 0.78); sb.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.40), swWhite); head.position.set(0, 1.18, 0.90); sb.add(head);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.22), swBeak); beak.position.set(0, 1.14, 1.14); sb.add(beak);
    w.baguioGroup.add(sb);
    w.swanBoats.push({ mesh: sb, ang, rad: 4.6 + (si % 3) * 2.4, speed: 0.24 + si * 0.05, cz: -6 });
  });

  // -----------------------------------------------------------------------
  // 3. ICONIC BAGUIO LANDMARKS (MATCHING ALL 10 BAGUIO_SPOTS!)
  // -----------------------------------------------------------------------
  const darkRoofM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const redRoofM = new THREE.MeshLambertMaterial({ color: 0x991b1b });
  const greenRoofM = new THREE.MeshLambertMaterial({ color: 0x166534 });
  const creamWallM = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  const stoneWallM = new THREE.MeshLambertMaterial({ color: 0xd6d3d1 });
  const warmWinM = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const woodTrimM = new THREE.MeshLambertMaterial({ color: 0x5c3317 });
  const brassM = new THREE.MeshPhongMaterial({ color: 0xf59e0b, shininess: 95 });

  // 3A. VICTORY LINER BUS TERMINAL & WELCOME ARCH (South: bag_bus x:0, z:50)
  const archPostM = new THREE.MeshLambertMaterial({ color: 0x166534 });
  [-6.8, 6.8].forEach(ax => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.4, 1.1), archPostM);
    p.position.set(ax, 3.2, 43.5);
    w.baguioGroup.add(p);
  });
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.4, 1.2), new THREE.MeshLambertMaterial({ color: 0x14532d }));
  archBeam.position.set(0, 6.2, 43.5);
  w.baguioGroup.add(archBeam);
  const archSign = new THREE.Mesh(
    new THREE.PlaneGeometry(13.6, 1.15),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🌲 WELCOME TO BAGUIO CITY · SUMMER CAPITAL 🌲', '#14532d', '#fde047', '#4ade80') })
  );
  archSign.position.set(0, 6.2, 42.85); archSign.rotation.y = Math.PI;
  w.baguioGroup.add(archSign);
  const archSignFront = archSign.clone();
  archSignFront.position.set(0, 6.2, 44.15); archSignFront.rotation.y = 0;
  w.baguioGroup.add(archSignFront);

  const termBldg = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 6.0), creamWallM);
  termBldg.position.set(0, 2.6, 56.2);
  w.baguioGroup.add(termBldg);
  const termRoof = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.9, 7.2), redRoofM);
  termRoof.position.set(0, 5.5, 56.2);
  w.baguioGroup.add(termRoof);
  const termSign = new THREE.Mesh(
    new THREE.PlaneGeometry(12.0, 1.35),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🚌 VICTORY LINER TERMINAL · TO MANILA', '#b91c1c', '#fde047', '#fff') })
  );
  termSign.position.set(0, 4.3, 53.08); termSign.rotation.y = Math.PI;
  w.baguioGroup.add(termSign);
  w.baguioColliders.push({ minX: -8.5, maxX: 8.5, minZ: 52.8, maxZ: 60.0 });

  // Parked 3D Victory Liner Provincial Bus!
  const busG = new THREE.Group();
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.0, 3.1), new THREE.MeshLambertMaterial({ color: 0xf8fafc })); busBody.position.y = 2.05; busG.add(busBody);
  const busRed = new THREE.Mesh(new THREE.BoxGeometry(9.66, 0.95, 3.16), new THREE.MeshLambertMaterial({ color: 0xdc2626 })); busRed.position.y = 1.2; busG.add(busRed);
  const busWin = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.0, 3.18), new THREE.MeshPhongMaterial({ color: 0x0f172a, shininess: 90 })); busWin.position.y = 2.55; busG.add(busWin);
  const busWheelM = new THREE.MeshLambertMaterial({ color: 0x111827 });
  [-3.2, 3.2].forEach(wx => [-1.5, 1.5].forEach(wz => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.36, 10), busWheelM);
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.62, wz); busG.add(wh);
  }));
  busG.position.set(14.5, 0, 51.5);
  w.baguioGroup.add(busG);
  w.baguioColliders.push({ minX: 9.2, maxX: 19.8, minZ: 49.4, maxZ: 53.6 });

  // 3B. BAGUIO PUBLIC MARKET & STRAWBERRY PAVILION (bag_stall x:-28, z:12)
  const mktMain = new THREE.Mesh(new THREE.BoxGeometry(11.5, 5.2, 11.0), new THREE.MeshLambertMaterial({ color: 0xfde68a }));
  mktMain.position.set(-36.5, 2.6, 12);
  w.baguioGroup.add(mktMain);
  const mktRoof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.2, 4), new THREE.MeshLambertMaterial({ color: 0xe11d48 }));
  mktRoof.rotation.y = Math.PI / 4; mktRoof.position.set(-36.5, 6.7, 12);
  w.baguioGroup.add(mktRoof);
  const mktAwning = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 10.6), greenRoofM);
  mktAwning.position.set(-29.8, 3.4, 12); mktAwning.rotation.z = -0.22;
  w.baguioGroup.add(mktAwning);
  const mktSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 1.25),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🍓 BAGUIO PUBLIC MARKET · STRAWBERRY & TAHO', '#9f1239', '#fef08a', '#fda4af') })
  );
  mktSign.position.set(-30.65, 4.4, 12); mktSign.rotation.y = Math.PI / 2;
  w.baguioGroup.add(mktSign);
  // Colorful strawberry & veggie crates outside
  [0xe11d48, 0x22c55e, 0xf97316, 0xa855f7].forEach((col, ci) => {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.5), new THREE.MeshLambertMaterial({ color: 0x92400e }));
    cr.position.set(-30.2, 0.425, 8.2 + ci * 2.4); w.baguioGroup.add(cr);
    const prod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), new THREE.MeshLambertMaterial({ color: col }));
    prod.position.set(-30.2, 1.0, 8.2 + ci * 2.4); w.baguioGroup.add(prod);
  });
  w.baguioColliders.push({ minX: -42.8, maxX: -29.8, minZ: 6.0, maxZ: 18.0 });

  // 3C. HARRISON ROAD NIGHT MARKET & UKAY-UKAY STRIP (bag_ukay x:-36, z:-14)
  const tentColors = [0x9333ea, 0xe11d48, 0x0284c7, 0xd97706, 0x16a34a, 0xdb2777];
  const tentPoleM = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  for (let ti = 0; ti < 6; ti++) {
    const tz = -25 + ti * 4.6;
    const tx = -43.5;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.25, 4), new THREE.MeshLambertMaterial({ color: tentColors[ti] }));
    roof.rotation.y = Math.PI / 4; roof.position.set(tx, 3.65, tz); w.baguioGroup.add(roof);
    [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 5), tentPoleM);
      p.position.set(tx + px, 1.55, tz + pz); w.baguioGroup.add(p);
    });
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 3.2), new THREE.MeshLambertMaterial({ color: 0x451a03 }));
    tbl.position.set(tx + 0.5, 0.475, tz); w.baguioGroup.add(tbl);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), warmWinM);
    bulb.position.set(tx + 1.4, 2.85, tz); w.baguioGroup.add(bulb);
    w.baguioLampGlows.push(bulb);
  }
  const ukaySign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 1.3),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🧥 HARRISON NIGHT MARKET & UKAY-UKAY', '#581c87', '#fde047', '#f0abfc') })
  );
  ukaySign.position.set(-41.2, 5.2, -14); ukaySign.rotation.y = Math.PI / 2;
  w.baguioGroup.add(ukaySign);
  w.baguioColliders.push({ minX: -46.2, maxX: -40.8, minZ: -27.5, maxZ: 0.5 });

  // 3D. SESSION ROAD HERITAGE CAFÉS & SHOPS (bag_session x:28, z:-10)
  const sessionBldgs = [
    { z: -22, h: 8.6, w: 9.0, d: 9.2, wall: 0xfef3c7, roof: 0x7c2d12, sign: 'SESSION HERITAGE BAKERY' },
    { z: -11, h: 10.2,w: 9.5, d: 9.5, wall: 0xffedd5, roof: 0x1e3a8a, sign: '☕ SESSION ROAD MOUNTAIN CAFÉ' },
    { z: 0.5, h: 7.8, w: 9.0, d: 9.2, wall: 0xdbeafe, roof: 0x14532d, sign: 'CORDILLERA ART & WEAVING' }
  ];
  sessionBldgs.forEach(sb => {
    const sx = 39.5;
    const box = new THREE.Mesh(new THREE.BoxGeometry(sb.w, sb.h, sb.d), new THREE.MeshLambertMaterial({ color: sb.wall }));
    box.position.set(sx, sb.h / 2, sb.z); w.baguioGroup.add(box);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(sb.w + 0.8, 0.9, sb.d + 0.8), new THREE.MeshLambertMaterial({ color: sb.roof }));
    roof.position.set(sx, sb.h + 0.45, sb.z); w.baguioGroup.add(roof);
    // Warm café windows & upper wrought-iron balcony!
    const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, sb.d * 0.68), warmWinM);
    win1.position.set(sx - sb.w / 2 - 0.06, 2.2, sb.z); w.baguioGroup.add(win1);
    const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, sb.d * 0.62), warmWinM);
    win2.position.set(sx - sb.w / 2 - 0.06, 5.8, sb.z); w.baguioGroup.add(win2);
    const awn = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, sb.d * 0.8), new THREE.MeshLambertMaterial({ color: sb.roof }));
    awn.position.set(sx - sb.w / 2 - 0.9, 3.7, sb.z); awn.rotation.z = 0.22; w.baguioGroup.add(awn);
    const sg = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 1.15),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(sb.sign, '#1e293b', '#fde047', '#f59e0b') })
    );
    sg.position.set(sx - sb.w / 2 - 0.14, 4.5, sb.z); sg.rotation.y = -Math.PI / 2;
    w.baguioGroup.add(sg);
    w.baguioColliders.push({ minX: sx - sb.w / 2 - 0.6, maxX: sx + sb.w / 2 + 0.6, minZ: sb.z - sb.d / 2 - 0.4, maxZ: sb.z + sb.d / 2 + 0.4 });
  });

  // 3E. BAGUIO CATHEDRAL TWIN-SPIRE OVERLOOK (bag_cathedral x:46, z:-32)
  const cathPinkM = new THREE.MeshLambertMaterial({ color: 0xf4a8b8 });
  const cathTrimM = new THREE.MeshLambertMaterial({ color: 0xfff1f2 });
  const cathRoofM = new THREE.MeshLambertMaterial({ color: 0xbe123c });
  const cathG = new THREE.Group();
  cathG.position.set(57.5, 0, -34);
  // Terraced stone base & grand stairway descending west toward bag_cathedral (46, -32)
  const cathBase = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 16), stoneWallM); cathBase.position.set(0, 1.1, 0); cathG.add(cathBase);
  for (let st = 0; st < 5; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42 * (5 - st), 6.2), stoneWallM);
    step.position.set(-7.5 - st * 0.85, 0.21 * (5 - st), 1.5); cathG.add(step);
  }
  const cathNave = new THREE.Mesh(new THREE.BoxGeometry(11.5, 8.8, 12.6), cathPinkM); cathNave.position.set(0.5, 6.6, 0); cathG.add(cathNave);
  const cathGable = new THREE.Mesh(new THREE.BoxGeometry(12.0, 2.4, 13.2), cathRoofM); cathGable.position.set(0.5, 11.4, 0); cathG.add(cathGable);
  // Iconic Twin Spires!
  [-4.6, 4.6].forEach(tz => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 13.5, 3.4), cathPinkM); tower.position.set(-4.2, 8.8, tz); cathG.add(tower);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.45, 3.7), cathTrimM); trim.position.set(-4.2, 15.6, tz); cathG.add(trim);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.3, 6.4, 4), cathRoofM); spire.rotation.y = Math.PI / 4; spire.position.set(-4.2, 18.8, tz); cathG.add(spire);
    const crV = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.8, 0.25), brassM); crV.position.set(-4.2, 22.6, tz); cathG.add(crV);
    const crH = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 1.1), brassM); crH.position.set(-4.2, 23.0, tz); cathG.add(crH);
  });
  const roseWin = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 0.25, 14), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  roseWin.rotation.z = Math.PI / 2; roseWin.position.set(-5.3, 8.4, 0); cathG.add(roseWin);
  const cathSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 1.25),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('⛪ BAGUIO CATHEDRAL · OUR LADY OF ATONEMENT', '#881337', '#fff1f2', '#fda4af') })
  );
  cathSign.position.set(-6.05, 4.2, 0); cathSign.rotation.y = -Math.PI / 2; cathG.add(cathSign);
  w.baguioGroup.add(cathG);
  w.baguioColliders.push({ minX: 49.5, maxX: 65.5, minZ: -42.5, maxZ: -25.5 });

  // 3F. MINES VIEW OVERLOOK DECK & BRASS TELESCOPES (bag_minesview x:0, z:-48)
  const mvDeck = new THREE.Mesh(new THREE.BoxGeometry(34, 0.6, 10.5), stoneDeckMat);
  mvDeck.position.set(0, 0.3, -51.5);
  w.baguioGroup.add(mvDeck);
  // Scenic Overlook Balustrade Rail along North Edge (z = -56.4)
  const railBeam = new THREE.Mesh(new THREE.BoxGeometry(34, 0.22, 0.24), woodTrimM);
  railBeam.position.set(0, 1.55, -56.4);
  w.baguioGroup.add(railBeam);
  for (let rx = -16; rx <= 16; rx += 3.2) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.35, 0.26), woodTrimM);
    post.position.set(rx, 0.95, -56.4);
    w.baguioGroup.add(post);
  }
  // 3 Brass Sightseeing Telescopes facing the Glowing Cordillera Mountain Villages!
  [-8.5, 0, 8.5].forEach(tx => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.55, 8), darkRoofM);
    stand.position.set(tx, 1.35, -55.2); w.baguioGroup.add(stand);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.95, 8), brassM);
    scope.rotation.x = Math.PI / 2 - 0.18; scope.position.set(tx, 2.15, -55.3); w.baguioGroup.add(scope);
  });
  // Mines View Arch Sign
  const mvSign = new THREE.Mesh(
    new THREE.PlaneGeometry(12.5, 1.4),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🔭 MINES VIEW OVERLOOK · CORDILLERA VALLEY', '#1e293b', '#fde047', '#38bdf8') })
  );
  mvSign.position.set(0, 4.8, -56.2);
  w.baguioGroup.add(mvSign);
  [-6.2, 6.2].forEach(px => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 0.4), woodTrimM);
    p.position.set(px, 2.6, -56.2); w.baguioGroup.add(p);
  });

  // 3G. WRIGHT PARK PINE STABLES & ANIMATED PONIES (bag_wright x:-46, z:-38)
  const barnBox = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.6, 8.5), new THREE.MeshLambertMaterial({ color: 0x7c2d12 }));
  barnBox.position.set(-56.5, 2.3, -40);
  w.baguioGroup.add(barnBox);
  const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 2.8, 4), greenRoofM);
  barnRoof.rotation.y = Math.PI / 4; barnRoof.position.set(-56.5, 6.0, -40);
  w.baguioGroup.add(barnRoof);
  const wrightSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 1.2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🐴 WRIGHT PARK PINE STABLES · PONY RIDES', '#14532d', '#fef08a', '#fbbf24') })
  );
  wrightSign.position.set(-51.1, 4.0, -40); wrightSign.rotation.y = Math.PI / 2;
  w.baguioGroup.add(wrightSign);
  w.baguioColliders.push({ minX: -62.2, maxX: -50.8, minZ: -44.8, maxZ: -35.2 });

  // Reflection Pool + 4 Cute Baguio Ponies (including famous pink-mane tourist pony!)
  const wPool = new THREE.Mesh(new THREE.BoxGeometry(12, 0.14, 3.6), new THREE.MeshPhongMaterial({ color: 0x0ea5e9, shininess: 100 }));
  wPool.position.set(-34, 0.08, -42);
  w.baguioGroup.add(wPool);
  const ponyCols = [
    { body: 0x92400e, mane: 0x1c1917 },
    { body: 0xf8fafc, mane: 0xf472b6 }, // Famous pastel-mane Baguio pony!
    { body: 0x78350f, mane: 0xfef08a },
    { body: 0xd6b27a, mane: 0x451a03 }
  ];
  ponyCols.forEach((pc, pi) => {
    const pg = new THREE.Group();
    const bm = new THREE.MeshLambertMaterial({ color: pc.body });
    const mm = new THREE.MeshLambertMaterial({ color: pc.mane });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 1.55), bm); body.position.y = 1.05; pg.add(body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.75, 0.42), bm); neck.position.set(0, 1.55, 0.65); neck.rotation.x = 0.25; pg.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.62), bm); head.position.set(0, 1.88, 0.92); pg.add(head);
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.35), mm); mane.position.set(0, 1.62, 0.44); pg.add(mane);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), mm); tail.position.set(0, 1.0, -0.85); pg.add(tail);
    [[-0.28, 0.55], [0.28, 0.55], [-0.28, -0.55], [0.28, -0.55]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 0.18), bm); leg.position.set(lx, 0.38, lz); pg.add(leg);
    });
    pg.position.set(-46 + (pi - 1.5) * 3.0, 0, -47.5);
    w.baguioGroup.add(pg);
    w.baguioPonies.push({ mesh: pg, baseX: -46 + (pi - 1.5) * 3.0, baseZ: -47.5, phase: pi * 1.4 });
  });

  // 3H. CAMP JOHN HAY PINE LODGE & PICNIC GROVE (bag_johnhay x:44, z:22)
  const lodge = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.8, 8.8), new THREE.MeshLambertMaterial({ color: 0x78350f }));
  lodge.position.set(55.5, 2.4, 24);
  w.baguioGroup.add(lodge);
  const lodgeRoof = new THREE.Mesh(new THREE.ConeGeometry(8.0, 3.4, 4), greenRoofM);
  lodgeRoof.rotation.y = Math.PI / 4; lodgeRoof.position.set(55.5, 6.4, 24);
  w.baguioGroup.add(lodgeRoof);
  const lodgeWin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.0, 4.6), warmWinM);
  lodgeWin.position.set(50.2, 2.4, 24);
  w.baguioGroup.add(lodgeWin);
  const jhSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 1.2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🌲 CAMP JOHN HAY · PINE PICNIC TRAIL', '#14532d', '#fef08a', '#86efac') })
  );
  jhSign.position.set(50.15, 4.3, 24); jhSign.rotation.y = -Math.PI / 2;
  w.baguioGroup.add(jhSign);
  w.baguioColliders.push({ minX: 49.8, maxX: 61.2, minZ: 19.2, maxZ: 28.8 });

  // Red-checkered picnic tables in Camp John Hay clearing
  [[44, 28], [48, 17]].forEach(([px, pz]) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 1.4), new THREE.MeshLambertMaterial({ color: 0xdc2626 }));
    t.position.set(px, 0.9, pz); w.baguioGroup.add(t);
    const l = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 0.8), woodTrimM);
    l.position.set(px, 0.425, pz); w.baguioGroup.add(l);
  });

  // 3I. JUN-JUN'S BAGUIO FRANCHISE CAFÉ BRANCH (bag_branch x:26, z:18)
  const branchPlot = new THREE.Group();
  branchPlot.position.set(34.5, 0, 18);
  const brLease = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🏢 FRANCHISE LOT · EXPAND HERE!', '#1e293b', '#fde047', '#38bdf8') })
  );
  brLease.position.set(-3.2, 2.2, 0); brLease.rotation.y = -Math.PI / 2;
  branchPlot.add(brLease);
  w.baguioBranchLease = brLease;

  w.baguioBranchGroup = new THREE.Group();
  w.baguioBranchGroup.visible = false;
  const brBody = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 6.8), new THREE.MeshLambertMaterial({ color: 0xfef08a }));
  brBody.position.set(0, 2.6, 0); w.baguioBranchGroup.add(brBody);
  const brRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 4), new THREE.MeshLambertMaterial({ color: 0x0284c7 }));
  brRoof.rotation.y = Math.PI / 4; brRoof.position.set(0, 6.4, 0); w.baguioBranchGroup.add(brRoof);
  const brWin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 4.4), warmWinM);
  brWin.position.set(-3.65, 2.2, 0); w.baguioBranchGroup.add(brWin);
  const brSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 1.15),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🧋 JUN-JUN BAGUIO SESSION CAFÉ', '#0284c7', '#fef08a', '#facc15') })
  );
  brSign.position.set(-3.7, 4.2, 0); brSign.rotation.y = -Math.PI / 2; w.baguioBranchGroup.add(brSign);
  branchPlot.add(w.baguioBranchGroup);
  w.baguioGroup.add(branchPlot);
  w.baguioColliders.push({ minX: 30.5, maxX: 38.6, minZ: 14.2, maxZ: 21.8 });

  // -----------------------------------------------------------------------
  // 4. ROLLING CORDILLERA MOUNTAINS + 360+ TERRACED HILLSIDE VILLAGE HOUSES +
  //    550+ FARAWAY TWINKLING MOUNTAIN CITY LIGHTS & ROAD RIBBONS! (INSTANCED!)
  // -----------------------------------------------------------------------
  const bagBatch = new InstancedBatcher(w.baguioGroup);
  const pineLeaf1M = applyWindShader(new THREE.MeshLambertMaterial({ color: 0x14532d }), 'pine');
  const pineLeaf2M = applyWindShader(new THREE.MeshLambertMaterial({ color: 0x166534 }), 'pine');
  const pineTrunkM = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
  const mtnM1 = new THREE.MeshLambertMaterial({ color: 0x163a2a });
  const mtnM2 = new THREE.MeshLambertMaterial({ color: 0x24583f });
  const whiteLam = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const lampPostM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const lampGlowM = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const padM = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  const lotM = new THREE.MeshBasicMaterial({ color: 0xf472b6 });

  bagBatch
    .define('pineTrunk', new THREE.CylinderGeometry(0.28, 0.42, 3.6, 6), pineTrunkM)
    .define('pineCone1', new THREE.ConeGeometry(2.4, 5.6, 7), pineLeaf1M)
    .define('pineCone2', new THREE.ConeGeometry(1.75, 4.2, 7), pineLeaf2M)
    .define('mtnPeak',   new THREE.ConeGeometry(1.0, 1.0, 7), mtnM1)
    .define('mtnHill',   new THREE.DodecahedronGeometry(1.0, 2), mtnM2)
    .define('hillHouse', new THREE.BoxGeometry(1.0, 1.0, 1.0), whiteLam)
    .define('hillRoof',  new THREE.ConeGeometry(0.84, 0.46, 4), whiteLam)
    .define('hillStilt', new THREE.BoxGeometry(0.92, 1.0, 0.92), stoneWallM)
    .define('lanPost',   new THREE.CylinderGeometry(0.12, 0.18, 4.2, 6), lampPostM)
    .define('lanArm',    new THREE.BoxGeometry(0.75, 0.12, 0.12), lampPostM)
    .define('lanCap',    new THREE.ConeGeometry(0.45, 0.32, 6), lampPostM)
    .define('lilyPad',   new THREE.CylinderGeometry(0.6, 0.6, 0.05, 8), padM)
    .define('lotus',     new THREE.DodecahedronGeometry(0.2, 0), lotM)
    .define('flowerBed', new THREE.DodecahedronGeometry(0.45, 0), whiteLam);

  // Separate InstancedBatcher for Glowing Mountain City Lights (fog: false so distant lights sparkle vividly at night!)
  const cityLightGroup = new THREE.Group();
  w.baguioGroup.add(cityLightGroup);
  const cityLightBatch = new InstancedBatcher(cityLightGroup);
  const lightBasicM = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  cityLightBatch
    .define('winLight',   new THREE.BoxGeometry(1.0, 1.0, 1.0), lightBasicM)
    .define('streetGlow', new THREE.SphereGeometry(0.62, 6, 6), lightBasicM);

  // Crisp Starry Cordillera Night Sky!
  const bStarPos = new Float32Array(260 * 3);
  for (let si = 0; si < 260; si++) {
    const a = (si * 2.39996) % (Math.PI * 2);
    const r = 95 + (si % 11) * 14;
    bStarPos[si * 3]     = Math.cos(a) * r;
    bStarPos[si * 3 + 1] = 48 + (si % 9) * 9.5;
    bStarPos[si * 3 + 2] = Math.sin(a) * r - 20;
  }
  const bStarGeo = new THREE.BufferGeometry();
  bStarGeo.setAttribute('position', new THREE.BufferAttribute(bStarPos, 3));
  w.baguioStars = new THREE.Points(
    bStarGeo,
    new THREE.PointsMaterial({ color: 0xfef9c3, size: 1.45, transparent: true, opacity: 0.92, fog: false })
  );
  w.baguioStars.visible = false;
  w.baguioGroup.add(w.baguioStars);

  // Deterministic pseudo-random helper so Baguio mountain villages look hand-crafted every run
  let seed = 1909;
  const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // 4A. Sweeping Cordillera Mountains framing an EPIC open Mines View Valley Panorama!
  const hills = [];
  const hillConfigs = [
    // Northern Mines View Panorama Rolling Hills (pushed back cleanly so the entire terraced hillside village sweeps across the view!)
    { x: -102, z: -124, rx: 46, ry: 26, rz: 32, cy: 3 },
    { x: -42,  z: -136, rx: 48, ry: 32, rz: 34, cy: 4 },
    { x: 24,   z: -134, rx: 48, ry: 30, rz: 34, cy: 4 },
    { x: 92,   z: -122, rx: 46, ry: 28, rz: 32, cy: 3 },
    // Far Majestic Cordillera Peaks rising behind the village ridges (with upper ridge lights!)
    { x: -125, z: -186, rx: 72, ry: 58, rz: 50, peak: true },
    { x: -32,  z: -198, rx: 80, ry: 72, rz: 54, peak: true },
    { x: 64,   z: -190, rx: 76, ry: 64, rz: 50, peak: true },
    // Eastern Cathedral & Mines Ridge Hills
    { x: 124,  z: -62,  rx: 38, ry: 26, rz: 42, cy: 3 },
    { x: 128,  z: 8,    rx: 36, ry: 24, rz: 42, cy: 3 },
    { x: 122,  z: 68,   rx: 38, ry: 24, rz: 38, cy: 3 },
    { x: 168,  z: -24,  rx: 58, ry: 54, rz: 66, peak: true },
    // Western Quirino Hill & La Trinidad Stobosa Terraced Hills
    { x: -124, z: -56,  rx: 38, ry: 28, rz: 42, cy: 3 },
    { x: -128, z: 12,   rx: 38, ry: 26, rz: 42, cy: 3 },
    { x: -120, z: 70,   rx: 38, ry: 24, rz: 38, cy: 3 },
    { x: -168, z: -18,  rx: 58, ry: 54, rz: 66, peak: true },
    // Southern Marcos Highway / Kennon Road Backdrop Hills
    { x: -52,  z: 118,  rx: 46, ry: 24, rz: 32, cy: 3 },
    { x: 44,   z: 120,  rx: 46, ry: 26, rz: 34, cy: 3 }
  ];

  hillConfigs.forEach(hc => {
    if (hc.peak) {
      bagBatch.add('mtnPeak', [hc.x, hc.ry * 0.46, hc.z], [0, rng() * 3.14, 0], [hc.rx, hc.ry, hc.rz]);
      // Distant high-altitude mountain ridge hamlet lights shimmering far away!
      for (let fl = 0; fl < 14; fl++) {
        const ang = (rng() - 0.5) * 1.4;
        const hFrac = 0.25 + rng() * 0.48;
        const rHere = (1 - hFrac) * 0.96;
        const lx = hc.x + Math.sin(ang) * hc.rx * rHere;
        const lz = hc.z + Math.cos(ang) * hc.rz * rHere + 2.5;
        const ly = hc.ry * hFrac + 2.0;
        cityLightBatch.add('streetGlow', [lx, ly, lz], null, [1.25, 1.25, 1.25], fl % 3 === 0 ? 0xfef08a : 0xfdba74);
      }
    } else {
      bagBatch.add('mtnHill', [hc.x, hc.cy, hc.z], [0, 0, 0], [hc.rx, hc.ry, hc.rz]);
      hills.push(hc);
    }
  });

  // 4B. 340+ Terraced Pastel Baguio & Stobosa Hillside Village Houses ON THE OUTER SLOPE SURFACE!
  const hillWallPalette = [
    0xfef3c7, 0xfecdd3, 0xbae6fd, 0xfde68a, 0xd9f99d,
    0xfed7aa, 0xe9d5ff, 0xf8fafc, 0xfca5a5, 0x99f6e4
  ];
  const hillRoofPalette = [
    0x991b1b, 0x166534, 0x1e3a8a, 0x64748b, 0xb45309, 0x475569
  ];
  const lightPalette = [0xfef08a, 0xfde047, 0xfdba74, 0xfffbeb, 0xbae6fd];

  hills.forEach((hc) => {
    // Rich dense Stobosa-style terraced clusters on the valley-facing slope (34 homes on north Mines View ridge!)
    const isNorthVista = hc.z < -90;
    const count = isNorthVista ? 38 : 22;
    const toCenterAng = Math.atan2(-hc.x, -hc.z);

    for (let i = 0; i < count; i++) {
      // Spread evenly in terraced rows across the valley-facing front arc of the ellipsoid
      const row = (i % 5) / 4; // 5 clean hillside elevation tiers!
      const phi = 0.10 + row * 0.54 + (rng() - 0.5) * 0.06;
      const spreadAng = toCenterAng + (rng() - 0.5) * (isNorthVista ? 1.75 : 1.55);
      const horiz = Math.cos(phi);

      // CRITICAL: 1.04x OUTSIDE the exact ellipsoid surface so ZERO houses are buried inside the hill!
      const surfX = hc.x + Math.sin(spreadAng) * hc.rx * horiz * 1.04;
      const surfZ = hc.z + Math.cos(spreadAng) * hc.rz * horiz * 1.04;
      const surfY = hc.cy + hc.ry * Math.sin(phi);

      const hw = 3.8 + rng() * 3.4;
      const hh = 2.8 + rng() * 3.0;
      const hd = 3.2 + rng() * 2.4;
      const yaw = spreadAng;
      const wCol = hillWallPalette[Math.floor(rng() * hillWallPalette.length)];
      const rCol = hillRoofPalette[Math.floor(rng() * hillRoofPalette.length)];

      // Concrete hillside retaining foundation descending cleanly into the slope
      bagBatch.add('hillStilt', [surfX, surfY - hh * 0.45, surfZ], [0, yaw, 0], [hw * 0.96, hh * 1.3, hd * 0.96]);
      // Crisp colorful Stobosa hillside house body
      bagBatch.add('hillHouse', [surfX, surfY + hh * 0.5, surfZ], [0, yaw, 0], [hw, hh, hd], wCol);
      // Sloped GI roof
      bagBatch.add('hillRoof',  [surfX, surfY + hh + 0.95, surfZ], [0, yaw + Math.PI / 4, 0], [hw * 1.12, hh * 0.55, hd * 1.12], rCol);

      // Glowing faraway house windows cleanly on the VALLEY-FACING front face (+Z local = sin(yaw), cos(yaw))!
      const nx = Math.sin(yaw), nz = Math.cos(yaw);
      const sideX = Math.cos(yaw), sideZ = -Math.sin(yaw);
      const frontDist = hd * 0.56;
      const lCol = lightPalette[Math.floor(rng() * lightPalette.length)];
      [-0.26 * hw, 0.26 * hw].forEach((off, wi) => {
        if (wi === 1 && rng() < 0.25) return; // Organic lit/unlit window variety!
        const lx = surfX + nx * frontDist + sideX * off;
        const lz = surfZ + nz * frontDist + sideZ * off;
        cityLightBatch.add('winLight', [lx, surfY + hh * 0.58, lz], [0, yaw, 0], [1.15, 0.88, 0.35], lCol);
      });
    }

    // Winding Golden Mountain Road Streetlamp Ribbon curving across every hillside!
    const ribbonSteps = isNorthVista ? 16 : 9;
    for (let rs = 0; rs < ribbonSteps; rs++) {
      const f = rs / (ribbonSteps - 1);
      const a = toCenterAng + (f - 0.5) * 1.65;
      const phi = 0.14 + Math.sin(f * Math.PI) * 0.36 + (f * 0.18);
      const h2 = Math.cos(phi);
      const rx = hc.x + Math.sin(a) * hc.rx * h2 * 1.07;
      const rz = hc.z + Math.cos(a) * hc.rz * h2 * 1.07;
      const ry = hc.cy + hc.ry * Math.sin(phi) + 1.8;
      cityLightBatch.add('streetGlow', [rx, ry, rz], null, [1.15, 1.15, 1.15], rs % 3 === 0 ? 0xfef08a : 0xfdba74);
    }

    // Tall Benguet Pine silhouettes along hill crests & upper ridges (sitting cleanly on outer slope!)
    for (let p = 0; p < 14; p++) {
      const a = toCenterAng + (rng() - 0.5) * 2.4;
      const phi = 0.52 + rng() * 0.40;
      const h2 = Math.cos(phi);
      const px = hc.x + Math.sin(a) * hc.rx * h2 * 1.02;
      const pz = hc.z + Math.cos(a) * hc.rz * h2 * 1.02;
      const py = hc.cy + hc.ry * Math.sin(phi) - 0.6;
      const sc = 1.2 + rng() * 0.65;
      bagBatch.add('pineTrunk', [px, py + 1.4 * sc, pz], null, [sc, sc, sc]);
      bagBatch.add('pineCone1', [px, py + 4.4 * sc, pz], null, [sc, sc, sc]);
      bagBatch.add('pineCone2', [px, py + 7.2 * sc, pz], null, [sc, sc, sc]);
    }
  });

  // 4C. In-Valley Cozy Baguio Pine Homes (around valley rim so it feels super lived-in!)
  const valleyHomes = [
    [-58, 28], [-58, 12], [-58, -6], [-58, -22],
    [58, 38],  [58, 6],   [58, -14], [-38, 42], [38, 42], [-22, 46]
  ];
  valleyHomes.forEach(([vx, vz], vi) => {
    const yaw = vx < 0 ? Math.PI / 2 : (vx > 45 ? -Math.PI / 2 : Math.PI);
    const wCol = hillWallPalette[(vi * 3) % hillWallPalette.length];
    const rCol = hillRoofPalette[(vi * 2) % hillRoofPalette.length];
    bagBatch.add('hillHouse', [vx, 2.3, vz], [0, yaw, 0], [7.2, 4.6, 6.2], wCol);
    bagBatch.add('hillRoof',  [vx, 5.7, vz], [0, yaw + Math.PI / 4, 0], [8.0, 2.5, 7.0], rCol);
    cityLightBatch.add('winLight', [vx + (vx < 0 ? 3.7 : (vx > 45 ? -3.7 : 0)), 2.5, vz + (vz > 40 ? -3.2 : 0)], [0, yaw, 0], [2.2, 1.3, 0.35], 0xfef08a);
  });

  // 4D. 120+ Towering Valley Benguet Pine Trees (around Burnham, John Hay, Wright Park & edges!)
  const pineSpots = [];
  // Dense Camp John Hay pine grove (SE quadrant)
  for (let i = 0; i < 24; i++) {
    const px = 36 + rng() * 28, pz = 12 + rng() * 34;
    if (Math.hypot(px - 44, pz - 22) > 5.5 && Math.hypot(px - 55.5, pz - 24) > 7.5 && Math.hypot(px - 34.5, pz - 18) > 6.5) {
      pineSpots.push([px, pz, 0.95 + rng() * 0.55]);
    }
  }
  // Wright Park pine grove (NW quadrant)
  for (let i = 0; i < 22; i++) {
    const px = -64 + rng() * 32, pz = -52 + rng() * 24;
    if (Math.hypot(px + 46, pz + 38) > 6 && Math.hypot(px + 56.5, pz + 40) > 8 && Math.hypot(px + 34, pz + 42) > 7.5) {
      pineSpots.push([px, pz, 0.9 + rng() * 0.5]);
    }
  }
  // Burnham Park perimeter & scenic avenues
  for (let a = 0; a < 18; a++) {
    const ang = (a / 18) * Math.PI * 2;
    const px = Math.cos(ang) * 19.2, pz = -6 + Math.sin(ang) * 19.2;
    if (Math.abs(px) > 5.5) pineSpots.push([px, pz, 0.85 + (a % 3) * 0.14]);
  }
  // Valley perimeter pine belt (leaving clear North Mines View panorama window between x = -28..+28!)
  for (let x = -64; x <= 64; x += 8.5) {
    if (Math.abs(x) > 26) pineSpots.push([x, -56.5, 1.15 + rng() * 0.45]);
    if (Math.abs(x) > 14) pineSpots.push([x, 58.5, 1.05 + rng() * 0.4]);
  }
  for (let z = -48; z <= 48; z += 9.5) {
    pineSpots.push([-67.5, z, 1.1 + rng() * 0.45]);
    pineSpots.push([67.5, z, 1.1 + rng() * 0.45]);
  }

  pineSpots.forEach(([px, pz, sc]) => {
    bagBatch.add('pineTrunk', [px, 1.8 * sc, pz], null, [sc, sc, sc]);
    bagBatch.add('pineCone1', [px, 5.2 * sc, pz], null, [sc, sc, sc]);
    bagBatch.add('pineCone2', [px, 8.2 * sc, pz], null, [sc, sc, sc]);
  });

  // 4E. Warm Baguio Streetlamps & Burnham Flowerbeds + Lagoon Lilies
  const bagLampCoords = [];
  for (let li = 0; li < 12; li++) {
    const ang = (li / 12) * Math.PI * 2;
    bagLampCoords.push([Math.cos(ang) * 15.8, -6 + Math.sin(ang) * 15.8]);
  }
  // Session Road, Harrison Road, Mines View & South Boulevard lamps
  [-18, -8, 2, 12].forEach(z => {
    bagLampCoords.push([25.5, z]);
    bagLampCoords.push([-32.5, z]);
  });
  [-14, 0, 14].forEach(x => bagLampCoords.push([x, -44]));
  [-6.5, 6.5].forEach(x => { bagLampCoords.push([x, 30]); bagLampCoords.push([x, 42]); });

  const lampBulbGeo = new THREE.SphereGeometry(0.28, 6, 6);
  bagLampCoords.forEach(([lx, lz]) => {
    bagBatch.add('lanPost', [lx, 2.1, lz]);
    bagBatch.add('lanCap',  [lx, 4.35, lz]);
    const bulb = new THREE.Mesh(lampBulbGeo, lampGlowM);
    bulb.position.set(lx, 4.05, lz);
    w.baguioGroup.add(bulb);
    w.baguioLampGlows.push(bulb);
  });

  // Burnham Rose Garden Flowerbeds & Lagoon Lilies
  const flCols = [0xf43f5e, 0xfacc15, 0xa855f7, 0xfb923c, 0xec4899];
  for (let fi = 0; fi < 28; fi++) {
    const ang = (fi / 28) * Math.PI * 2;
    const fx = Math.cos(ang) * 16.9, fz = -6 + Math.sin(ang) * 16.9;
    if (Math.abs(fx) < 3.5 && fz > 4) continue;
    bagBatch.add('flowerBed', [fx, 0.35, fz], null, [1.0, 0.7, 1.0], flCols[fi % flCols.length]);
  }
  for (let lp = 0; lp < 16; lp++) {
    const a = lp * 1.15, r = 2.6 + (lp % 4) * 2.4;
    const px = Math.cos(a) * r, pz = -6 + Math.sin(a) * r;
    bagBatch.add('lilyPad', [px, 0.18, pz]);
    if (lp % 2 === 0) bagBatch.add('lotus', [px, 0.28, pz]);
  }

  bagBatch.build();
  cityLightBatch.build();
  w.baguioCityLightGroup = cityLightGroup;

  // -----------------------------------------------------------------------
  // 5. ANIMATED WHITE BAGUIO TAXIS, COZY JACKETED TOURISTS & DRIFTING MIST!
  // -----------------------------------------------------------------------
  const taxiWhiteM = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const taxiRoofM = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const taxiWinM = new THREE.MeshPhongMaterial({ color: 0x1e293b, shininess: 90 });
  const taxiHeadM = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const taxiWheelM = new THREE.MeshLambertMaterial({ color: 0x111827 });

  for (let ti = 0; ti < 4; ti++) {
    const tx = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 3.6), taxiWhiteM); b.position.y = 0.75; tx.add(b);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 1.9), taxiWhiteM); cab.position.set(0, 1.48, -0.15); tx.add(cab);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.5, 1.5), taxiWinM); win.position.set(0, 1.48, -0.15); tx.add(win);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.24, 0.28), taxiRoofM); sign.position.set(0, 1.96, -0.1); tx.add(sign);
    [-0.65, 0.65].forEach(hx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.12), taxiHeadM);
      hl.position.set(hx, 0.82, 1.82); tx.add(hl);
    });
    [[-0.95, 1.1], [0.95, 1.1], [-0.95, -1.1], [0.95, -1.1]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 8), taxiWheelM);
      wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.36, wz); tx.add(wh);
    });
    w.baguioGroup.add(tx);
    w.baguioTaxis.push({ mesh: tx, t: ti * 0.25, speed: 0.042 + (ti % 2) * 0.008 });
  }

  // 8 Cozy Sweater/Hoodie Tourists & Locals strolling around Baguio!
  const touristPresets = [
    { x: -16, z: 12, shirt: 0xe11d48, pants: 0x1e293b, path: 'h', r: 8 },
    { x: 16,  z: 10, shirt: 0x0284c7, pants: 0x334155, path: 'v', r: 9 },
    { x: 28,  z: -4, shirt: 0xd97706, pants: 0x1e293b, path: 'v', r: 10 },
    { x: -35, z: -8, shirt: 0x9333ea, pants: 0x0f172a, path: 'v', r: 9 },
    { x: -4,  z: -48,shirt: 0x16a34a, pants: 0x1e293b, path: 'h', r: 7 },
    { x: 46,  z: -28,shirt: 0xf43f5e, pants: 0x334155, path: 'v', r: 5 },
    { x: -42, z: -36,shirt: 0x0d9488, pants: 0x1e293b, path: 'h', r: 6 },
    { x: 42,  z: 24, shirt: 0x7c3aed, pants: 0x1f2937, path: 'h', r: 6 }
  ];
  touristPresets.forEach((tp, idx) => {
    const npc = buildVoxelPerson({ shirt: tp.shirt, pants: tp.pants, pack: idx % 2 ? 0xfacc15 : 0x38bdf8 });
    npc.position.set(tp.x, 0, tp.z);
    w.baguioGroup.add(npc);
    w.baguioTourists.push({ mesh: npc, bx: tp.x, bz: tp.z, path: tp.path, r: tp.r, phase: idx * 1.1 });
  });

  // 16 Drifting Cordillera Pine Mist Clouds
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.19, depthWrite: false });
  const mistGeo = new THREE.BoxGeometry(16, 1.8, 7.5);
  for (let mi = 0; mi < 16; mi++) {
    const ms = new THREE.Mesh(mistGeo, mistMat);
    ms.position.set(-64 + (mi % 8) * 18, 4.2 + (mi % 3) * 2.2, -52 + Math.floor(mi / 8) * 58 + (mi % 3) * 10);
    w.baguioGroup.add(ms);
    w.baguioMist.push({ mesh: ms, speed: 1.5 + (mi % 4) * 0.45 });
  }

  // Soft warm ambient fill lights for Burnham & Session Road dusk ambiance
  const bagL1 = new THREE.PointLight(0xe0f2fe, 0.65, 110); bagL1.position.set(0, 22, -6); w.baguioGroup.add(bagL1);
  const bagL2 = new THREE.PointLight(0xffe4b5, 0.75, 85);  bagL2.position.set(30, 14, -10); w.baguioGroup.add(bagL2);
  const bagL3 = new THREE.PointLight(0xfde68a, 0.70, 85);  bagL3.position.set(-36, 12, -14); w.baguioGroup.add(bagL3);
  w.baguioNightLights = [bagL2, bagL3];
}
