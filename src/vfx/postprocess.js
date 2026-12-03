// =========================================================================
// STUDIO-GRADE 3D POST-PROCESSING PIPELINE (Zero-Dependency Three.js r128)
// - Selective Soft-Knee Emissive Bloom (Lanterns, Streetlights, Neon, Skyline)
// - Screen-Space Volumetric Golden-Hour Sun God-Rays (16-tap Radial Scatter)
// - Crisp Luminance-Preserving Composite (Works offline & in Google Sites embed!)
// =========================================================================

export class StudioPostFX {
  constructor(renderer) {
    this.renderer = renderer;
    this.supported = true;
    this.lastStats = { calls: 0, triangles: 0, active: false, bloom: 0, godRays: 0 };
    this._width = 1280;
    this._height = 720;
    this._dpr = 1;

    try {
      const rtOpts = {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        depthBuffer: true,
        stencilBuffer: false
      };
      const bloomOpts = {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false
      };
      this.sceneRT = new THREE.WebGLRenderTarget(1280, 720, rtOpts);
      this.rtA = new THREE.WebGLRenderTarget(320, 180, bloomOpts);
      this.rtB = new THREE.WebGLRenderTarget(320, 180, bloomOpts);

      this.fsCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.fsGeo = new THREE.PlaneGeometry(2, 2);

      const commonVert = `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `;

      // Pass 2: Selective Soft-Knee Emissive Bright-Pass + Delicate Horizon Sun Glow Rays
      this.extractMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene:          { value: this.sceneRT.texture },
          uThreshold:      { value: 0.84 },
          uSunScreenPos:   { value: new THREE.Vector2(0.5, 0.55) },
          uGodRayStrength: { value: 0.0 },
          uGodRayTint:     { value: new THREE.Color(0xffbe73) }
        },
        vertexShader: commonVert,
        fragmentShader: `
          uniform sampler2D tScene;
          uniform float uThreshold;
          uniform vec2 uSunScreenPos;
          uniform float uGodRayStrength;
          uniform vec3 uGodRayTint;
          varying vec2 vUv;

          void main() {
            vec3 col = texture2D(tScene, vUv).rgb;
            // Subtle studio selective bloom (soft knee, gentle highlight roll-off — never overstimulating!)
            float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
            float peak = max(col.r, max(col.g, col.b));
            float energy = luma * 0.65 + peak * 0.35;
            float soft = smoothstep(uThreshold - 0.08, uThreshold + 0.20, energy);
            vec3 bloom = col * soft * 0.78;

            // Gentle True-Horizon Crepuscular Atmospheric Scatter radiating softly from the actual sun disc
            vec3 rays = vec3(0.0);
            if (uGodRayStrength > 0.005) {
              vec2 toSun = vUv - uSunScreenPos;
              float sunDist = length(toSun * vec2(1.55, 1.0));
              // Tight natural atmospheric scatter around the horizon sun (zero weird sky-downward cones!)
              float radialMask = exp(-sunDist * 2.65) * smoothstep(0.95, 0.06, sunDist);
              vec2 delta = toSun * (1.0 / 14.0) * 0.52;
              vec2 uv = vUv;
              float illumDecay = 1.0;
              for (int i = 0; i < 14; i++) {
                uv -= delta;
                vec2 suv = clamp(uv, 0.002, 0.998);
                vec3 sc = texture2D(tScene, suv).rgb;
                float sl = dot(sc, vec3(0.299, 0.587, 0.114));
                float skyMask = smoothstep(0.68, 0.96, sl);
                rays += sc * skyMask * illumDecay * 0.045;
                illumDecay *= 0.89;
              }
              // Soft solar halo right around sun disc for warm golden-hour atmosphere
              float halo = exp(-sunDist * 4.4) * 0.22;
              rays = (rays * radialMask + vec3(halo)) * uGodRayTint * uGodRayStrength;
            }

            gl_FragColor = vec4(bloom + rays, 1.0);
          }
        `
      });

      // Pass 3 & 4: Separable 9-Tap Smooth Gaussian Blur
      this.blurMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tInput:     { value: null },
          uTexelStep: { value: new THREE.Vector2(1 / 320, 0) }
        },
        vertexShader: commonVert,
        fragmentShader: `
          uniform sampler2D tInput;
          uniform vec2 uTexelStep;
          varying vec2 vUv;

          void main() {
            vec3 acc = texture2D(tInput, vUv).rgb * 0.227027;
            vec2 s1 = uTexelStep * 1.384615;
            vec2 s2 = uTexelStep * 3.230769;
            acc += texture2D(tInput, vUv + s1).rgb * 0.316216;
            acc += texture2D(tInput, vUv - s1).rgb * 0.316216;
            acc += texture2D(tInput, vUv + s2).rgb * 0.070270;
            acc += texture2D(tInput, vUv - s2).rgb * 0.070270;
            gl_FragColor = vec4(acc, 1.0);
          }
        `
      });

      // Pass 5: Crisp Studio Composite (Refined Bloom + Subtle Atmospheric Polish, Preserving Vivid Colors!)
      this.compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene:         { value: this.sceneRT.texture },
          tBloom:         { value: this.rtA.texture },
          uBloomStrength: { value: 0.24 },
          uVignette:      { value: 0.12 },
          uWarmth:        { value: 0.0 }
        },
        vertexShader: commonVert,
        fragmentShader: `
          uniform sampler2D tScene;
          uniform sampler2D tBloom;
          uniform float uBloomStrength;
          uniform float uVignette;
          uniform float uWarmth;
          varying vec2 vUv;

          void main() {
            vec3 base = texture2D(tScene, vUv).rgb;
            vec3 glow = texture2D(tBloom, vUv).rgb;

            // Gentle highlight-preserving bloom composite (never washes out signs or rides!)
            vec3 col = base + glow * uBloomStrength;
            col = col / (1.0 + max(vec3(0.0), col - vec3(0.96)) * 0.72);

            // Subtle golden-hour / twilight warmth harmony
            col.r *= (1.0 + uWarmth * 0.042);
            col.b *= (1.0 - uWarmth * 0.030);

            // Delicate cinematic vignette
            vec2 c = vUv - 0.5;
            float vig = 1.0 - dot(c, c) * uVignette;
            col *= clamp(vig, 0.86, 1.0);

            gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
          }
        `
      });

      this.fsQuad = new THREE.Mesh(this.fsGeo, this.extractMat);
      this.fsScene = new THREE.Scene();
      this.fsScene.add(this.fsQuad);
      this._projVec = new THREE.Vector3();
    } catch (err) {
      console.warn('StudioPostFX fallback to direct render:', err);
      this.supported = false;
    }
  }

  resize(cssWidth, cssHeight, dpr = 1) {
    if (!this.supported) return;
    const w = Math.max(2, Math.floor(cssWidth * dpr));
    const h = Math.max(2, Math.floor(cssHeight * dpr));
    if (w === this._width && h === this._height) return;
    this._width = w;
    this._height = h;
    this._dpr = dpr;
    this.sceneRT.setSize(w, h);
    const bw = Math.max(2, Math.floor(w * 0.25));
    const bh = Math.max(2, Math.floor(h * 0.25));
    this.rtA.setSize(bw, bh);
    this.rtB.setSize(bw, bh);
  }

  render(scene, camera, opts = {}) {
    const enabled = this.supported && opts.enabled !== false;
    if (!enabled) {
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene, camera);
      this.lastStats.calls = this.renderer.info.render.calls;
      this.lastStats.triangles = this.renderer.info.render.triangles;
      this.lastStats.active = false;
      this.lastStats.bloom = 0;
      this.lastStats.godRays = 0;
      return;
    }

    const r = this.renderer;
    const sz = r.getSize(new THREE.Vector2());
    this.resize(sz.x, sz.y, r.getPixelRatio());

    // Pass 1: Main 3D Scene -> Full-Res Render Target
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(scene, camera);
    // Snapshot true 3D scene draw calls & triangles before fullscreen post passes
    this.lastStats.calls = r.info.render.calls;
    this.lastStats.triangles = r.info.render.triangles;

    // Project sun world position into normalized screen coordinates for Golden-Hour God-Rays!
    let godRayStrength = 0.0;
    if (opts.sunWorldPos && (opts.godRayFactor || 0) > 0.01) {
      this._projVec.copy(opts.sunWorldPos).project(camera);
      // Only cast radial rays when sun is in front of camera (ndc z < 1.0)
      if (this._projVec.z < 1.0) {
        const sx = this._projVec.x * 0.5 + 0.5;
        const sy = this._projVec.y * 0.5 + 0.5;
        const edgeFade = Math.max(0, 1.0 - Math.hypot(sx - 0.5, sy - 0.5) * 0.65);
        this.extractMat.uniforms.uSunScreenPos.value.set(sx, sy);
        godRayStrength = (opts.godRayFactor || 0) * Math.max(0.15, edgeFade);
      }
    }

    const threshold = opts.threshold ?? 0.78;
    const bloomStrength = opts.bloomStrength ?? 0.48;
    this.extractMat.uniforms.uThreshold.value = threshold;
    this.extractMat.uniforms.uGodRayStrength.value = godRayStrength;
    if (opts.godRayTint) this.extractMat.uniforms.uGodRayTint.value.setHex(opts.godRayTint);

    // Pass 2: Bright Extract + Radial God-Rays -> rtA (Quarter-Res)
    this.fsQuad.material = this.extractMat;
    r.setRenderTarget(this.rtA);
    r.render(this.fsScene, this.fsCamera);

    // Pass 3: Horizontal 9-Tap Gaussian Blur (rtA -> rtB)
    const bw = Math.max(2, this.rtA.width);
    const bh = Math.max(2, this.rtA.height);
    this.blurMat.uniforms.tInput.value = this.rtA.texture;
    this.blurMat.uniforms.uTexelStep.value.set(1.35 / bw, 0.0);
    this.fsQuad.material = this.blurMat;
    r.setRenderTarget(this.rtB);
    r.render(this.fsScene, this.fsCamera);

    // Pass 4: Vertical 9-Tap Gaussian Blur (rtB -> rtA)
    this.blurMat.uniforms.tInput.value = this.rtB.texture;
    this.blurMat.uniforms.uTexelStep.value.set(0.0, 1.35 / bh);
    r.setRenderTarget(this.rtA);
    r.render(this.fsScene, this.fsCamera);

    // Pass 5: Composite Full-Res Scene + Velvety Bloom + God-Rays -> Screen
    this.compositeMat.uniforms.uBloomStrength.value = bloomStrength;
    this.compositeMat.uniforms.uWarmth.value = opts.warmth ?? 0.0;
    this.compositeMat.uniforms.uVignette.value = opts.vignette ?? 0.14;
    this.fsQuad.material = this.compositeMat;
    r.setRenderTarget(null);
    r.render(this.fsScene, this.fsCamera);

    this.lastStats.active = true;
    this.lastStats.bloom = bloomStrength;
    this.lastStats.godRays = godRayStrength;
  }

  dispose() {
    if (!this.supported) return;
    this.sceneRT.dispose();
    this.rtA.dispose();
    this.rtB.dispose();
    this.fsGeo.dispose();
    this.extractMat.dispose();
    this.blurMat.dispose();
    this.compositeMat.dispose();
  }
}
