// =========================================================================
// ZERO-ALLOCATION PARTICLE OBJECT POOLS (InstancedMesh-backed)
// Eliminates all per-frame THREE.Mesh / Geometry / Material allocations!
// Covers: exhaustPuffs, steamPuffs, tireDust, waterSplashes, fallingLeaves,
//         windDebris, fireworkParticles, shootingStars, rainRipples, wetFootprints
// =========================================================================

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

class PooledInstancedEmitter {
  constructor(parentGroup, geometry, material, capacity) {
    this.capacity = capacity;
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.slots = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.slots[i] = {
        active: false,
        kind: 0,
        x: 0, y: -999, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0, vrz: 0,
        sx: 0, sy: 0, sz: 0,
        grow: 0,
        gravity: 0,
        swayAmp: 0,
        swayPhase: 0,
        groundClamp: -999,
        life: 0,
        maxLife: 1
      };
      _dummy.position.set(0, -999, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(0xffffff);
      this.mesh.setColorAt(i, _color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    parentGroup.add(this.mesh);
    this.cursor = 0;
    this.activeCount = 0;
  }

  spawn(opts) {
    // Find an inactive slot starting from cursor (ring-buffer overwrite if full)
    let idx = -1;
    for (let n = 0; n < this.capacity; n++) {
      const i = (this.cursor + n) % this.capacity;
      if (!this.slots[i].active) { idx = i; break; }
    }
    if (idx === -1) idx = this.cursor;
    this.cursor = (idx + 1) % this.capacity;

    const s = this.slots[idx];
    if (!s.active) this.activeCount++;
    s.active = true;
    s.x = opts.x; s.y = opts.y; s.z = opts.z;
    s.vx = opts.vx || 0; s.vy = opts.vy || 0; s.vz = opts.vz || 0;
    s.rx = opts.rx || 0; s.ry = opts.ry || 0; s.rz = opts.rz || 0;
    s.vrx = opts.vrx || 0; s.vry = opts.vry || 0; s.vrz = opts.vrz || 0;
    s.sx = opts.sx ?? 0.25; s.sy = opts.sy ?? 0.25; s.sz = opts.sz ?? 0.25;
    s.grow = opts.grow || 0;
    s.fadeScale = opts.fadeScale !== false;
    s.gravity = opts.gravity || 0;
    s.swayAmp = opts.swayAmp || 0;
    s.swayPhase = opts.swayPhase || 0;
    s.groundClamp = opts.groundClamp ?? -999;
    s.killBelowY = opts.killBelowY ?? -999;
    s.life = opts.life || 0.6;
    s.maxLife = s.life;

    _color.setHex(opts.color ?? 0xffffff);
    this.mesh.setColorAt(idx, _color);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt, tNow) {
    if (this.activeCount === 0) return;
    let dirty = false;
    for (let i = 0; i < this.capacity; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      dirty = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        this.activeCount--;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      if (s.gravity !== 0) s.vy += s.gravity * dt;
      s.x += s.vx * dt + (s.swayAmp ? Math.sin(tNow * 2.2 + s.swayPhase) * s.swayAmp * dt : 0);
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.groundClamp > -900 && s.y < s.groundClamp) s.y = s.groundClamp;
      if (s.killBelowY > -900 && s.y <= s.killBelowY) {
        s.life = 0;
        s.active = false;
        this.activeCount--;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      s.rx += s.vrx * dt;
      s.ry += s.vry * dt;
      s.rz += s.vrz * dt;

      const frac = Math.max(0, s.life / s.maxLife);
      const elapsed = 1 - frac;
      const gMult = 1 + elapsed * s.grow;
      const fMult = s.fadeScale ? Math.min(1, frac * 2.2) : 1;
      const m = gMult * fMult;

      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(s.rx, s.ry, s.rz);
      _dummy.scale.set(s.sx * m, s.sy * m, s.sz * m);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear() {
    if (this.activeCount === 0) return;
    for (let i = 0; i < this.capacity; i++) {
      this.slots[i].active = false;
      _dummy.position.set(0, -999, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.activeCount = 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class ParticlePools {
  constructor(townGroup) {
    // 1. Unified Box Particle Pool (exhaust, steam, tire dust, splashes, leaves, debris, fireworks, stars)
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const boxMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
    this.boxes = new PooledInstancedEmitter(townGroup, boxGeo, boxMat, 320);

    // 2. Raindrop Ripple Ring Pool
    const ringGeo = new THREE.RingGeometry(0.12, 0.24, 12);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false });
    this.rings = new PooledInstancedEmitter(townGroup, ringGeo, ringMat, 48);

    // 3. Wet Footprints Disc Pool
    const discGeo = new THREE.CircleGeometry(0.22, 6);
    const discMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false });
    this.discs = new PooledInstancedEmitter(townGroup, discGeo, discMat, 32);
  }

  spawnExhaust(x, y, z, size = 0.26, color = 0x94a3b8, life = 0.65) {
    this.boxes.spawn({ x, y, z, vy: 1.1, sx: size, sy: size, sz: size, grow: 0.9, color, life });
  }

  spawnSteam(x, y, z) {
    this.boxes.spawn({ x, y, z, vy: 1.05, sx: 0.26, sy: 0.26, sz: 0.26, grow: 0.75, color: 0xf8fafc, life: 1.4 });
  }

  spawnTireDust(x, y, z) {
    this.boxes.spawn({ x, y, z, vy: 0.7, sx: 0.24, sy: 0.24, sz: 0.24, grow: 0.6, color: 0xe2e8f0, life: 0.4 });
  }

  spawnWaterSplash(x, y, z, wet) {
    this.boxes.spawn({
      x, y, z,
      vx: (Math.random() - 0.5) * 2.4,
      vy: wet ? 2.6 : 1.0,
      vz: (Math.random() - 0.5) * 2.4,
      gravity: -8.5,
      groundClamp: 0.05,
      sx: 0.18, sy: 0.18, sz: 0.18,
      color: wet ? 0x7dd3fc : 0xd6d3d1,
      life: 0.38
    });
  }

  spawnLeaf(x, y, z) {
    this.boxes.spawn({
      x, y, z,
      vy: -1.15,
      vry: 2.5,
      swayAmp: 1.1,
      swayPhase: Math.random() * 6,
      killBelowY: 0.15,
      sx: 0.22, sy: 0.05, sz: 0.16,
      fadeScale: false,
      color: Math.random() < 0.5 ? 0xfbbf24 : 0x84cc16,
      life: 5.5
    });
  }

  spawnWindDebris(x, y, z) {
    this.boxes.spawn({
      x, y, z,
      vx: 26,
      vrx: 7,
      vrz: 5,
      sx: 0.45, sy: 0.04, sz: 0.35,
      fadeScale: false,
      color: Math.random() < 0.5 ? 0xf8fafc : 0x84cc16,
      life: 2.2
    });
  }

  spawnFireworkSpark(x, y, z, vx, vy, vz, color, life) {
    this.boxes.spawn({
      x, y, z, vx, vy, vz,
      gravity: -9.5,
      sx: 0.32, sy: 0.32, sz: 0.32,
      color, life
    });
  }

  spawnShootingStar(x, y, z) {
    this.boxes.spawn({
      x, y, z,
      vx: 58, vy: -22,
      rz: -0.35,
      sx: 2.8, sy: 0.14, sz: 0.14,
      color: 0xfef08a,
      life: 0.9
    });
  }

  spawnRainRipple(x, z) {
    this.rings.spawn({
      x, y: 0.05, z,
      rx: -Math.PI / 2,
      sx: 1, sy: 1, sz: 1,
      grow: 2.8,
      color: 0xbae6fd,
      life: 0.55
    });
  }

  spawnWetFootprint(x, z) {
    this.discs.spawn({
      x, y: 0.04, z,
      rx: -Math.PI / 2,
      sx: 1, sy: 1, sz: 1,
      color: 0x1e293b,
      life: 1.2
    });
  }

  spawnSparkles(x, y, z, color = 0xfde047, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.45;
      const spd = 1.6 + Math.random() * 2.8;
      this.boxes.spawn({
        x: x + (Math.random() - 0.5) * 0.6,
        y: y + (Math.random() - 0.5) * 0.4,
        z: z + (Math.random() - 0.5) * 0.6,
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 2.8,
        vz: Math.sin(ang) * spd,
        vrx: 6, vry: 8, vrz: 5,
        gravity: -6.2,
        groundClamp: 0.08,
        sx: 0.22, sy: 0.22, sz: 0.22,
        color,
        life: 0.72 + Math.random() * 0.35
      });
    }
  }

  spawnSkidMark(x, z, yaw = 0) {
    this.discs.spawn({
      x, y: 0.036, z,
      rx: -Math.PI / 2,
      rz: yaw,
      sx: 0.9, sy: 2.1, sz: 1,
      fadeScale: false,
      color: 0x0f172a,
      life: 2.2
    });
  }

  spawnRoadSpray(x, y, z, vx = 0, vz = 0) {
    this.boxes.spawn({
      x, y, z,
      vx: vx + (Math.random() - 0.5) * 1.6,
      vy: 1.8 + Math.random() * 1.4,
      vz: vz + (Math.random() - 0.5) * 1.6,
      gravity: -8.2,
      groundClamp: 0.04,
      sx: 0.16, sy: 0.16, sz: 0.16,
      grow: 0.55,
      color: 0xbae6fd,
      life: 0.42
    });
  }

  update(dt, tNow) {
    this.boxes.update(dt, tNow);
    this.rings.update(dt, tNow);
    this.discs.update(dt, tNow);
  }

  clearAll() {
    this.boxes.clear();
    this.rings.clear();
    this.discs.clear();
  }
}
