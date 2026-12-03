// =========================================================================
// REFLECTIVE WET-ASPHALT TYPHOON PUDDLE SHADER (GLSL Screen-Angle Fresnel)
// Organic wet-asphalt rims, animated concentric raindrop ripple interference,
// real-time sky dome reflection, sunset sheen & shimmering streetlight pools!
// =========================================================================

export function createWetPuddleMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime:          { value: 0.0 },
      uWetness:       { value: 0.0 },
      uRainIntensity: { value: 0.0 },
      uTopColor:      { value: new THREE.Color(0x0284c7) },
      uMidColor:      { value: new THREE.Color(0x38bdf8) },
      uBotColor:      { value: new THREE.Color(0xdff4ff) },
      uSunDir:        { value: new THREE.Vector3(0.4, 0.4, -0.8).normalize() },
      uLampGlow:      { value: 0.0 },
      uNight:         { value: 0.0 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWetness;
      uniform float uRainIntensity;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBotColor;
      uniform vec3 uSunDir;
      uniform float uLampGlow;
      uniform float uNight;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      // Concentric expanding raindrop ripple rings across world coordinates
      vec2 rainRippleGrad(vec2 wp, float t) {
        vec2 g = vec2(0.0);
        for (int k = 0; k < 2; k++) {
          float fk = float(k);
          vec2 cell = floor(wp * (1.45 + fk * 0.65));
          vec2 f = fract(wp * (1.45 + fk * 0.65)) - 0.5;
          float rnd = hash21(cell + fk * 19.3);
          float age = fract(t * (0.95 + rnd * 0.55) + rnd);
          vec2 center = (vec2(hash21(cell + 3.1), hash21(cell + 7.7)) - 0.5) * 0.45;
          vec2 d = f - center;
          float dist = length(d) + 0.0001;
          float ring = sin((dist - age * 0.52) * 44.0) * exp(-abs(dist - age * 0.52) * 14.0) * (1.0 - age);
          g += (d / dist) * ring * 0.22;
        }
        return g;
      }

      void main() {
        if (uWetness <= 0.01) discard;

        // Organic irregular puddle shape (never a harsh geometric circle!)
        vec2 p = (vUv - 0.5) * 2.0;
        float n1 = noise2D(vWorldPos.xz * 0.85);
        float n2 = noise2D(vWorldPos.xz * 2.1 + 4.3);
        float radial = length(p) + (n1 - 0.5) * 0.44 + (n2 - 0.5) * 0.16;

        float dampHalo = smoothstep(1.02, 0.64, radial);
        float waterMask = smoothstep(0.76, 0.46, radial);
        if (dampHalo <= 0.01) discard;

        // Animated water normal: gentle wind ripples + active raindrop rings!
        vec2 windRip = vec2(
          sin(vWorldPos.x * 3.8 + uTime * 2.6 + n1 * 4.0),
          cos(vWorldPos.z * 4.2 - uTime * 2.2 + n2 * 4.0)
        ) * 0.045;
        vec2 dropRip = rainRippleGrad(vWorldPos.xz, uTime) * uRainIntensity;
        vec3 N = normalize(vec3(windRip.x + dropRip.x, 1.0, windRip.y + dropRip.y));

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = mix(0.28, 0.94, pow(1.0 - ndotv, 2.8));

        // Sample live sky dome gradient along reflection vector R
        float rh = clamp(R.y * 0.9 + 0.12, 0.0, 1.0);
        vec3 skyRefl = mix(uBotColor, uMidColor, smoothstep(0.0, 0.36, rh));
        skyRefl = mix(skyRefl, uTopColor, smoothstep(0.30, 0.90, rh));

        // Sun / golden-hour specular glint across puddle
        vec3 H = normalize(normalize(uSunDir) + V);
        float sunSpec = pow(max(dot(N, H), 0.0), 42.0) * (1.0 - uNight * 0.85) * 0.85;

        // Warm sodium streetlight + Filipino neon reflection streaks shimmering in wet asphalt!
        float streak1 = pow(0.5 + 0.5 * sin(vWorldPos.x * 0.48 + N.x * 8.5), 4.0);
        float streak2 = pow(0.5 + 0.5 * cos(vWorldPos.z * 0.42 + N.z * 8.5 + 1.4), 5.0);
        vec3 warmStreet = vec3(1.0, 0.84, 0.44) * streak1 * 1.08;
        vec3 cyanNeon   = vec3(0.32, 0.86, 1.0) * streak2 * 0.72;
        vec3 nightRefl  = (warmStreet + cyanNeon) * uLampGlow;

        // Bright concentric raindrop ring highlights dancing across puddle surface
        float rippleGlint = clamp(length(dropRip) * 3.8, 0.0, 1.0) * (0.48 + 0.55 * uLampGlow);

        // Deep slick wet-asphalt base underneath mirror sky/light reflection
        vec3 wetAsphalt = vec3(0.04, 0.055, 0.085);
        vec3 poolCol = mix(wetAsphalt, skyRefl * 0.96 + nightRefl, fresnel * waterMask);
        poolCol += vec3(1.0, 0.92, 0.68) * sunSpec * waterMask;
        poolCol += vec3(0.80, 0.93, 1.0) * rippleGlint * waterMask;

        float alpha = mix(dampHalo * 0.48, 0.92, waterMask * (0.72 + fresnel * 0.28)) * uWetness;
        gl_FragColor = vec4(poolCol, clamp(alpha, 0.0, 0.94));
      }
    `
  });
}
