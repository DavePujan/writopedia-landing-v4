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

  // Sculpted Warm Creamish Silk Texture (#D9CFBA deep fold -> #F3EFE2 Warm Cream -> #FFFDF7 silk crest)
  float silkLuma = clamp(broad * 0.78 + sheen * 1.25 + edge * 0.55, 0.0, 1.0);
  float foldAmt = clamp(silkLuma * (1.0 + u_audioPunch * 0.35), 0.0, 1.0);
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

  vec3 cShadowFold = vec3(0.828, 0.786, 0.692); // Warm Sand-Taupe Silk Fold
  vec3 cCreamMid = vec3(0.956, 0.941, 0.898);   // #F4F0E5 Warm Creamish Base
  vec3 cSilkCrest = vec3(1.0, 0.992, 0.968);    // Luminous Silk Ivory Crest
  vec3 cRoseSheen = vec3(0.985, 0.855, 0.882);  // Soft Rose Blush tint
  vec3 cCrimson = vec3(0.8824, 0.1137, 0.2824); // #E11D48

  vec3 lightStage = mix(cShadowFold, cCreamMid, clamp(foldAmt * 0.92 + 0.16 * vignetteCream, 0.0, 1.0));
  lightStage = mix(lightStage, cSilkCrest, smoothstep(0.36, 0.88, foldAmt) * 0.92);
  lightStage = mix(lightStage, cRoseSheen, ptrGlow * 0.45 + edge * 0.28 + u_audioPunch * foldAmt * 0.12);

  // Subtle architectural cream grid lines (very low opacity) + cursor hover triangle mesh
  vec2 gCell = abs(fract(cp / 52.0 - 0.5) - 0.5) / fwidth(cp / 52.0);
  float gridLine = clamp(1.0 - min(gCell.x, gCell.y), 0.0, 1.0) * 0.065;
  lightStage = mix(lightStage, vec3(0.84, 0.81, 0.74), gridLine * (1.0 - u_whiteBg));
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

  // Smooth radial Warm Cream silk reveal during portal + About (preserve grid & cursor hover triangle mesh)
  vec3 creamPortalSilk = mix(cShadowFold, cCreamMid, 0.55 + foldAmt * 0.35);
  creamPortalSilk = mix(creamPortalSilk, cRoseSheen, ptrGlow * 0.35);
  creamPortalSilk = mix(creamPortalSilk, vec3(0.84, 0.81, 0.74), gridLine * 0.85);
  creamPortalSilk = mix(creamPortalSilk, cCrimson, triVis * 0.36);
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

vec3 orbDisplacedPos(vec3 dir, vec3 origPos, float morph) {
  // Subtle wider-than-tall (~7.5% vertical compression) organic sphere with mild continuous asymmetry
  vec3 shaped = dir;
  shaped.x *= mix(1.0, 1.075, morph);
  shaped.y *= mix(1.0, 0.925, morph);
  shaped.z *= mix(1.0, 1.01, morph);

  float asym = 0.036 * dir.x * dir.y + 0.028 * (dir.x * 0.75 - dir.y * 0.65);
  float softWave = sin(dir.x * 1.6 + dir.y * 1.2 + u_time * 0.52) * 0.018
                 + cos(dir.y * 1.8 - dir.z * 1.5 - u_time * 0.42) * 0.015;

  // apekon.com center-smooth contour energy + live song beat ripple
  float contourMask = smoothstep(0.0, 1.0, length(origPos.xy));
  float contourWave = sin(origPos.x * 3.1 + u_time * 1.4) * cos(origPos.y * 2.9 - u_time * 1.1);
  float energy = (max(0.0, u_soundIntensity - 0.45) + u_beat * 1.55) * (1.0 - u_smoothSphere * 0.88);
  float beatRipple = sin(dir.y * 4.4 - u_time * 5.2 + dir.x * 2.4) * (max(0.0, u_soundIntensity - 0.45) * 0.055 + u_beat * 0.062);
  float beatSwell = u_beat * 0.075 + max(0.0, u_soundIntensity - 0.45) * 0.032;

  float radialScale = 1.0 + (asym + softWave) * morph + contourMask * energy * contourWave * 0.068 + beatRipple + beatSwell;
  return shaped * radialScale;
}

void main() {
  vUv = uv;
  vec3 dir = normalize(position);
  float morph = 1.0 - u_smoothSphere;

  vec3 p0 = orbDisplacedPos(dir, position, morph);

  // Finite-difference normal on displaced sphere so glossy reflections follow the sculpted shape
  vec3 up = abs(dir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t1 = normalize(cross(up, dir));
  vec3 t2 = normalize(cross(dir, t1));
  float eps = 0.045;
  vec3 p1 = orbDisplacedPos(normalize(dir + t1 * eps), normalize(dir + t1 * eps), morph);
  vec3 p2 = orbDisplacedPos(normalize(dir + t2 * eps), normalize(dir + t2 * eps), morph);
  vec3 displacedNormal = normalize(cross(p1 - p0, p2 - p0));
  if (dot(displacedNormal, dir) < 0.0) displacedNormal = -displacedNormal;

  vec4 worldPos = modelMatrix * vec4(p0, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(mat3(modelMatrix) * normalize(mix(normal, displacedNormal, 0.85)));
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
uniform float u_beat;
uniform float u_soundIntensity;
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
  float audioEnergy = clamp(u_beat + max(0.0, u_soundIntensity - 0.45) * 0.48, 0.0, 1.35);

  if (u_isWirePass > 0.5) {
    float restWire = highlight * 0.45 + inSpot * 0.78 + audioEnergy * 0.34;
    float domeWire = 0.03 + highlight * 0.16 + ptrReveal * 0.28 + fresnel * 0.05 + audioEnergy * 0.12;
    float wireAlpha = mix(restWire, domeWire, u_wireMix);
    vec3 lightWireCol = mix(crimson, vec3(1.0, 0.85, 0.88), clamp(inSpot * 0.75 + highlight * 0.25 + audioEnergy * 0.36, 0.0, 1.0));
    vec3 darkWireCol = mix(vec3(0.36, 0.07, 0.14), blush, clamp(highlight + audioEnergy * 0.35, 0.0, 1.0));
    vec3 wireCol = mix(lightWireCol, darkWireCol, u_tunnel);
    gl_FragColor = vec4(wireCol, wireAlpha * u_alpha);
    return;
  }

  float solidVis = (1.0 - u_wireMix * 0.88) * (1.0 - inSpot * 0.28);
  if (solidVis <= 0.02) discard;

  // Sculpted Liquid-Crimson Chrome Shell with sharp glossy edge highlights + beat energy
  float beatBoost = 1.0 + audioEnergy * 0.48;
  float rimLight = pow(fresnel, 1.35);
  vec3 heroShell = mix(vec3(0.11, 0.018, 0.044), deepRose * 0.72 + chromeEnv * 0.78, clamp(0.24 + highlight * 0.76 + audioEnergy * 0.20, 0.0, 1.0));
  heroShell += crimson * rimLight * 0.52 * beatBoost;
  heroShell += vec3(1.0, 0.92, 0.94) * pow(specHot, 1.2) * 0.68 * beatBoost;
  heroShell += vec3(0.98, 0.62, 0.72) * specHot2 * 0.34 * beatBoost;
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
uniform float u_audioLevel;
uniform float u_beat;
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
  float audioGlow = 1.0 + u_beat * 0.38 + u_audioLevel * 0.32;
  vec3 liquidChrome = (chromeEnv * roseTint * (0.85 + fresnel * 0.45) + vec3(1.0) * (keySpec * 0.85 + fillSpec * 0.35)) * audioGlow;

  if (u_isWirePass > 0.5) {
    if (inSpot < 0.5) discard;
    float rimFade = 1.0 - smoothstep(spotRadius * 0.65, spotRadius, cellDist);
    gl_FragColor = vec4(vec3(0.98, 0.75, 0.80), (0.38 + fresnel * 0.45 + u_beat * 0.2) * rimFade * u_alpha);
    return;
  }

  vec3 darkGlass = vec3(0.11, 0.025, 0.048) + liquidChrome * 0.14 + vec3(grid * 0.28);
  vec3 finalCol = mix(liquidChrome, darkGlass, inSpot);
  float finalAlpha = mix(1.0, 0.78 + grid * 0.18, inSpot) * u_alpha;
  gl_FragColor = vec4(finalCol, finalAlpha);
}
`;

export const ORB_W_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const ORB_W_FRAG = /* glsl */ `
precision highp float;

uniform float u_time;
uniform float u_alpha;
uniform float u_beat;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;

float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdW(vec2 p) {
  float d1 = sdSeg(p, vec2(-0.46,  0.22), vec2(-0.22, -0.21));
  float d2 = sdSeg(p, vec2(-0.22, -0.21), vec2( 0.00,  0.14));
  float d3 = sdSeg(p, vec2( 0.00,  0.14), vec2( 0.22, -0.21));
  float d4 = sdSeg(p, vec2( 0.22, -0.21), vec2( 0.46,  0.22));
  return min(min(d1, d2), min(d3, d4)) - 0.088;
}

void main() {
  if (u_alpha <= 0.01) discard;

  vec2 p = (vUv - 0.5) * vec2(1.36, 0.90);

  // Hexagonal dot lattice evaluated at each cell center so dots never clip at edges
  float gridScale = 22.0;
  vec2 gp = p * gridScale;
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(gp, r) - h;
  vec2 b = mod(gp - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 cellCenter = (gp - gv) / gridScale;

  float dCell = sdW(cellCenter);
  float inside = 1.0 - smoothstep(-0.014, 0.014, dCell);
  float dotMask = smoothstep(0.37, 0.23, length(gv)) * inside;

  float dRaw = sdW(p);
  float halo = exp(-max(0.0, dRaw) * 8.5) * 0.42;

  // Fade softly near patch borders and back-facing angles
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float facing = smoothstep(0.05, 0.45, dot(normalize(vNormal), viewDir));
  float edgeFade = 1.0 - smoothstep(0.32, 0.5, length(vUv - 0.5));

  float shimmer = (0.86 + 0.14 * sin(u_time * 2.4 - cellCenter.x * 4.5 + cellCenter.y * 2.2)) * (1.0 + u_beat * 0.42);
  vec3 cCore = vec3(1.0, 0.88, 0.92);
  vec3 cGlow = vec3(0.95, 0.20, 0.44);
  vec3 col = mix(cGlow, cCore, clamp(dotMask * 1.15, 0.0, 1.0)) * shimmer;

  float alpha = clamp(dotMask * 0.95 + halo * 0.72, 0.0, 1.0) * facing * edgeFade * u_alpha;
  if (alpha <= 0.005) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

export const ORBIT_RING_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const ORBIT_RING_FRAG = /* glsl */ `
precision highp float;

uniform float u_time;
uniform float u_alpha;
uniform float u_speed;
uniform float u_phase;
uniform float u_beat;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
  if (u_alpha <= 0.01) discard;

  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 reflected = reflect(-viewDir, normal);

  float fresnel = pow(1.0 - abs(dot(viewDir, normal)), 1.75);
  float spec = pow(max(dot(reflected, normalize(vec3(0.45, 0.72, 0.6))), 0.0), 20.0);

  // Traveling specular comet pulse along the ring circumference
  float arc1 = fract(vUv.x - u_time * u_speed + u_phase);
  float comet1 = exp(-pow(min(arc1, 1.0 - arc1) * 10.5, 2.0));
  float arc2 = fract(vUv.x - u_time * u_speed + u_phase + 0.5);
  float comet2 = exp(-pow(min(arc2, 1.0 - arc2) * 14.0, 2.0)) * 0.55;
  float flare = clamp(comet1 + comet2, 0.0, 1.0);

  vec3 cGlass = vec3(0.99, 0.95, 0.96);
  vec3 cRoseTint = vec3(0.92, 0.42, 0.56);
  vec3 col = mix(cRoseTint, cGlass, 0.55 + fresnel * 0.35 + spec * 0.25);
  col += vec3(1.0, 0.94, 0.96) * flare * (0.85 + u_beat * 0.45);

  float alpha = clamp(0.16 + fresnel * 0.46 + spec * 0.36 + flare * 0.68 + u_beat * 0.08, 0.0, 0.95) * u_alpha;
  gl_FragColor = vec4(col, alpha);
}
`;
