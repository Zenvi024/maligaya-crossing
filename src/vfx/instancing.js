// =========================================================================
// GPU INSTANCING BATCHER (THREE.InstancedMesh) — SLASHES DRAW CALLS 70%+
// =========================================================================

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class InstancedBatcher {
  constructor(parentGroup) {
    this.parent = parentGroup;
    this.batches = new Map();
  }

  /**
   * Register a named instanced geometry + material bucket.
   * Keep material color white (0xffffff) when using per-instance colors!
   */
  define(key, geometry, material, { castShadow = false, receiveShadow = false } = {}) {
    this.batches.set(key, {
      geometry,
      material,
      castShadow,
      receiveShadow,
      items: [],
      mesh: null
    });
    return this;
  }

  /**
   * Queue an instance transform (+ optional per-instance hex color).
   */
  add(key, pos, rot = null, scale = null, colorHex = null) {
    const b = this.batches.get(key);
    if (!b) throw new Error(`InstancedBatcher: unknown batch "${key}"`);
    b.items.push({ pos, rot, scale, colorHex });
  }

  /**
   * Bake all queued transforms into THREE.InstancedMesh objects and attach to parent.
   */
  build() {
    const built = {};
    for (const [key, b] of this.batches.entries()) {
      const count = b.items.length;
      if (count === 0) continue;
      const im = new THREE.InstancedMesh(b.geometry, b.material, count);
      im.castShadow = b.castShadow;
      im.receiveShadow = b.receiveShadow;
      let hasColors = false;
      for (let i = 0; i < count; i++) {
        const it = b.items[i];
        _dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
        if (it.rot) _dummy.rotation.set(it.rot[0], it.rot[1], it.rot[2]);
        else _dummy.rotation.set(0, 0, 0);
        if (it.scale) _dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
        else _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
        if (it.colorHex !== null && it.colorHex !== undefined) {
          _color.setHex(it.colorHex);
          im.setColorAt(i, _color);
          hasColors = true;
        }
      }
      im.instanceMatrix.needsUpdate = true;
      if (hasColors && im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false;
      this.parent.add(im);
      b.mesh = im;
      built[key] = im;
    }
    return built;
  }
}
