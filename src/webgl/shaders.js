// GLSL shaders styled with Pure White / Warm Cream / Rose Whisper light stage & Deep Garnet / Vibrant Crimson contrast tunnel

export const TRIANGLE_COMMON_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void triGrid(vec2 cp, float sizePx, float pxRatio, out vec2 cell, out vec2 cc, out float grid, out vec3 kf, out vec3 kc) {
  float H = sizePx * 0.8660254;
  vec3 k = vec3(cp.y, dot(cp, vec2(0.8660254, 0.5)), dot(cp, vec2(-0.8660254, 0.5))) / H;
  vec3 ki = floor(k);
  cell = vec2(2.0 * ki.y + (ki.x - ki.y - ki.z), ki.z);
  cc.y = H * (ki.x + 0.5);
  cc.x = 0.5 * ((H * (ki.y + 0.5) - 0.5 * cc.y) + (0.5 * cc.y - H * (ki.z + 0.5))) / 0.8660254;
  vec3 kd = abs(fract(k) - 0.5);
  grid = 1.0 - smoothstep(0.0, 1.1, (0.5 - max(kd.x, max(kd.y, kd.z))) * H * pxRatio);
  kf = k - ki;
  kc = vec3(cc.y, dot(cc, vec2(0.8660254, 0.5)), dot(cc, vec2(-0.8660254, 0.5))) / H - ki;
}

float triShrunk(vec3 kf, vec3 kc, float sizePx, float s, float pxRatio) {
  float H = sizePx * 0.8660254;
  vec3 f = kc + (kf - kc) / max(s, 0.001);
  if (any(lessThan(f, vec3(0.0))) || any(greaterThan(f, vec3(1.0)))) return -1.0;
  vec3 e = min(f, 1.0 - f);
  return 1.0 - smoothstep(0.0, 1.1, min(e.x, min(e.y, e.z)) * H * s * pxRatio);
}
`;

export const BACKGROUND_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const BACKGROUND_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_time;
uniform float u_reveal;
uniform float u_portal;
uniform float u_whiteBg;
uniform float u_bleed;
uniform float u_tunnel;
uniform float u_audioLevel;
uniform float u_audioPunch;
uniform float u_pxRatio;
uniform float u_pointerSpot;
uniform vec3 u_wave;

${TRIANGLE_COMMON_GLSL}

float heightAt(vec2 p) {
  float drift = u_time * 0.065;
  p += 0.13 * vec2(sin(p.y * 2.1 + drift), cos(p.x * 1.5 - drift));
  vec2 hand = (u_pointer - 0.5) * vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0) * 2.0;
  float influence = exp(-dot(p - hand, p - hand) * 1.6);
  float fold = p.x * 0.83 + p.y * 0.56 + 0.32 * sin(p.y * 1.7 - p.x * 0.45 + drift);
  return (sin(fold * 4.5 + drift) * 0.22 * (1.0 + u_audioLevel * 0.5)
        + sin(fold * 8.7 - drift * 0.6) * 0.045
        + influence * 0.18) * smoothstep(0.0, 1.0, u_reveal);
}

void main() {
  vec2 uv = vUv;
  float aspect = u_resolution.x / max(1.0, u_resolution.y);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 2.0;

  float h = heightAt(p);
  float e = 0.006;
  vec3 n = normalize(vec3(
    (h - heightAt(p + vec2(e, 0.0))) / e,
    (h - heightAt(p + vec2(0.0, e))) / e,
    1.0
  ));

  vec3 light = normalize(vec3((u_pointer.x - 0.5) * 1.4 - 0.5, (u_pointer.y - 0.5) * 0.6 + 0.8, 1.0));
  vec3 reflected = reflect(vec3(0.0, 0.0, -1.0), n);

  float broad = pow(max(dot(reflected, light), 0.0), 6.0);
  float edge = pow(max(dot(reflected, normalize(vec3(-0.8, 0.3, 0.7))), 0.0), 42.0);
  float sheen = smoothstep(0.45, 0.92, reflected.y) * 0.24;

  // Sculpted Warm Creamish Silk Texture (#DDD4BC deep fold -> #F3EFE2 Warm Cream -> #FAF8F0 highlight crest)
  float foldAmt = clamp(broad * 0.72 + sheen * 1.15 + edge * 0.45, 0.0, 1.0);
  float vignetteCream = 1.0 - smoothstep(0.2, 1.45, length((uv - 0.5) * vec2(1.0, 0.85)));

  vec2 cp = gl_FragCoord.xy / max(1.0, u_pxRatio);
  vec2 view = u_resolution / max(1.0, u_pxRatio);
  vec2 hCell, hCc;
  float hGrid;
  vec3 hKf, hKc;
  triGrid(cp, 32.0, u_pxRatio, hCell, hCc, hGrid, hKf, hKc);

  vec2 ptrPx = u_pointer * view;
  float ptrDistPx = length(hCc - ptrPx);
  float hoverZone = (1.0 - smoothstep(18.0, 175.0, ptrDistPx)) * u_pointerSpot;
  vec2 ptrDiff = p - (u_pointer - 0.5) * vec2(aspect, 1.0) * 2.0;
  float ptrGlow = exp(-dot(ptrDiff, ptrDiff) * 2.2) * 0.42 * u_pointerSpot;

  vec3 cShadowFold = vec3(0.845, 0.808, 0.718); // #D7CEB7 Warm Sand-Taupe
  vec3 cCreamMid = vec3(0.956, 0.941, 0.898);   // #F4F0E5 Warm Creamish Base
  vec3 cSilkCrest = vec3(0.992, 0.984, 0.957);  // #FDFBF4 Silk Ivory
  vec3 cRoseSheen = vec3(0.985, 0.855, 0.882);  // Soft Rose Blush tint
  vec3 cCrimson = vec3(0.8824, 0.1137, 0.2824); // #E11D48

  vec3 lightStage = mix(cShadowFold, cCreamMid, clamp(foldAmt * 0.88 + 0.18 * vignetteCream, 0.0, 1.0));
  lightStage = mix(lightStage, cSilkCrest, smoothstep(0.45, 0.92, foldAmt) * 0.85);
  lightStage = mix(lightStage, cRoseSheen, ptrGlow * 0.45 + edge * 0.25);

  // Subtle architectural cream grid lines + unmistakable interactive triangle mesh reveal on cursor hover
  vec2 gCell = abs(fract(cp / 52.0 - 0.5) - 0.5) / fwidth(cp / 52.0);
  float gridLine = clamp(1.0 - min(gCell.x, gCell.y), 0.0, 1.0) * 0.35;
  lightStage = mix(lightStage, vec3(0.776, 0.753, 0.647), gridLine * (1.0 - u_whiteBg));
  float triVis = hoverZone * hGrid * (0.55 + hash21(hCell) * 0.45);
  lightStage = mix(lightStage, cCrimson, triVis * 0.38);

  // Deep Garnet Tunnel & Footer Horizon (#19040A -> #4C0519 -> #E11D48 highlight waves)
  float vignette = 1.0 - smoothstep(0.15, 1.55, length((uv - 0.5) * vec2(1.0, 0.8)));
  vec3 cDeep = vec3(0.085, 0.014, 0.032);
  vec3 cTone10 = vec3(0.298, 0.0196, 0.098); // #4C0519
  vec3 darkStage = mix(cDeep, cTone10, clamp(foldAmt * 1.35 * vignette + 0.15, 0.0, 1.0));
  darkStage += cCrimson * pow(foldAmt, 1.8) * 0.28 * (1.0 + u_audioPunch * 0.35) * vignette;
  darkStage += cTone10 * u_bleed * smoothstep(1.0, 0.0, uv.y) * 0.65;
  darkStage += mix(vec3(1.0), vec3(0.992, 0.643, 0.686), 0.5) * hoverZone * hGrid * 0.18;

  float darkMix = clamp(max(u_tunnel, u_bleed * 1.35), 0.0, 1.0);
  vec3 color = mix(lightStage, darkStage, darkMix);

  // Triangle click shockwave (Vibrant Crimson on Creamish canvas, Coral Blush on Garnet)
  if (u_wave.z >= 0.0 && u_portal < 0.5) {
    float lag = u_wave.z * 900.0 - length(hCc - u_wave.xy) + (hash21(hCell) - 0.5) * 44.0;
    if (lag > 0.0 && lag < 220.0) {
      float ring = (1.0 - smoothstep(0.0, 220.0, lag)) * smoothstep(0.0, 24.0, lag);
      vec3 waveCol = mix(cCrimson, vec3(1.0, 0.72, 0.78), darkMix);
      color = mix(color, waveCol, clamp((hGrid * 0.55 + 0.12) * ring, 0.0, 0.75));
    }
  }

  // Smooth radial Warm Cream silk reveal during portal + About
  vec3 creamPortalSilk = mix(cShadowFold, cCreamMid, 0.55 + foldAmt * 0.35);
  float circleR = length((uv - 0.5) * vec2(aspect, 1.0));
  float portalRadius = u_portal * 1.15;
  float innerWhite = u_portal > 0.005 ? (1.0 - smoothstep(portalRadius - 0.08, portalRadius + 0.02, circleR)) : 0.0;
  float whiteMix = clamp(max(u_whiteBg, innerWhite), 0.0, 1.0);
  if (whiteMix > 0.001) {
    color = mix(color, creamPortalSilk, whiteMix);
  }

  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  color += (grain - 0.5) / 255.0;
  gl_FragColor = vec4(color, 1.0);
}
`;

export const PORTAL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform vec2 u_resolution;
uniform float u_pxRatio;
uniform float u_portal;
uniform float u_time;

${TRIANGLE_COMMON_GLSL}

void main() {
  if (u_portal <= 0.001 || u_portal >= 0.999) discard;

  vec2 cp = gl_FragCoord.xy / max(1.0, u_pxRatio);
  vec2 view = u_resolution / max(1.0, u_pxRatio);
  vec2 cell, cc;
  float grid;
  vec3 kf, kc;
  triGrid(cp, 32.0, u_pxRatio, cell, cc, grid, kf, kc);

  float edgeDist = length((cc - view * 0.5) / (max(view.x, view.y) * 0.5));
  float thresh = edgeDist * 0.78 + hash21(cell) * 0.22;

  float a = u_portal * 1.48;
  float q = clamp((1.0 - (a - thresh) / 0.36), 0.0, 1.0);
  if (q <= 0.015) discard;

  float shrunk = triShrunk(kf, kc, 32.0, q, u_pxRatio);
  if (shrunk < 0.0) discard;

  float rim = clamp(1.0 - abs(q - 0.45) * 2.2, 0.0, 1.0);
  vec3 garnet = vec3(0.298, 0.0196, 0.098); // #4C0519
  vec3 crimson = vec3(0.8824, 0.1137, 0.2824); // #E11D48
  vec3 col = mix(garnet, crimson, rim * 0.85);
  gl_FragColor = vec4(col, (1.0 - smoothstep(0.85, 1.0, u_portal)) * 0.95);
}
`;

export const ORB_VERT = /* glsl */ `
uniform float u_time;
uniform float u_soundIntensity;
uniform float u_beat;
uniform float u_smoothSphere;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;

float simplex3d(vec3 p) {
  return sin(p.x * 2.1 + u_time * 0.7) * cos(p.y * 2.3 - u_time * 0.6) * sin(p.z * 2.2 + u_time * 0.5);
}

void main() {
  vUv = uv;
  vec3 dir = normalize(position);
  float morph = 1.0 - u_smoothSphere;
  float disp = simplex3d(dir * 1.7) * (0.08 + u_soundIntensity * 0.16 + u_beat * 0.08) * morph;
  vec3 displaced = position + dir * disp;

  vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(mat3(modelMatrix) * normalize(normal + dir * disp * 0.35));
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const ORB_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D u_envMap;
uniform float u_time;
uniform float u_alpha;
uniform float u_wireMix;
uniform float u_break;
uniform float u_tunnel;
uniform float u_pxRatio;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_pointerSpot;
uniform float u_isWirePass;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;

${TRIANGLE_COMMON_GLSL}

void main() {
  if (u_alpha <= 0.005) discard;

  vec2 cp = gl_FragCoord.xy / max(1.0, u_pxRatio);
  vec2 view = u_resolution / max(1.0, u_pxRatio);
  vec2 cell, cc;
  float grid;
  vec3 kf, kc;
  triGrid(cp, 26.0, u_pxRatio, cell, cc, grid, kf, kc);

  vec2 pointerPx = u_pointer * view;
  float ptrDist = length(cc - pointerPx);
  float ptrReveal = (1.0 - smoothstep(20.0, 125.0, ptrDist)) * u_pointerSpot;
  float inSpot = step(ptrDist, 108.0) * u_pointerSpot;

  if (u_break > 0.001) {
    float n = length((cc - view * 0.5) / (max(view.x, view.y) * 0.5)) * 0.82 + hash21(cell) * 0.18;
    float a = u_break * 1.45;
    float q = clamp((1.0 - (a - n) / 0.42), 0.0, 1.0);
    if (q <= 0.02) discard;
    float shrunk = triShrunk(kf, kc, 26.0, q, u_pxRatio);
    if (shrunk < 0.0) discard;
  }

  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 reflected = reflect(-viewDir, normal);

  vec2 envUv = vec2(
    atan(reflected.z, reflected.x) / 6.2831853 + 0.5,
    acos(clamp(reflected.y, -1.0, 1.0)) / 3.14159265
  );
  vec3 envCol = texture2D(u_envMap, envUv).rgb;
  vec3 chromeEnv = envCol / (envCol + vec3(0.45)) * 1.38;
  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.5);
  float specHot = pow(max(dot(reflected, normalize(vec3(0.45, 0.65, 0.6))), 0.0), 18.0);
  float specHot2 = pow(max(dot(reflected, normalize(vec3(-0.6, -0.25, 0.7))), 0.0), 14.0);
  float highlight = clamp(specHot * 1.15 + specHot2 * 0.65 + fresnel * 0.5, 0.0, 1.0);

  vec3 crimson = vec3(0.8824, 0.1137, 0.2824); // #E11D48
  vec3 deepRose = vec3(0.7451, 0.0706, 0.2353); // #BE123C
  vec3 blush = vec3(0.992, 0.643, 0.686); // #FDA4AF

  if (u_isWirePass > 0.5) {
    float restWire = highlight * 0.45 + inSpot * 0.78;
    float domeWire = 0.03 + highlight * 0.16 + ptrReveal * 0.28 + fresnel * 0.05;
    float wireAlpha = mix(restWire, domeWire, u_wireMix);
    vec3 lightWireCol = mix(crimson, vec3(1.0, 0.85, 0.88), inSpot * 0.75 + highlight * 0.25);
    vec3 darkWireCol = mix(vec3(0.36, 0.07, 0.14), blush, highlight);
    vec3 wireCol = mix(lightWireCol, darkWireCol, u_tunnel);
    gl_FragColor = vec4(wireCol, wireAlpha * u_alpha);
    return;
  }

  float solidVis = (1.0 - u_wireMix * 0.88) * (1.0 - inSpot * 0.28);
  if (solidVis <= 0.02) discard;

  // Sculpted Obsidian-Garnet Mirror Chrome on Creamish Hero (rich glossy contrast!) with triangle hover spotlight
  vec3 heroShell = mix(vec3(0.11, 0.028, 0.052), crimson * 0.45 + chromeEnv * 0.72, 0.28 + highlight * 0.72);
  heroShell += vec3(0.98) * specHot * 0.55;
  vec3 spotGlass = vec3(0.05, 0.015, 0.028) + vec3(grid * 0.25);
  heroShell = mix(heroShell, spotGlass, inSpot * 0.9);

  vec3 garnetDome = mix(vec3(0.08, 0.016, 0.034), crimson * 0.5 + chromeEnv * 0.32, 0.2 + highlight * 0.55);
  gl_FragColor = vec4(mix(heroShell, garnetDome, u_tunnel), solidVis * u_alpha);
}
`;

export const EMBLEM_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const EMBLEM_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D u_envMap;
uniform float u_alpha;
uniform float u_hoverSpot;
uniform float u_pxRatio;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_pointerSpot;
uniform float u_isWirePass;

varying vec3 vNormal;
varying vec3 vWorldPos;

${TRIANGLE_COMMON_GLSL}

void main() {
  if (u_alpha <= 0.005) discard;

  vec2 cp = gl_FragCoord.xy / max(1.0, u_pxRatio);
  vec2 view = u_resolution / max(1.0, u_pxRatio);
  vec2 cell, cc;
  float grid;
  vec3 kf, kc;
  triGrid(cp, 28.0, u_pxRatio, cell, cc, grid, kf, kc);

  vec2 pointerPx = u_pointer * view;
  float cellDist = length(cc - pointerPx);
  float spotRadius = 112.0 * u_hoverSpot;
  float inSpot = step(cellDist, spotRadius) * step(0.02, u_hoverSpot);

  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 reflected = reflect(-viewDir, normal);

  vec2 envUv = vec2(
    atan(reflected.z, reflected.x) / 6.2831853 + 0.5,
    acos(clamp(reflected.y, -1.0, 1.0)) / 3.14159265
  );
  vec3 envCol = texture2D(u_envMap, envUv).rgb;
  vec3 chromeEnv = envCol / (envCol + vec3(0.45)) * 1.48;
  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.5);
  float keySpec = pow(max(dot(reflected, normalize(vec3(0.45, 0.72, 0.55))), 0.0), 26.0);
  float fillSpec = pow(max(dot(reflected, normalize(vec3(-0.65, -0.15, 0.72))), 0.0), 14.0);
  vec3 roseTint = vec3(1.0, 0.92, 0.94);
  vec3 liquidChrome = chromeEnv * roseTint * (0.85 + fresnel * 0.45) + vec3(1.0) * (keySpec * 0.85 + fillSpec * 0.35);

  if (u_isWirePass > 0.5) {
    if (inSpot < 0.5) discard;
    float rimFade = 1.0 - smoothstep(spotRadius * 0.65, spotRadius, cellDist);
    gl_FragColor = vec4(vec3(0.98, 0.75, 0.80), (0.38 + fresnel * 0.45) * rimFade * u_alpha);
    return;
  }

  vec3 darkGlass = vec3(0.11, 0.025, 0.048) + liquidChrome * 0.14 + vec3(grid * 0.28);
  vec3 finalCol = mix(liquidChrome, darkGlass, inSpot);
  float finalAlpha = mix(1.0, 0.78 + grid * 0.18, inSpot) * u_alpha;
  gl_FragColor = vec4(finalCol, finalAlpha);
}
`;

export const DUST_VERT = /* glsl */ `
uniform float u_time;
uniform float u_appear;
uniform float u_pxRatio;
attribute float aScale;
attribute float aPhase;
varying float vAlpha;

void main() {
  vec3 pos = position;
  pos.y += sin(u_time * 0.4 + aPhase) * 0.22;
  pos.x += cos(u_time * 0.3 + aPhase * 1.3) * 0.18;
  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPos;
  gl_PointSize = clamp(aScale * u_pxRatio * (18.0 / max(1.0, -mvPos.z)), 1.0, 5.5);
  vAlpha = (0.2 + 0.42 * sin(u_time * 0.9 + aPhase)) * u_appear;
}
`;

export const DUST_FRAG = /* glsl */ `
precision highp float;
uniform vec3 u_color;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(u_color, smoothstep(0.5, 0.08, d) * max(0.0, vAlpha));
}
`;
