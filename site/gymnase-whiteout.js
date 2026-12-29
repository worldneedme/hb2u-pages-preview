/*! Whiteout / I have a bad feeling about this — Gymnase, CodePen public Pen (MIT).
 * Source: https://codepen.io/editor/gymnase/pen/01a260ec-a545-743e-b9da-8aeb0bd6fd7a
 * Copyright (c) Gymnase. License: see the attribution on the preview page.
 * Moon image: NASA/JPL-Caltech/Space Science Institute, PIA12570 (public domain).
 */
export function createWhiteout(canvas,{seamlessMoon=false}={}) {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  });
  if (!gl) return null;

  const floatOk = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const small = Math.min(screen.width, screen.height) < 700;
  const COUNT = small ? 100000 : 260000;
  // Fix the touch-tablet pixel tier while the renderer is still hidden.
  // Rotation may resize its surfaces, but timings, flake density and tier do not change.
  const tabletBudget = !small && (window.devicePixelRatio || 1) >= 1.5 &&
    matchMedia('(pointer:coarse)').matches;
  const EXPOSURE_TIME = 1 / 35;
  const CHARGE = 0.9;
  const BOX_X = 18;
  const MOON_SRC = 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Mimas_Cassini.jpg/960px-Mimas_Cassini.jpg';
  const MOON_UV = [0.4979, 0.4979, 0.441, 0.4307];

  const COMMON = `
const vec3 LAMP_L = vec3(-0.72, 0.66, 2.05);
const vec3 LAMP_R = vec3(0.72, 0.66, 2.05);
const vec3 LAMP_M = vec3(0.0, 0.66, 2.05);

float beam(vec3 p, vec3 lamp, float high) {
  vec3 L = p - lamp;
  float d2 = max(dot(L, L), 0.6);
  float z = max(L.z, 0.02);
  float tx = L.x / z;
  float ty = L.y / z;
  float fwd = smoothstep(0.0, 0.5, L.z);
  float c = ty + 0.016 - 0.035 * smoothstep(0.0, 0.2, tx);
  float v = c < 0.0 ? exp(c / 0.075) : exp(-c * c / 0.0005);
  float h = 0.5 * exp(-tx * tx / 0.2) + 0.9 * exp(-tx * tx / 0.02);
  float stray = 0.04 * exp(-ty * ty / 0.16) * exp(-tx * tx / 0.5);
  float hi = 3.0 * exp(-tx * tx / 0.05) * exp(-ty * ty / 0.014) + 0.5 * exp(-tx * tx / 0.35) * exp(-ty * ty / 0.1);
  return fwd * (h * v + stray + high * hi) / d2;
}

float beams(vec3 p, float high) {
  return beam(p, LAMP_L, high) + beam(p, LAMP_R, high);
}

float hashf(ivec3 p) {
  uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u);
  uint n = (q.x ^ q.y ^ q.z) * 1597334673u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return float(n) * (1.0 / 4294967296.0);
}
`;

  const VS_FULL = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const FS_BACK = `#version 300 es
precision highp float;
uniform vec3 uCam;
uniform mat3 uRotT;
uniform vec2 uRes;
uniform float uFocal;
uniform float uRoadDist;
uniform float uDrift;
uniform float uHigh;
uniform float uSigma;
uniform float uSnow;
uniform float uFrame;
uniform float uBlur;
uniform float uGain;
uniform float uVol;
uniform float uWarp;
uniform vec2 uFoe;
uniform vec3 uLampCol;
uniform float uGround;
uniform float uSpace;
uniform vec3 uMoon;
uniform vec4 uMoonUv;
uniform float uMoonGain;
uniform sampler2D uMoonTex;
out vec4 o;
${COMMON}
float h2(ivec2 p) {
  return hashf(ivec3(p, 0));
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  ivec2 ip = ivec2(i);
  return mix(
    mix(h2(ip), h2(ip + ivec2(1, 0)), f.x),
    mix(h2(ip + ivec2(0, 1)), h2(ip + ivec2(1, 1)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}

float albedo(float x, float zz) {
  float wa = (vnoise(vec2(zz * 0.035, 3.0)) - 0.5) * 0.5;
  float wb = (vnoise(vec2(zz * 0.03, 11.0)) - 0.5) * 0.6;
  float tr = exp(-pow((abs(x - wa) - 0.82) / 0.27, 2.0)) + 0.85 * exp(-pow((abs(x + 3.7 - wb) - 0.82) / 0.3, 2.0));
  float n1 = fbm(vec2(x * 1.6, zz * 0.1));
  float n2 = vnoise(vec2(x * 7.0 + 31.0, zz * 0.3));
  float n3 = vnoise(vec2(x * 26.0, zz * 0.9));
  float ridge = 0.22 * exp(-pow((x - wa) / 0.3, 2.0));
  float cover = -0.7 + 1.79 * pow(uSnow, 0.6) - 0.6 * tr * (1.0 - 0.6 * smoothstep(0.7, 1.0, uSnow)) + ridge + (n1 - 0.5) * 1.1 + (n2 - 0.5) * 0.35 + (n3 - 0.5) * 0.25;
  cover = smoothstep(0.25, 0.75, cover);
  cover = max(cover, max(smoothstep(2.4, 3.4, x), smoothstep(-6.0, -7.0, x)));
  float line = step(fract(zz / 9.0), 0.34) * smoothstep(0.1, 0.05, abs(x + 1.85)) + smoothstep(0.1, 0.05, abs(x - 1.95));
  float alb = mix(0.03 + 0.03 * n3 + 0.28 * line, 0.5 + 0.2 * n2, cover);
  float a = x - uDrift;
  float s = a * 0.9 + zz * 0.44;
  float c = -a * 0.44 + zz * 0.9;
  float r = 1.0 - abs(2.0 * fbm(vec2(s * 0.15, c * 0.55) + 2.5 * vnoise(vec2(s * 0.05, c * 0.16))) - 1.0);
  float snake = pow(r, 4.0) * (0.2 + 0.8 * vnoise(vec2(s * 0.06 + 9.0, c * 0.12)));
  return alb + 0.8 * snake * (0.4 + 0.6 * uSnow) * smoothstep(0.0, 0.5, uSnow);
}

float trees(vec3 ro, vec3 rd, float px) {
  float t = (px - ro.x) / rd.x;
  if (t <= 0.0) return 0.0;
  vec3 h = ro + rd * t;
  float zz = h.z + uRoadDist;
  float spike = abs(fract(zz * 0.21 + 1.7 * vnoise(vec2(zz * 0.35, px))) - 0.5) * 2.0;
  float top = 4.0 + 5.0 * vnoise(vec2(zz * 0.05, px)) + 2.4 * spike * vnoise(vec2(zz * 0.9, px + 5.0));
  return smoothstep(top + 0.6, top - 0.6, h.y) * exp(-t * (0.004 + 0.45 * uSigma));
}

float density(vec3 p) {
  return 0.55 + 0.9 * vnoise(vec2(p.x * 0.22 - uDrift * 0.22, (p.z + uRoadDist) * 0.09 + p.y * 0.15));
}

vec3 stars(vec2 q) {
  float band = exp(-pow((q.y - 0.3 - 0.4 * q.x) / 0.2, 2.0));
  vec3 c = vec3(0.011, 0.012, 0.017) * band * (0.3 + fbm(q * 5.0 + 3.0));
  float cell = 0.02;
  for (int l = 0; l < 3; l++) {
    ivec2 id = ivec2(floor(q / cell));
    float a = hashf(ivec3(id, 11 + l));
    float b = hashf(ivec3(id, 23 + l));
    float e = hashf(ivec3(id, 37 + l));
    float f = hashf(ivec3(id, 53 + l));
    vec2 sp = (vec2(id) + 0.2 + 0.6 * vec2(a, b)) * cell;
    float d = length(q - sp) * uFocal;
    float sig = 0.7 + 0.3 * float(l);
    float amp = step(0.5 - 0.3 * band, e) * (0.03 + f * f * f) * (0.35 + 1.3 * float(l * l));
    c += mix(vec3(1.0, 0.8, 0.62), vec3(0.72, 0.84, 1.0), b) * amp * exp(-d * d / (2.0 * sig * sig));
    cell *= 2.3;
  }
  return c;
}

void main() {
  vec2 s = gl_FragCoord.xy - uRes * 0.5;
  vec3 rd = normalize(uRotT * vec3(s / uFocal, 1.0));
  vec3 road = vec3(0.0);
  if (uGround > 0.001) {
    float jit = hashf(ivec3(gl_FragCoord.xy, int(uFrame)));
    float tmax = 110.0;
    float col = 0.0;
    vec3 sky = vec3(0.0075, 0.0078, 0.0098) * (0.5 + 0.3 * uSnow + 1.8 * pow(uSnow, 5.0));
    vec3 base = sky;
    bool ground = false;
    if (rd.y < -0.002) {
      float t = uCam.y / -rd.y;
      if (t < tmax) {
        ground = true;
        vec3 pg = uCam + rd * t;
        float alb = 0.0;
        for (int i = 0; i < 3; i++) {
          alb += albedo(pg.x, pg.z + uRoadDist + uBlur * (float(i) + jit) / 3.0);
        }
        alb /= 3.0;
        float e = beam(pg, LAMP_L, uHigh) * LAMP_L.y / length(pg - LAMP_L)
                + beam(pg, LAMP_R, uHigh) * LAMP_R.y / length(pg - LAMP_R);
        col += alb * e * exp(-uSigma * (t + length(pg - LAMP_M))) * 1.27 * uGain;
        base = mix(sky * alb * 1.3, sky, 1.0 - exp(-t * (0.003 + 0.4 * uSigma)));
        tmax = t;
      }
    }
    if (!ground) {
      float tr = max(trees(uCam, rd, 21.0), trees(uCam, rd, -44.0));
      base = sky * (1.0 - 0.65 * tr);
    }
    float t0 = 1.4;
    float ratio = pow(tmax / t0, 1.0 / 14.0);
    float acc = 0.0;
    for (int i = 0; i < 14; i++) {
      float tk = t0 * pow(ratio, float(i) + jit);
      float dt = tk * (ratio - 1.0);
      vec3 p = uCam + rd * tk;
      acc += beams(p, uHigh) * density(p) * exp(-uSigma * (tk + length(p - LAMP_M))) * dt;
    }
    col += uVol * acc;
    road = (uLampCol * col * (1.0 - 0.6 * uWarp) + base) * uGround;
  }
  vec3 sp = vec3(0.0);
  if (uSpace > 0.001) {
    vec2 q = rd.xy / max(rd.z, 0.05);
    vec2 m = (q - uMoon.xy) / uMoon.z;
    vec3 t = pow(texture(uMoonTex, uMoonUv.xy + vec2(m.x, -m.y) * uMoonUv.zw).rgb, vec3(2.2));
    float disc = 1.0 - smoothstep(1.0 - 1.5 / (uMoon.z * uFocal), 1.0, length(m));
    sp = stars(q) * uSpace;
  }
  vec2 fo = (s - uFoe) / uRes.y;
  float rr = dot(fo, fo);
  vec3 glow = uWarp * vec3(0.3, 0.55, 1.0) * (0.9 / (1.0 + 70.0 * rr) + 0.03 / (1.0 + 4.0 * rr));
  o = vec4(road + sp + glow, 1.0);
}`;

  const VS_FLAKE = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aA;
layout(location = 1) in vec4 aB;
uniform vec3 uCam;
uniform mat3 uRot;
uniform vec2 uRes;
uniform float uFocal;
uniform float uTime;
uniform float uDist;
uniform float uWindAcc;
uniform float uExp;
uniform float uSpeed;
uniform float uWind;
uniform float uHigh;
uniform float uDensity;
uniform float uSigma;
uniform float uGain;
uniform float uWarp;
uniform float uCalm;
uniform float uRays;
uniform float uGround;
uniform float uSize;
out vec2 vL;
out vec3 vP;
out vec2 vTum;
out float vTint;
const float BX = ${BOX_X.toFixed(1)};
const float BY = 6.0;
${COMMON}
vec3 sway(float ph, float time) {
  float a = sin(ph + time * 0.8 + aA.y * 2.0);
  float b = sin(ph * 2.0 - time * 1.3 + aA.x * 3.0);
  float c = sin(time * (1.5 + 2.0 * aB.y) + aB.z * 6.2831853);
  return vec3(0.9 * a + 0.35 * b + 0.12 * c, 0.3 * b + 0.1 * c, 0.15 * c);
}

vec3 deflect(vec3 p) {
  float s = smoothstep(3.8, 0.9, p.z);
  float inx = smoothstep(1.7, 0.7, abs(p.x));
  float low = smoothstep(2.8, 1.0, p.y);
  float k = s * s * inx;
  p.y += 0.45 * k * low * uCalm;
  p.x += 0.25 * k * uCalm * (p.x < 0.0 ? -1.0 : 1.0);
  return p;
}

void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vL = vec2(0.0);
  vP = vec3(0.0);
  vTum = vec2(0.0);
  vTint = 0.0;
  if (aB.z > uDensity) return;

  float LZ = aA.w < 0.5 ? 12.0 : (aA.w < 0.8 ? 24.0 : 48.0);
  float fall = mix(0.9, 2.1, aB.x);
  vec3 u = vec3(aA.x * BX + uWindAcc, aA.y * BY - fall * uTime, aA.z * LZ - uDist);
  float zc = mod(u.z, LZ);
  vec3 w1 = vec3(mod(u.x, BX) - BX * 0.5, mod(u.y, BY), zc + 0.5);
  vec3 w0 = w1 + vec3(-uWind, fall, uSpeed) * uExp;
  float ph = aA.z * LZ * 0.5235988;
  vec3 p1 = deflect(w1 + sway(ph, uTime) * uCalm);
  vec3 p0 = deflect(w0 + sway(ph, uTime - uExp) * uCalm);
  if (p1.y < 0.03) return;

  vec3 v0 = uRot * (p0 - uCam);
  vec3 v1 = uRot * (p1 - uCam);
  if (v0.z < 0.4) return;
  if (v1.z < 0.4) v1 = mix(v0, v1, (v0.z - 0.4) / (v0.z - v1.z));

  vec2 s0 = uFocal * v0.xy / v0.z;
  vec2 s1 = uFocal * v1.xy / v1.z;
  vec2 hr = uRes * 0.5;
  vec2 lo = min(s0, s1);
  vec2 hi = max(s0, s1);
  if (lo.x > hr.x + 60.0 || hi.x < -hr.x - 60.0 || lo.y > hr.y + 60.0 || hi.y < -hr.y - 60.0) return;

  vec3 pm = 0.5 * (p0 + p1);
  float zm = 0.5 * (v0.z + v1.z);
  float bounce = 0.02 * exp(-pm.y / 2.0) * smoothstep(2.5, 6.0, pm.z) * exp(-pm.z / 22.0) * exp(-pm.x * pm.x / 30.0) * (1.0 + 2.0 * uHigh);
  float E = beams(pm, uHigh) + bounce;
  float T = exp(-uSigma * (length(pm - LAMP_M) + length(pm - uCam)));
  float diam = (0.0015 + 0.008 * aB.w * aB.w * aB.w) * uSize;
  float glint = 0.35 + 1.3 * fract(aB.w * 37.0 + aA.w * 11.0);
  float dsz = diam + 0.0032;
  float cap = mix(4000.0, 6.0, uWarp);
  float wa = min(max(uFocal * dsz / v0.z, 1.3), cap);
  float wb = min(max(uFocal * dsz / v1.z, 1.3), cap);
  float w = 0.5 * (wa + wb);
  vec2 d = s1 - s0;
  float len = length(d);
  vec2 dir = len > 0.001 ? d / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  float area = w * len + 0.785 * w * w;
  float flux = uFocal * diam / zm;
  flux *= flux;
  float fade = smoothstep(0.4, 1.0, v1.z) * smoothstep(LZ, LZ * 0.82, zc);
  float I = uGain * E * T * flux / area * fade * glint * (1.0 + 3.0 * uWarp) * (1.0 - uWarp) * uGround;
  float tint = fract(aB.w * 53.0 + aA.x * 7.0);
  if (aB.z < uRays) I += uWarp * uWarp * (0.06 + 1.1 * tint * tint * tint * tint) * fade;
  if (I < 0.0015) return;

  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  float along = corner.x * 0.5 + 0.5;
  float wv = mix(wa, wb, along);
  float pad = wv + 1.0;
  vec2 pos = mix(s0, s1, along) + dir * corner.x * pad + nrm * corner.y * pad;
  vL = vec2(along * len + corner.x * pad, corner.y * pad);
  vP = vec3(len, wv * 0.5, I);
  vTint = tint;
  float hz = 6.0 + 30.0 * aB.y;
  vTum = vec2(hz * uExp * 6.2831853 / max(len, 1.0), hz * uTime * 6.2831853 + aB.x * 40.0);
  gl_Position = vec4(pos / hr, 0.0, 1.0);
}`;

  const FS_FLAKE = `#version 300 es
precision highp float;
in vec2 vL;
in vec3 vP;
in vec2 vTum;
in float vTint;
uniform vec3 uLampCol;
uniform float uWarp;
out vec4 o;
void main() {
  float ax = clamp(vL.x, 0.0, vP.x);
  float d = length(vec2(vL.x - ax, vL.y));
  float q = d / vP.y;
  float a = 1.6 * exp(-2.0 * q * q);
  float m = 1.0 + 0.4 * (1.0 - uWarp) * sin(vL.x * vTum.x + vTum.y);
  float tail = mix(1.0, smoothstep(0.0, 0.3, vL.x / max(vP.x, 1.0)), uWarp);
  vec3 ray = mix(vec3(0.2, 0.45, 1.0), vec3(0.8, 0.9, 1.0), vTint * vTint);
  vec3 col = mix(uLampCol, ray, uWarp);
  o = vec4(col * (vP.z * a * m * tail), 1.0);
}`;

  const FS_DASH = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec3 uBox;
uniform float uWarp;
uniform float uSpace;
uniform float uDim;
out vec4 o;
void main() {
  vec2 ip = vec2((gl_FragCoord.x - uBox.x) / uBox.z, 78.0 + (uBox.y - gl_FragCoord.y) / uBox.z);
  float fold = mod(ip.x - 350.0, 1348.0);
  float x = ip.x < 1024.0 ? ip.x : 350.0 + (fold < 674.0 ? fold : 1348.0 - fold);
  vec4 t = texture(uTex, vec2(x / 1024.0, clamp(ip.y / 331.0, 0.0, 0.998)));
  vec3 c = pow(t.rgb, vec3(2.2));
  float em = smoothstep(0.1, 0.3, t.r - t.b) * smoothstep(0.3, 0.6, t.r);
  float top = exp(-max(ip.y - 78.0, 0.0) / 90.0);
  vec3 light = vec3(uDim)
             + vec3(0.35, 0.6, 1.0) * (0.9 * uWarp * (0.25 + top))
             + vec3(0.8, 0.9, 1.0) * (0.1 * uSpace * (0.3 + top));
  o = vec4(c * mix(light, vec3(1.4), em), t.a * step(0.0, ip.y));
}`;

  const FS_DOWN = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uInv;
uniform vec2 uTexel;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uInv;
  vec3 c = texture(uTex, uv + uTexel * vec2(-1.0, -1.0)).rgb
         + texture(uTex, uv + uTexel * vec2(1.0, -1.0)).rgb
         + texture(uTex, uv + uTexel * vec2(-1.0, 1.0)).rgb
         + texture(uTex, uv + uTexel * vec2(1.0, 1.0)).rgb;
  o = vec4(min(c * 0.25, vec3(60.0)), 1.0);
}`;

  const FS_UP = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uInv;
uniform vec2 uTexel;
uniform float uWeight;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uInv;
  vec3 c = texture(uTex, uv).rgb * 4.0;
  c += texture(uTex, uv + uTexel * vec2(1.0, 0.0)).rgb * 2.0;
  c += texture(uTex, uv + uTexel * vec2(-1.0, 0.0)).rgb * 2.0;
  c += texture(uTex, uv + uTexel * vec2(0.0, 1.0)).rgb * 2.0;
  c += texture(uTex, uv + uTexel * vec2(0.0, -1.0)).rgb * 2.0;
  c += texture(uTex, uv + uTexel * vec2(1.0, 1.0)).rgb;
  c += texture(uTex, uv + uTexel * vec2(-1.0, 1.0)).rgb;
  c += texture(uTex, uv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture(uTex, uv + uTexel * vec2(-1.0, -1.0)).rgb;
  o = vec4(c * (uWeight / 16.0), 1.0);
}`;

  const FS_COMP = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uRes;
uniform float uExposure;
uniform float uBloomK;
uniform float uFrame;
uniform float uGrain;
uniform float uFlash;
out vec4 o;
float hashf(ivec3 p) {
  uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u);
  uint n = (q.x ^ q.y ^ q.z) * 1597334673u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return float(n) * (1.0 / 4294967296.0);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uScene, uv).rgb + texture(uBloom, uv).rgb * uBloomK;
  c *= uExposure * (1.0 + 5.0 * uFlash);
  c += uFlash * uFlash * vec3(0.75, 0.87, 1.0) * 1.3;
  ivec2 g = ivec2(gl_FragCoord.xy / uGrain);
  int f = int(uFrame);
  vec3 n = vec3(hashf(ivec3(g, f)), hashf(ivec3(g, f + 71)), hashf(ivec3(g, f + 139))) - 0.5;
  float nl = (n.r + n.g + n.b) / 3.0;
  float lum = max(dot(c, vec3(0.3, 0.6, 0.1)), 0.0);
  c += (vec3(nl) * 0.75 + n * 0.25) * (0.02 + 0.09 * sqrt(lum));
  c = max(c, 0.0);
  c = 1.0 - exp(-1.4 * c);
  c = pow(c, vec3(0.4545));
  vec2 d = uv - 0.5;
  c *= 1.0 - 0.7 * dot(d, d);
  c = c * 0.99 + vec3(0.006, 0.007, 0.010);
  o = vec4(c, 1.0);
}`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p));
    }
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  const back = program(VS_FULL, FS_BACK);
  const flake = program(VS_FLAKE, FS_FLAKE);
  const dash = program(VS_FULL, FS_DASH);
  const down = program(VS_FULL, FS_DOWN);
  const up = program(VS_FULL, FS_UP);
  const comp = program(VS_FULL, FS_COMP);

  const emptyVao = gl.createVertexArray();
  const flakeVao = gl.createVertexArray();
  gl.bindVertexArray(flakeVao);
  const seeds = new Float32Array(COUNT * 8);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
  gl.vertexAttribDivisor(1, 1);
  gl.bindVertexArray(null);

  function target(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (floatOk) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }

  function drop(t) {
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fbo);
  }

  function texture(src, mips) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (!src) return tex;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (mips) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
      if (reduce.matches && scene) render();
    };
    img.src = src;
    return tex;
  }

  const moonTex = texture(null, false); // The visible disc is physically shared with the medal.

  let scene = null;
  let levels = [];
  let focal = 1;
  let moonProgress = 0;

  function resize() {
    const nativeDpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayArea = Math.max(1, canvas.clientWidth * canvas.clientHeight);
    const dpr = tabletBudget ? Math.min(nativeDpr, Math.sqrt(1600000 / displayArea)) : nativeDpr;
    const cw = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const ch = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width === cw && canvas.height === ch && scene) return;
    canvas.width = cw;
    canvas.height = ch;
    const sceneAreaScale = tabletBudget ? Math.sqrt(1150000 / (cw * ch)) : 1;
    const k = Math.min(1, 1600 / Math.max(cw, ch), sceneAreaScale);
    const sw = Math.max(2, Math.round(cw * k));
    const sh = Math.max(2, Math.round(ch * k));
    if (scene) drop(scene);
    levels.forEach(drop);
    scene = target(sw, sh);
    levels = [];
    let w = sw;
    let h = sh;
    for (let i = 0; i < 6; i++) {
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
      levels.push(target(w, h));
    }
    focal = Math.max(1.0 * sh, 0.6 * sw);
  }

  const state = {
    t: 40,
    dist: 0,
    windAcc: 0,
    drift: 0,
    wind: 3,
    speed: 70 / 3.6,
    speedTarget: 70 / 3.6,
    high: 0,
    highTarget: 0,
    snow: 0.7,
    snowTarget: 0.7,
    exposure: 1,
    frame: 0,
    lever: 0,
    leverGoal: 0,
    jumped: false,
    inSpace: false,
    ground: 1,
    space: 0,
    near: 0,
    spaceT: 0,
    warp: 0,
    flash: 0,
    speedEff: 70 / 3.6,
    expEff: EXPOSURE_TIME,
    windEff: 3
  };

  const tune = {
    gain: 240,
    road: 0.8,
    flakes: 1,
    vol: 0.004,
    bloom: 0.11,
    flake: 1.5,
    rays: 0.004,
    lamp: [1.0, 0.89, 0.7],
    dim: 0.16,
    moon: 0.85,
    moonAt: [0, 0.15],
    moonSize: 0.18
  };

  function ease(from, to, dt, tau) {
    return from + (to - from) * (1 - Math.exp(-dt / tau));
  }

  function step(dt) {
    const s = state;
    s.t += dt;
    s.frame = (s.frame + 1) % 4096;
    s.speed = ease(s.speed, s.speedTarget, dt, 1.4);
    s.high = ease(s.high, s.highTarget, dt, 0.12);
    s.snow = ease(s.snow, s.snowTarget, dt, 0.8);
    s.wind = (1.6 + 2.6 * Math.sin(s.t * 0.23) + 1.4 * Math.sin(s.t * 0.61 + 1.3) + 0.8 * Math.sin(s.t * 1.7 + 0.4)) * (0.45 + 0.8 * s.snow);
    if (!drag) {
      const gap = s.leverGoal - s.lever;
      const rate = gap > 0 ? 1 / CHARGE : 4;
      s.lever += Math.sign(gap) * Math.min(Math.abs(gap), rate * dt);
    }
    latch(true);
    const charge = 0.32 * s.lever * s.lever;
    if (s.jumped) {
      s.warp = ease(s.warp, 1, dt, 0.12);
    } else {
      s.warp = ease(s.warp, charge, dt, s.warp > charge + 0.05 ? 0.25 : 0.06);
    }
    s.flash = ease(s.flash, 0, dt, 0.2);
    s.ground = ease(s.ground, s.jumped || s.inSpace ? 0 : 1, dt, s.jumped ? 0.45 : 0.18);
    s.space = ease(s.space, s.inSpace && !s.jumped ? 1 : 0, dt, s.jumped ? 0.15 : 0.3);
    if (s.inSpace && !s.jumped) {
      s.near = ease(s.near, 1, dt, 0.4);
      s.spaceT += dt;
    }
    derive();
    s.dist += s.speedEff * dt;
    s.windAcc += s.windEff * dt;
    s.drift += s.wind * 0.9 * dt;
    s.exposure = ease(s.exposure, 1 / (1 + 2.0 * s.high * s.ground), dt, 0.45);
  }

  function latch(flash) {
    const s = state;
    if (!s.jumped && s.lever >= 0.985) {
      s.jumped = true;
      s.leverGoal = 1;
      if (flash) s.flash = 1;
    } else if (s.jumped && s.lever < 0.5) {
      s.jumped = false;
      s.inSpace = !s.inSpace;
      if (s.inSpace) {
        s.near = 0;
        s.spaceT = 0;
      }
      if (!drag) s.leverGoal = 0;
      if (flash && !seamlessMoon) s.flash = 0.6;
    }
  }

  function derive() {
    const s = state;
    s.speedEff = s.speed * (1 + 4 * s.warp) + 60 * s.warp;
    const leverTrail = s.lever * s.lever * (3 - 2 * s.lever);
    const trail = reduce.matches ? 0 : Math.max(leverTrail, s.warp * .9);
    s.expEff = (0.0065 + (EXPOSURE_TIME - 0.0065) * trail) * (1 + 7 * s.warp * trail);
    s.windEff = s.wind * (1 - s.warp);
  }

  function settle() {
    state.speed = state.speedTarget;
    state.high = state.highTarget;
    state.snow = state.snowTarget;
    if (!drag) state.lever = state.leverGoal;
    latch(false);
    state.ground = state.jumped || state.inSpace ? 0 : 1;
    state.space = state.inSpace && !state.jumped ? 1 : 0;
    if (state.space) state.near = 1;
    state.exposure = 1 / (1 + 2.0 * state.high * state.ground);
    state.warp = state.jumped ? 1 : 0.32 * state.lever * state.lever;
    state.flash = 0;
    derive();
  }

  function camera() {
    const t = state.t;
    const rumble = state.jumped ? 1.6 * state.warp : 3 * state.lever;
    const k = Math.min(1, state.speedEff / 15) * (1 + rumble) * Math.max(state.ground, state.warp);
    const f = state.space;
    const rad = Math.PI / 180;
    const pitch = (2.2 + k * (0.1 * Math.sin(t * 9.1) + 0.06 * Math.sin(t * 13.7 + 1) + 0.18 * Math.sin(t * 1.7)) + rumble * 0.07 * Math.sin(t * 61) + f * 0.2 * Math.sin(t * 0.13)) * rad;
    const yaw = (k * (0.5 * Math.sin(t * 0.31) + 0.2 * Math.sin(t * 0.83 + 2)) + f * 0.3 * Math.sin(t * 0.09 + 1)) * rad;
    const roll = (k * (0.25 * Math.sin(t * 1.1 + 0.5) + 0.07 * Math.sin(t * 7.3)) + f * 0.5 * Math.sin(t * 0.07)) * rad;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const a = [
      [cy, 0, -sy],
      [sp * sy, cp, sp * cy],
      [cp * sy, -sp, cp * cy]
    ];
    const m = [
      [cr * a[0][0] + sr * a[1][0], cr * a[0][1] + sr * a[1][1], cr * a[0][2] + sr * a[1][2]],
      [-sr * a[0][0] + cr * a[1][0], -sr * a[0][1] + cr * a[1][1], -sr * a[0][2] + cr * a[1][2]],
      a[2]
    ];
    const pos = [
      -0.36 + k * 0.15 * Math.sin(t * 0.19),
      1.22 + k * 0.008 * Math.sin(t * 8.3),
      0
    ];
    const dir = [-state.windEff, 1.5, Math.max(state.speedEff, 0.01)];
    const vx = m[0][0] * dir[0] + m[0][1] * dir[1] + m[0][2] * dir[2];
    const vy = m[1][0] * dir[0] + m[1][1] * dir[1] + m[1][2] * dir[2];
    const vz = Math.max(m[2][0] * dir[0] + m[2][1] * dir[1] + m[2][2] * dir[2], 0.01);
    return {
      pos,
      foe: [vx / vz, vy / vz],
      rot: new Float32Array([m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]]),
      rotT: new Float32Array([m[0][0], m[0][1], m[0][2], m[1][0], m[1][1], m[1][2], m[2][0], m[2][1], m[2][2]])
    };
  }

  function quad() {
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function render() {
    resize();
    const s = state;
    const cam = camera();
    const sn = s.snow;
    const heavy = Math.pow(sn, 5);
    const sigma = 0.004 + 0.02 * sn + 0.05 * heavy;

    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo);
    gl.viewport(0, 0, scene.w, scene.h);
    gl.disable(gl.BLEND);

    gl.useProgram(back.p);
    gl.uniform3fv(back.u.uCam, cam.pos);
    gl.uniformMatrix3fv(back.u.uRotT, false, cam.rotT);
    gl.uniform2f(back.u.uRes, scene.w, scene.h);
    gl.uniform1f(back.u.uFocal, focal);
    gl.uniform1f(back.u.uRoadDist, s.dist % 6144);
    gl.uniform1f(back.u.uDrift, s.drift % 4096);
    gl.uniform1f(back.u.uHigh, s.high);
    gl.uniform1f(back.u.uSigma, sigma);
    gl.uniform1f(back.u.uSnow, s.snow);
    gl.uniform1f(back.u.uFrame, s.frame);
    gl.uniform1f(back.u.uBlur, Math.min(s.speedEff * s.expEff, 8));
    gl.uniform1f(back.u.uWarp, s.warp);
    gl.uniform2f(back.u.uFoe, cam.foe[0] * focal, cam.foe[1] * focal);
    gl.uniform1f(back.u.uGain, tune.gain * tune.road);
    gl.uniform1f(back.u.uVol, tune.vol * tune.gain * (0.1 + 0.9 * sn + 2.4 * heavy));
    gl.uniform3fv(back.u.uLampCol, tune.lamp);
    gl.uniform1f(back.u.uGround, s.ground);
    gl.uniform1f(back.u.uSpace, s.space);
    const grow = 2.65 - 1.52 * (moonProgress * moonProgress * (3 - 2 * moonProgress));
    const fit = Math.min(1, scene.w / focal / 0.84);
    const match = moonProgress * moonProgress * (3 - 2 * moonProgress);
    const sealRatio = canvas.clientWidth < 600 ? .087 : .076;
    const sealRadius = Math.min(scene.w,scene.h) * sealRatio / focal;
    const sealHeight = .04 * scene.h/focal;
    const imageRadius = tune.moonSize * fit * s.near * grow;
    gl.uniform3f(back.u.uMoon, 0, tune.moonAt[1]*(1-match)+sealHeight*match,
      Math.max(imageRadius*(1-match)+sealRadius*match, 1e-4));
    gl.uniform4fv(back.u.uMoonUv, MOON_UV);
    gl.uniform1f(back.u.uMoonGain, tune.moon);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, moonTex);
    gl.uniform1i(back.u.uMoonTex, 0);
    quad();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(flake.p);
    gl.uniform1f(flake.u.uGround, s.ground);
    gl.uniform3fv(flake.u.uCam, cam.pos);
    gl.uniformMatrix3fv(flake.u.uRot, false, cam.rot);
    gl.uniform2f(flake.u.uRes, scene.w, scene.h);
    gl.uniform1f(flake.u.uFocal, focal);
    gl.uniform1f(flake.u.uTime, s.t);
    gl.uniform1f(flake.u.uDist, s.dist % 48);
    gl.uniform1f(flake.u.uWindAcc, s.windAcc % BOX_X);
    gl.uniform1f(flake.u.uExp, s.expEff);
    gl.uniform1f(flake.u.uSpeed, s.speedEff);
    gl.uniform1f(flake.u.uWind, s.windEff);
    gl.uniform1f(flake.u.uWarp, s.warp);
    gl.uniform1f(flake.u.uCalm, 1 - 0.85 * s.warp);
    gl.uniform1f(flake.u.uHigh, s.high);
    const thin = s.warp * s.warp * (3 - 2 * s.warp);
    const dens = Math.pow(sn, 1.9) * tune.flakes;
    gl.uniform1f(flake.u.uDensity, dens + (tune.rays - dens) * thin);
    gl.uniform1f(flake.u.uRays, tune.rays);
    gl.uniform1f(flake.u.uSize, 0.8 + 0.3 * sn * sn + 0.35 * heavy);
    gl.uniform1f(flake.u.uSigma, sigma);
    gl.uniform1f(flake.u.uGain, tune.gain * tune.flake);
    gl.uniform3fv(flake.u.uLampCol, tune.lamp);
    if (s.ground > 0.001 || s.warp > 0.001) {
      gl.bindVertexArray(flakeVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, COUNT);
    }


    gl.disable(gl.BLEND);
    gl.useProgram(down.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(down.u.uTex, 0);
    let src = scene;
    for (const lv of levels) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, lv.fbo);
      gl.viewport(0, 0, lv.w, lv.h);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform2f(down.u.uInv, 1 / lv.w, 1 / lv.h);
      gl.uniform2f(down.u.uTexel, 1 / src.w, 1 / src.h);
      quad();
      src = lv;
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(up.p);
    gl.uniform1i(up.u.uTex, 0);
    gl.uniform1f(up.u.uWeight, 1);
    for (let i = levels.length - 2; i >= 0; i--) {
      const dst = levels[i];
      const from = levels[i + 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.bindTexture(gl.TEXTURE_2D, from.tex);
      gl.uniform2f(up.u.uInv, 1 / dst.w, 1 / dst.h);
      gl.uniform2f(up.u.uTexel, 1 / from.w, 1 / from.h);
      quad();
    }

    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(comp.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, scene.tex);
    gl.uniform1i(comp.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, levels[0].tex);
    gl.uniform1i(comp.u.uBloom, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(comp.u.uRes, canvas.width, canvas.height);
    gl.uniform1f(comp.u.uExposure, s.exposure);
    gl.uniform1f(comp.u.uFlash, s.flash);
    gl.uniform1f(comp.u.uBloomK, tune.bloom);
    gl.uniform1f(comp.u.uFrame, s.frame);
    gl.uniform1f(comp.u.uGrain, Math.max(1, canvas.width / scene.w));
    quad();
  }

  const drag = {}; // The held gesture supplies the exact lever travel.
  return {
    frame(dt, {leverPosition=0, enterMoon=false, pullback=0}={}) {
      moonProgress = Math.max(0,Math.min(1,pullback));
      if(enterMoon&&!state.jumped)state.inSpace=true;
      state.lever = reduce.matches ? 0 : Math.max(0,Math.min(1,leverPosition));
      state.speedTarget = (70 + 40 * state.lever) / 3.6;
      state.highTarget = enterMoon ? 0 : 0.45 * state.lever;
      if (reduce.matches) settle(); else step(Math.max(0,Math.min(0.05,dt)));
      render();
    },
    cancelLaunch() {state.jumped=false;state.flash=0;},
    reset() {
      Object.assign(state, {dist:0,windAcc:0,drift:0,spaceT:0,near:0,space:0,ground:1,
        lever:0,leverGoal:0,jumped:false,inSpace:false,warp:0,flash:0,high:0,highTarget:0});
    }
  };
}
