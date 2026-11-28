// Fullscreen NDC vertex shader for 2D Night Water Physics passes
export const waterVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Smooth physical cosine-bell water disturbance / pebble drop injection
export const waterDropFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uHeightfield;
  uniform vec2 uCenter;
  uniform float uRadius;
  uniform float uStrength;
  uniform float uAspect;

  varying vec2 vUv;

  void main() {
    vec4 state = texture2D(uHeightfield, vUv);

    vec2 delta = vUv - uCenter;
    delta.x *= uAspect;
    float dist = length(delta);

    float t = clamp(1.0 - dist / max(uRadius, 0.0001), 0.0, 1.0);
    // Smooth cosine bell profile for clean circular ripples without ringing spikes
    float drop = 0.5 - 0.5 * cos(3.14159265 * t);

    // Push surface velocity and height physically
    state.r = clamp(state.r + drop * uStrength * 0.42, -1.5, 1.5);
    state.g = clamp(state.g + drop * uStrength * 0.58, -1.5, 1.5);
    state.b = clamp(max(state.b, drop * abs(uStrength) * 1.45), 0.0, 1.0);

    gl_FragColor = state;
  }
`;

// Isotropic 8-neighbor 2D Shallow-Water Wave Equation integration
export const waterStepFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uHeightfield;
  uniform vec2 uTexelSize;

  varying vec2 vUv;

  void main() {
    vec2 dx = vec2(uTexelSize.x, 0.0);
    vec2 dy = vec2(0.0, uTexelSize.y);

    vec4 center = texture2D(uHeightfield, vUv);
    float h = center.r;
    float v = center.g;
    float energy = center.b;

    // 4 cardinal neighbors (weight 0.20 each = 0.80)
    float hL = texture2D(uHeightfield, vUv - dx).r;
    float hR = texture2D(uHeightfield, vUv + dx).r;
    float hB = texture2D(uHeightfield, vUv - dy).r;
    float hT = texture2D(uHeightfield, vUv + dy).r;

    // 4 diagonal neighbors (weight 0.05 each = 0.20) -> isotropic circular wave propagation
    float hBL = texture2D(uHeightfield, vUv - dx - dy).r;
    float hBR = texture2D(uHeightfield, vUv + dx - dy).r;
    float hTL = texture2D(uHeightfield, vUv - dx + dy).r;
    float hTR = texture2D(uHeightfield, vUv + dx + dy).r;

    float avg = (hL + hR + hB + hT) * 0.20 + (hBL + hBR + hTL + hTR) * 0.05;
    float laplacian = avg - h;

    // Symplectic 2D wave equation integration
    v += laplacian * 1.85;
    v *= 0.985; // Natural physical decay — ripples travel wide across the nocturnal sea
    h += v;
    h *= 0.994; // Gentle equilibrium return

    // Soft open-ocean edge sponge absorption (prevents harsh rectangular border reflections)
    float edgeX = smoothstep(0.0, 0.042, vUv.x) * smoothstep(0.0, 0.042, 1.0 - vUv.x);
    float edgeY = smoothstep(0.0, 0.042, vUv.y) * smoothstep(0.0, 0.042, 1.0 - vUv.y);
    float sponge = mix(0.86, 1.0, edgeX * edgeY);

    v *= sponge;
    h = clamp(h * sponge, -1.5, 1.5);

    // Foam / caustic energy envelope blooming along active wave fronts
    float freshEnergy = clamp(abs(v) * 2.6 + abs(laplacian) * 2.1, 0.0, 1.0);
    energy = max(energy * 0.96, freshEnergy) * sponge;

    gl_FragColor = vec4(h, v, energy, 1.0);
  }
`;

// Photorealistic Nocturnal Mediterranean Water Display Shader + Bathymetry Wave Map Easter Egg
export const waterDisplayFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uHeightfield;
  uniform vec2 uTexelSize;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uFocusDim;
  uniform float uWireframe;
  uniform vec3 uAccentColor;

  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec3 srgbToLinear(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(2.2));
  }

  // Subtle multi-directional nocturnal Mediterranean micro-swells
  vec2 ambientSwellGradient(vec2 uv, float aspect, float t) {
    vec2 p = vec2(uv.x * aspect, uv.y);

    // Swell 1: gentle long coastal undulation
    float p1 = dot(p, vec2(4.2, 6.8)) + t * 0.52;
    vec2 g1 = vec2(4.2, 6.8) * cos(p1) * 0.0055;

    // Swell 2: secondary cross-chop shimmer
    float p2 = dot(p, vec2(-7.5, 5.1)) - t * 0.68;
    vec2 g2 = vec2(-7.5, 5.1) * cos(p2) * 0.0036;

    // Swell 3: fine capillary moon-shimmer
    float p3 = dot(p, vec2(11.4, -13.2)) + t * 0.95;
    vec2 g3 = vec2(11.4, -13.2) * cos(p3) * 0.0018;

    return g1 + g2 + g3;
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 dx = vec2(uTexelSize.x, 0.0);
    vec2 dy = vec2(0.0, uTexelSize.y);

    vec4 c = texture2D(uHeightfield, vUv);
    float hC = c.r;
    float vel = c.g;
    float foamEnergy = c.b;

    float hL = texture2D(uHeightfield, vUv - dx).r;
    float hR = texture2D(uHeightfield, vUv + dx).r;
    float hB = texture2D(uHeightfield, vUv - dy).r;
    float hT = texture2D(uHeightfield, vUv + dy).r;

    // Physical wave slope + delicate nocturnal micro-swells
    vec2 swellGrad = ambientSwellGradient(vUv, aspect, uTime);
    vec2 rippleGrad = vec2(hR - hL, hT - hB) * 3.85;
    vec2 totalGrad = rippleGrad + swellGrad;

    vec3 N = normalize(vec3(-totalGrad.x, -totalGrad.y, 1.0));
    vec3 V = vec3(0.0, 0.0, 1.0);

    // Accurate linear-space nocturnal Mediterranean water palette
    vec3 deepNight = srgbToLinear(vec3(6.0, 9.0, 10.0) / 255.0);      // #06090a midnight obsidian water
    vec3 coastalEmerald = srgbToLinear(vec3(10.0, 18.0, 17.0) / 255.0); // #0a1211 deep coastal sea
    vec3 moonSilver = srgbToLinear(vec3(216.0, 235.0, 212.0) / 255.0);  // #d8ebd4 cool moonlight
    vec3 biolumLime = uAccentColor;                                     // #c6f277 / hovered project accent

    // Subtle spatial depth gradient (soft moonlight glow from upper-right coastal horizon)
    vec2 moonCenter = vec2(0.76, 0.78);
    float moonWash = exp(-dot((vUv - moonCenter) * vec2(aspect * 0.65, 1.0), (vUv - moonCenter) * vec2(aspect * 0.65, 1.0)) * 2.1);
    vec3 waterBase = mix(deepNight, coastalEmerald, 0.35 + moonWash * 0.65);

    // 1. Moonlight Key Reflection (grazing upper-right light)
    vec3 moonDir = normalize(vec3(0.42, 0.56, 0.71));
    vec3 Hmoon = normalize(moonDir + V);
    float NdotH = max(dot(N, Hmoon), 0.0);
    float specSharp = pow(NdotH, 64.0);
    float specBroad = pow(NdotH, 12.0);

    // Gentle secondary horizon bounce from lower-left
    vec3 fillDir = normalize(vec3(-0.55, -0.32, 0.77));
    float specFill = pow(max(dot(N, normalize(fillDir + V)), 0.0), 24.0);

    // 2. Schlick Fresnel along steeper physical ripple slopes
    float slopeMag = clamp(length(rippleGrad) * 1.4, 0.0, 1.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);

    // 3. Underwater Caustics / Optical Curvature Glint from 2nd derivative
    float curvature = (hL + hR + hB + hT) - 4.0 * hC;
    float caustic = clamp(max(-curvature * 5.2, 0.0) + foamEnergy * 0.16, 0.0, 1.0);
    caustic = pow(caustic, 1.35);

    // Compose nocturnal water lighting with smart focus attenuation during reading chapters
    vec3 moonlightContrib = moonSilver * (specSharp * 0.85 + specBroad * 0.085 * (0.35 + moonWash * 0.65));
    vec3 biolumContrib = biolumLime * (fresnel * 1.25 + slopeMag * 0.14 + specFill * 0.12);
    vec3 causticContrib = mix(moonSilver, biolumLime, 0.52) * caustic * 0.24;

    vec3 waterColor = waterBase;
    waterColor += (moonlightContrib + biolumContrib + causticContrib) * uFocusDim;

    // Gentle peripheral framing vignette so center typography always breathes calmly
    vec2 centered = vUv - 0.5;
    float vig = smoothstep(0.98, 0.24, length(centered * vec2(1.08, 1.0)));
    waterColor = mix(deepNight, waterColor, mix(0.66, 1.0, vig));

    // Easter Egg [W]: Topographic Bathymetry / Wave-Height Contour Map
    float elev = hC * 9.5 + (swellGrad.x + swellGrad.y) * 1.8;
    float contour = smoothstep(0.86, 0.985, abs(sin(elev * 3.14159 - uTime * 0.45)));
    float majorContour = smoothstep(0.93, 0.995, abs(sin(elev * 1.5708)));

    // Crisp nautical coordinate grid
    vec2 gridCoord = vec2(vUv.x * aspect, vUv.y) * 16.0;
    vec2 gridLine = abs(fract(gridCoord - 0.5) - 0.5) / max(fwidth(gridCoord), vec2(0.001));
    float grid = (1.0 - min(min(gridLine.x, gridLine.y), 1.0)) * 0.09;

    float waveActivity = smoothstep(0.012, 0.18, abs(hC) + abs(vel) + foamEnergy * 0.35);
    vec3 bathyColor = deepNight;
    bathyColor += biolumLime * grid * 0.45;
    bathyColor += coastalEmerald * (0.4 + waveActivity * 1.2);
    bathyColor += biolumLime * (contour * 0.38 + majorContour * 0.55) * (0.28 + waveActivity * 0.95);

    vec3 finalColor = mix(waterColor, bathyColor, clamp(uWireframe, 0.0, 1.0));

    // Ultra-subtle film grain dithering to prevent dark-water 8-bit banding
    float grain = (hash12(gl_FragCoord.xy + fract(uTime) * 137.0) - 0.5) * 0.012;
    finalColor = max(finalColor + grain * 0.25, vec3(0.0));

    gl_FragColor = vec4(finalColor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// 16-Ring Analytical Physical Ripple Fallback Shader (non-float GPUs & reducedMotion)
export const fallbackWaterFragmentShader = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uFocusDim;
  uniform float uWireframe;
  uniform float uReduced;
  uniform vec3 uAccentColor;
  uniform vec4 uRipples[16]; // xy = center uv, z = birthTime, w = amplitude

  varying vec2 vUv;

  vec3 srgbToLinear(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(2.2));
  }

  float evalHeight(vec2 uv, float aspect, float t) {
    vec2 p = vec2(uv.x * aspect, uv.y);
    float swellSpeed = mix(1.0, 0.25, uReduced);
    float h = sin(dot(p, vec2(4.2, 6.8)) + t * 0.52 * swellSpeed) * 0.012
            + sin(dot(p, vec2(-7.5, 5.1)) - t * 0.68 * swellSpeed) * 0.008;

    if (uReduced < 0.5) {
      for (int i = 0; i < 16; i++) {
        vec4 rp = uRipples[i];
        if (rp.w > 0.001) {
          float age = max(t - rp.z, 0.0);
          if (age < 4.5) {
            vec2 d = uv - rp.xy;
            d.x *= aspect;
            float r = length(d);
            float waveFront = age * 0.48;
            float env = exp(-pow((r - waveFront) * 5.8, 2.0)) * exp(-r * 2.2) * exp(-age * 0.82);
            h += sin(r * 38.0 - age * 14.0) * env * rp.w * 0.16;
          }
        }
      }
    }
    return h;
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    float eps = 0.0035;
    float hC = evalHeight(vUv, aspect, uTime);
    float hR = evalHeight(vUv + vec2(eps, 0.0), aspect, uTime);
    float hT = evalHeight(vUv + vec2(0.0, eps), aspect, uTime);

    vec3 N = normalize(vec3((hC - hR) * 28.0, (hC - hT) * 28.0, 1.0));
    vec3 V = vec3(0.0, 0.0, 1.0);

    vec3 deepNight = srgbToLinear(vec3(6.0, 9.0, 10.0) / 255.0);
    vec3 coastalEmerald = srgbToLinear(vec3(10.0, 18.0, 17.0) / 255.0);
    vec3 moonSilver = srgbToLinear(vec3(216.0, 235.0, 212.0) / 255.0);

    vec3 moonDir = normalize(vec3(0.42, 0.56, 0.71));
    float NdotH = max(dot(N, normalize(moonDir + V)), 0.0);
    float spec = pow(NdotH, 64.0) * 0.8 + pow(NdotH, 12.0) * 0.08;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);

    vec3 col = mix(deepNight, coastalEmerald, 0.45);
    col += (moonSilver * spec + uAccentColor * fresnel * 1.15) * uFocusDim;

    if (uWireframe > 0.01) {
      float iso = smoothstep(0.86, 0.985, abs(sin(hC * 42.0 - uTime * 0.5)));
      vec3 bathy = deepNight + uAccentColor * iso * 0.7;
      col = mix(col, bathy, clamp(uWireframe, 0.0, 1.0));
    }

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
