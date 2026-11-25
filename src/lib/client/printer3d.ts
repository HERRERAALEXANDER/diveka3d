/**
 * Impresora 3D de la portada: escena WebGL2 pequeña y propia (sin three.js, que pesa unas 40 veces más).
 * El florero es una sola malla; las capas, el avance y el "fantasma" por imprimir se calculan en el sombreador.
 */
export const CAPAS = 72;
const ALTO = 2.5;
const H = ALTO / CAPAS;
const INICIO = 24;
const CAPAS_POR_SEGUNDO = 1.6;
const ESTRIAS = 16;

type Mat = Float32Array;
export interface Printer {
  seek(layer: number): void;
  toggle(): void;
  restart(): void;
  turn(rad: number): void;
  destroy(): void;
}
interface Options {
  reduced: boolean;
  onLayer(n: number): void;
  onPlaying(v: boolean): void;
  onYaw(deg: number): void;
  onFail(): void;
}

// ---------- Forma del florero ----------
const PERFIL: [number, number][] = [[0, 0.5], [0.14, 0.64], [0.36, 0.82], [0.6, 0.64], [0.82, 0.42], [1, 0.58]];
export function perfil(t: number) {
  let i = 0;
  while (i < PERFIL.length - 2 && t > PERFIL[i + 1][0]) i++;
  const [p0, p1, p2, p3] = [PERFIL[Math.max(0, i - 1)], PERFIL[i], PERFIL[i + 1], PERFIL[Math.min(PERFIL.length - 1, i + 2)]];
  const u = Math.min(1, Math.max(0, (t - p1[0]) / (p2[0] - p1[0])));
  const [a, b, c, d] = [p0[1], p1[1], p2[1], p3[1]];
  return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
}
const radio = (t: number, a: number) => perfil(t) * (1 - 0.085 * Math.sin((ESTRIAS / 2) * (a + 0.85 * t)) ** 2);

// ---------- Matrices (columnas, como las pide WebGL) ----------
function mul(a: Mat, b: Mat): Mat {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
const trs = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): Mat => new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]);
const rotY = (a: number): Mat => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
const rotX = (a: number): Mat => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
const ROT_Z: Mat = new Float32Array([0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function persp(fov: number, asp: number, n: number, f: number): Mat {
  const k = 1 / Math.tan(fov / 2);
  return new Float32Array([k / asp, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
}

// ---------- Mallas ----------
function florero() {
  const R = 110;
  const S = 224;
  const v: number[] = [];
  const idx: number[] = [];
  const at = (t: number, a: number) => [radio(t, a) * Math.cos(a), t * ALTO, radio(t, a) * Math.sin(a)];
  for (let i = 0; i <= R; i++) {
    const t = i / R;
    for (let j = 0; j <= S; j++) {
      const a = (j / S) * Math.PI * 2;
      const e = 0.006;
      const p = at(t, a);
      const [t0, t1] = [Math.max(0, t - e), Math.min(1, t + e)];
      const [A, B, C, D] = [at(t0, a), at(t1, a), at(t, a - e), at(t, a + e)];
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const w = [D[0] - C[0], D[1] - C[1], D[2] - C[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l);
      if (i < R && j < S) {
        const k = i * (S + 1) + j;
        idx.push(k, k + S + 1, k + 1, k + 1, k + S + 1, k + S + 2);
      }
    }
  }
  return { v, idx };
}
function cubo() {
  const v: number[] = [];
  const idx: number[] = [];
  for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const b = v.length / 6;
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const pos = [0, 0, 0];
      const nor = [0, 0, 0];
      pos[ax] = s * 0.5;
      pos[(ax + 1) % 3] = p * 0.5;
      pos[(ax + 2) % 3] = q * 0.5;
      nor[ax] = s;
      v.push(...pos, ...nor);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return { v, idx };
}
/** Cilindro unitario vertical, para guías y husillos. */
function cilindro() {
  const v: number[] = [];
  const idx: number[] = [];
  const S = 20;
  for (let j = 0; j <= S; j++) {
    const a = (j / S) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    v.push(c * 0.5, -0.5, s * 0.5, c, 0, s, c * 0.5, 0.5, s * 0.5, c, 0, s);
    if (j < S) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 2, j * 2 + 1, j * 2 + 3);
  }
  return { v, idx };
}
function cono() {
  const v: number[] = [];
  const idx: number[] = [];
  const S = 28;
  for (let j = 0; j <= S; j++) {
    const a = (j / S) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    v.push(c * 0.025, 0, s * 0.025, c * 0.9, -0.4, s * 0.9, c * 0.11, 0.16, s * 0.11, c * 0.9, -0.4, s * 0.9);
    if (j < S) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 2, j * 2 + 1, j * 2 + 3);
  }
  return { v, idx };
}

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
uniform mat4 uVP, uG, uM; uniform float uSprite; uniform vec2 uAsp;
out vec3 vW, vN, vL, vO;
void main(){
  vL = p;
  vO = n;
  mat4 m = uG * uM;
  vec4 w = m * vec4(p, 1.);
  vW = w.xyz;
  vN = mat3(m) * n;
  gl_Position = uVP * w;
  if (uSprite > 0.) { gl_Position = uVP * (m * vec4(0.,0.,0.,1.)); gl_Position.xy += p.xy * 2. * uSprite * uAsp * gl_Position.w; }
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vW, vN, vL, vO;
uniform mat4 uG;
uniform vec3 uEye, uCol, uTip, uEsc; uniform int uMat; uniform float uCapa, uAng, uMirror, uHot;
out vec4 o;
const float H = ${H.toFixed(6)};
const float TAU = 6.2831853;
float hash(float x){ return fract(sin(x * 91.7) * 4375.5); }
// Estudio fotográfico: dos cajas de luz, un contraluz fino y luz cenital.
vec3 env(vec3 r){
  float a = atan(r.x, r.z), s = 0.;
  s += 2.3 * smoothstep(.72, .06, abs(a - .9)) * smoothstep(-.85, .3, r.y);
  s += 1.15 * smoothstep(.42, .0, abs(a + 1.1)) * smoothstep(-.85, .25, r.y);
  s += .9 * smoothstep(.26, .0, abs(abs(a) - 2.3));
  s += 1.1 * smoothstep(.45, .95, r.y);
  vec3 base = mix(vec3(.05,.038,.026), vec3(.16,.14,.115), smoothstep(-1., 1., r.y));
  // El oro de la cama rebota desde abajo.
  base += vec3(.1,.062,.018) * smoothstep(.1, -.9, r.y);
  return base + s * vec3(1., .95, .86);
}
vec3 tono(vec3 c){ c = c * (2.51*c + .03) / (c * (2.43*c + .59) + .14); return pow(clamp(c,0.,1.), vec3(1./2.2)); }
void main(){
  vec3 V = normalize(uEye - vW);
  vec3 N = normalize(vN);
  if (uMat == 0 || uMat == 3) {
    float y = vL.y / H;
    float capa = floor(y);
    float ang = mod(atan(vL.z, vL.x) + TAU, TAU);
    bool hecha = capa < uCapa || (capa == uCapa && ang < uAng);
    if (uMat == 3) {
      if (hecha) discard;
      float aro = smoothstep(.16, .0, abs(fract(y / 4.) - .5));
      float borde = pow(1. - abs(dot(N, V)), 2.2);
      o = vec4(vec3(.83,.69,.3) * (aro * .10 + borde * .16), 0.);
      return;
    }
    if (!hecha) discard;
    bool dentro = gl_FrontFacing == (uMirror > .5);
    if (dentro) N = -N;
    float f = fract(y);
    float nitidez = 1. - smoothstep(.16, .5, fwidth(y));
    N.y += (f - .5) * .5 * nitidez;
    N.xz += (hash(capa) - .5) * .015 * nitidez;
    N = normalize(N);
    float surco = mix(.94, .66 + .34 * smoothstep(0., .25, f) * smoothstep(1., .75, f), nitidez);
    vec3 R = reflect(-V, N);
    vec3 F0 = vec3(.95, .66, .21);
    float fr = pow(1. - max(dot(N, V), 0.), 5.);
    vec3 c = mix(F0, vec3(1., .93, .74), fr) * env(R) * surco;
    c += F0 * .05 * (.5 + .5 * N.y);
    if (dentro) c *= .28;
    float atras = uCapa + 1. - y;
    c += vec3(1., .42, .08) * exp(-max(atras, 0.) * .75) * .55 * uHot;
    if (uMirror > .5) { float d = exp(-vL.y * 1.5); o = vec4(tono(c) * .42 * d, .42 * d); return; }
    o = vec4(tono(c), 1.);
    return;
  }
  if (uMat == 1) {
    float oro = step(.3, uCol.r);
    float tela = 0.;
    if (uEsc.x > 0.) {
      // Canto biselado: recoge una línea de luz en cada arista.
      vec3 borde = (.5 - abs(vL)) * uEsc + abs(vO) * 9.;
      // Nunca más fino que un píxel y medio, para que la arista no parpadee.
      vec3 ancho = max(vec3(.024), fwidth(vL * uEsc) * 1.6);
      vec3 b = smoothstep(ancho, vec3(0.), borde) * sign(vL) * .55;
      vec3 q = vL * uEsc;
      vec3 pl = abs(vO);
      vec2 u = pl.x > .5 ? q.zy : pl.y > .5 ? q.xz : q.xy;
      if (oro > .5) {
        // Cepillado: rayas finas a lo largo de la pieza.
        float largo = uEsc.x > max(uEsc.y, uEsc.z) ? u.y : u.x;
        vec3 j = vec3(hash(floor(largo * 420.)) - .5) * .12 * (1. - smoothstep(.2, 1., fwidth(largo * 420.)));
        b += j * (1. - pl);
      } else {
        // Sarga de fibra de carbono.
        vec2 t = u / .03;
        float n = 1. - smoothstep(.25, .9, max(fwidth(t.x), fwidth(t.y)));
        float s = step(2., mod(floor(t.x) + floor(t.y), 4.));
        tela = mix(.5, s, n);
        float canto = max(max(abs(b.x), abs(b.y)), abs(b.z));
        b += (1. - pl) * (s - .5) * .16 * n * (1. - smoothstep(0., .2, canto));
      }
      N = normalize(mat3(uG) * normalize(vO + b));
    }
    vec3 R = reflect(-V, N);
    float fr = .05 + .5 * pow(1. - max(dot(N, V), 0.), 4.);
    vec3 spec = mix(vec3(fr) * mix(.75, 1.15, tela), mix(vec3(.95,.68,.26), vec3(1.,.93,.74), fr), oro);
    vec3 c = uCol * mix(.5, .12, oro) * (.35 + .65 * max(dot(N, normalize(vec3(.5,.8,.6))), 0.)) + spec * env(R) * mix(.9, .62, oro);
    float d = length(vW - uTip);
    c += uCol * vec3(1.,.55,.2) * exp(-d * 2.4) * 1.4 * uHot;
    o = vec4(tono(c), 1.);
    return;
  }
  if (uMat == 2) {
    vec2 q = vL.xz * 2.3;
    vec2 g = abs(fract(q / .2 - .5) - .5) / fwidth(q / .2);
    float linea = 1. - min(min(g.x, g.y), 1.);
    float r = length(q);
    float calor = exp(-r * r * .9);
    float lado = step(.488, max(abs(vL.x), abs(vL.z)));
    vec3 c = vec3(.028,.03,.036) + vec3(.83,.62,.2) * (linea * (.16 + .5 * calor) + lado * .9);
    c += vec3(.6,.33,.07) * calor * .4;
    c *= mix(.35, 1., smoothstep(.35, .75, r));
    if (N.y < .5) { o = vec4(.05,.045,.03,1.); return; }
    o = vec4(pow(c, vec3(.8)), .86);
    return;
  }
  if (uMat == 4) {
    float m = max(abs(vL.x), abs(vL.z)) * 2.;
    float b = smoothstep(.985, 1., m);
    float s = smoothstep(.5, 1., m);
    o = vec4(vec3(.95,.78,.36) * (b * .55 + s * .05 + .015), 0.);
    return;
  }
  if (uMat == 6) { o = vec4(uCol, 1.); return; }
  float d = length(vL.xy) * 2.;
  float k = pow(max(1. - d, 0.), 2.6);
  o = vec4(vec3(1.,.62,.2) * k * uHot, 0.);
}`;

export function createPrinter(canvas: HTMLCanvasElement, opt: Options): Printer | null {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("[portada 3D]", gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);
  const names = ["uVP", "uG", "uM", "uEye", "uCol", "uTip", "uMat", "uCapa", "uAng", "uMirror", "uHot", "uSprite", "uAsp", "uEsc"] as const;
  const U = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])) as Record<(typeof names)[number], WebGLUniformLocation | null>;

  const mesh = ({ v, idx }: { v: number[]; idx: number[] }) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vao, n: idx.length };
  };
  const vase = mesh(florero());
  const box = mesh(cubo());
  const cone = mesh(cono());
  const cyl = mesh(cilindro());
  const draw = (m: { vao: WebGLVertexArrayObject | null; n: number }, mat: number, M: Mat) => {
    gl.uniform1i(U.uMat, mat);
    gl.uniformMatrix4fv(U.uM, false, M);
    gl.bindVertexArray(m.vao);
    gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  };
  const CARBON = [0.03, 0.032, 0.038];
  const ACERO = [0.2, 0.2, 0.21];
  const LUZ = [1, 0.9, 0.62];
  const ORO = [0.62, 0.43, 0.13];
  const bar = (col: number[], x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    gl.uniform3fv(U.uCol, col);
    gl.uniform3f(U.uEsc, sx, sy, sz);
    draw(box, 1, trs(x, y, z, sx, sy, sz));
    gl.uniform3f(U.uEsc, 0, 0, 0);
  };
  const tubo = (col: number[], M: Mat) => {
    gl.uniform3fv(U.uCol, col);
    draw(cyl, 1, M);
  };

  let p = opt.reduced ? CAPAS : INICIO;
  let playing = !opt.reduced;
  let yaw = 0.5;
  let pitch = 0.3;
  // La cámara y el cabezal persiguen su destino: nada salta de golpe.
  let yawT = yaw;
  let pitchT = pitch;
  let lift = playing ? 0 : 0.3;
  let rebobina = false;
  let vel = 0;
  let touched = opt.reduced; // al girarla con la mano deja de moverse sola
  let drag: { x: number; y: number } | null = null;
  let visible = true;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let shown = -1;
  let hot = playing ? 1 : 0;
  let probe = 0;
  let slow = 0;

  function frame(now: number) {
    raf = 0;
    // Equipo sin aceleración gráfica: si los primeros cuadros tardan demasiado, se muestra la ilustración fija.
    if (last && probe < 8) {
      slow += now - last;
      if (++probe === 8 && slow / 8 > 180) return opt.onFail();
    }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    clock += dt;
    if (rebobina) {
      p = Math.max(1, p - dt * 95);
      if (p <= 1) {
        rebobina = false;
        setPlaying(true);
      }
    } else if (playing) {
      p = Math.min(CAPAS, p + dt * CAPAS_POR_SEGUNDO);
      if (p >= CAPAS) setPlaying(false);
    }
    hot += ((playing ? 1 : 0) - hot) * Math.min(1, dt * 3);
    if (!drag) {
      yawT += vel * dt;
      vel *= Math.exp(-dt * 2.5);
      if (!touched) yawT = 0.5 + Math.sin(clock * 0.35) * 0.26;
    }
    const sigue = 1 - Math.exp(-dt * 12);
    yaw += (yawT - yaw) * sigue;
    pitch += (pitchT - pitch) * sigue;
    lift += ((p >= CAPAS ? 0.3 : 0) - lift) * (1 - Math.exp(-dt * 4));
    render();
    const n = Math.max(1, Math.min(CAPAS, Math.ceil(p)));
    if (n !== shown) opt.onLayer((shown = n));
    opt.onYaw(Math.round((((yaw * 180) / Math.PI) % 360 + 360) % 360));
    const moving = playing || drag || !touched || Math.abs(vel) > 0.01 || hot > 0.01 || rebobina || Math.abs(yawT - yaw) + Math.abs(pitchT - pitch) > 0.001 || Math.abs((p >= CAPAS ? 0.3 : 0) - lift) > 0.002;
    if (moving) kick();
    else last = 0;
  }
  function kick() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function setPlaying(v: boolean) {
    playing = v;
    opt.onPlaying(v);
    kick();
  }

  function render() {
    if (!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const asp = w / h;
    const dist = 10.2 * Math.max(1, 0.94 / asp);
    const cy = 1.36;
    const view = mul(trs(0, 0, -dist), mul(rotX(pitch), trs(0, -cy, 0)));
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(U.uVP, false, mul(persp(0.47, asp, 0.5, 40), view));
    const G = rotY(yaw);
    gl.uniformMatrix4fv(U.uG, false, G);
    gl.uniform3f(U.uEye, 0, cy + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    gl.uniform2f(U.uAsp, 1 / asp, 1);
    gl.uniform1f(U.uSprite, 0);
    gl.uniform1f(U.uMirror, 0);
    gl.uniform1f(U.uHot, hot);

    const full = p >= CAPAS;
    const capa = Math.floor(Math.min(p, CAPAS - 1e-4));
    const ang = full || rebobina ? 0 : (p - capa) * Math.PI * 2;
    gl.uniform1f(U.uCapa, capa);
    gl.uniform1f(U.uAng, full || rebobina ? 7 : ang);
    const t = (capa + 1) / CAPAS;
    const ty = (capa + 1) * H;
    // Al terminar, el cabezal descansa sobre el borde de la pieza.
    const r = radio(t, ang);
    const [nx, nz] = [r * Math.cos(ang), r * Math.sin(ang)];
    const tip = [Math.cos(yaw) * nx + Math.sin(yaw) * nz, ty + lift, -Math.sin(yaw) * nx + Math.cos(yaw) * nz];
    gl.uniform3f(U.uTip, tip[0], tip[1], tip[2]);

    // Reflejo en la cama: solo dentro de su superficie (plantilla).
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.ALWAYS, 1, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw(box, 2, trs(0, -0.04, 0, 2.3, 0.08, 2.3));
    gl.stencilFunc(gl.EQUAL, 1, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform1f(U.uMirror, 1);
    draw(vase, 0, trs(0, 0, 0, 1, -1, 1));
    gl.uniform1f(U.uMirror, 0);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    // La cama vuelve a escribir profundidad sin pintar.
    gl.colorMask(false, false, false, false);
    draw(box, 2, trs(0, -0.04, 0, 2.3, 0.08, 2.3));
    gl.colorMask(true, true, true, true);

    // Estructura
    const F = 1.22;
    const Z = -F - 0.06;
    // Solo columnas traseras, para que nada tape la pieza.
    for (const x of [-F, F]) {
      bar(CARBON, x, 1.63, Z, 0.17, 3.58, 0.17);
      bar(ORO, x, 1.63, Z + 0.088, 0.022, 3.3, 0.012);
      // Husillo y guía de acero por columna.
      const d = x < 0 ? 0.17 : -0.17;
      tubo(ACERO, trs(x + d, 1.6, Z, 0.05, 3.3, 0.05));
      tubo(ORO, trs(x + d * 1.5, 1.6, Z, 0.03, 3.3, 0.03));
      // Base con patas.
      bar(CARBON, x, -0.17, 0, 0.16, 0.16, 2.62);
      bar(ORO, x, -0.085, 0, 0.02, 0.012, 2.4);
      for (const z of [-1.1, 1.1]) tubo(CARBON, trs(x, -0.29, z, 0.16, 0.09, 0.16));
    }
    for (const z of [-F, F]) bar(CARBON, 0, -0.18, z, 2.28, 0.13, 0.13);
    bar(CARBON, 0, 3.4, Z, 2.62, 0.17, 0.2);
    bar(ORO, 0, 3.4, Z + 0.104, 2.3, 0.022, 0.012);
    // Regleta de luz bajo el travesaño.
    gl.uniform3fv(U.uCol, LUZ);
    draw(box, 6, trs(0, 3.305, Z + 0.06, 1.9, 0.016, 0.03));
    // Carro: sube con la capa, la viga corre en profundidad y el cabezal a lo ancho.
    const by = ty + lift + 0.46;
    for (const s of [-F, F]) {
      bar(CARBON, s, by, Z + 0.02, 0.26, 0.24, 0.26);
      bar(ORO, s, by, Z + 0.155, 0.16, 0.03, 0.012);
      bar(CARBON, s, by, 0.02, 0.085, 0.1, 2.46);
      tubo(ACERO, mul(trs(s, by + 0.075, 0.02), mul(rotX(Math.PI / 2), trs(0, 0, 0, 0.04, 2.4, 0.04))));
      bar(ORO, s, by, 1.255, 0.1, 0.115, 0.02);
      bar(CARBON, s, by + 0.06, nz, 0.17, 0.13, 0.26);
    }
    bar(CARBON, 0, by, nz, 2.36, 0.075, 0.075);
    for (const z of [-0.075, 0.075]) tubo(ACERO, mul(trs(0, by + 0.05, nz + z), mul(ROT_Z, trs(0, 0, 0, 0.035, 2.36, 0.035))));
    // Cabezal: cuerpo, ventilador, disipador y boquilla.
    bar(CARBON, nx, by + 0.01, nz, 0.36, 0.36, 0.34);
    bar(ORO, nx, by + 0.2, nz, 0.3, 0.02, 0.28);
    const V = mul(trs(nx, by + 0.03, nz + 0.176), mul(rotX(Math.PI / 2), trs(0, 0, 0, 0.25, 0.03, 0.25)));
    tubo(ORO, V);
    gl.uniform3fv(U.uCol, [0.012, 0.012, 0.014]);
    draw(box, 6, trs(nx, by + 0.03, nz + 0.18, 0.13, 0.13, 0.016));
    for (let k = 0; k < 3; k++) bar(ACERO, nx, by - 0.2 - k * 0.035, nz, 0.17, 0.016, 0.17);
    bar(ORO, nx, by - 0.302, nz, 0.15, 0.03, 0.15);
    gl.uniform3fv(U.uCol, ORO);
    draw(cone, 1, trs(nx, ty + lift, nz));

    draw(vase, 0, trs(0, 0, 0));

    // Luz: lo que falta por imprimir, plano de corte y punta caliente.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    if (!full) {
      draw(vase, 3, trs(0, 0, 0));
      draw(box, 4, trs(0, ty, 0, 2.3, 0.001, 2.3));
      gl.uniform1f(U.uSprite, 0.13);
      gl.disable(gl.DEPTH_TEST);
      draw(box, 5, trs(nx, ty + 0.01, nz));
      gl.enable(gl.DEPTH_TEST);
    }
    gl.depthMask(true);
  }

  // ---------- Interacción ----------
  const down = (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY };
    touched = true;
    vel = 0;
    canvas.setPointerCapture(e.pointerId);
    kick();
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    yawT += dx * 0.009;
    vel = dx * 0.25;
    if (e.pointerType === "mouse") pitchT = Math.min(0.75, Math.max(0.06, pitchT + (e.clientY - drag.y) * 0.004));
    drag = { x: e.clientX, y: e.clientY };
  };
  const up = () => {
    drag = null;
    if (opt.reduced) vel = 0;
  };
  const lost = (e: Event) => {
    e.preventDefault();
    opt.onFail();
  };
  const wake = () => {
    last = 0;
    kick();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", wake);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(wake);
  ro.observe(canvas);
  opt.onPlaying(playing);
  kick();

  return {
    seek(n) {
      p = Math.min(CAPAS, Math.max(1, n));
      rebobina = false;
      setPlaying(false);
    },
    toggle: () => setPlaying(!playing),
    restart() {
      if (opt.reduced) {
        p = 1;
        return setPlaying(true);
      }
      // La pieza se retira capa por capa y vuelve a empezar.
      rebobina = true;
      kick();
    },
    turn(rad) {
      touched = true;
      yawT += rad;
      kick();
    },
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", wake);
      gl.deleteProgram(prog);
    },
  };
}
