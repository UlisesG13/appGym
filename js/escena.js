// Motor 3D propio sobre WebGL: cuerpo con piel, equipo, sombras y cámara que se gira con el dedo.
import { CUERPO } from "./cuerpo.js";
import { CUERPO_M } from "./cuerpo-m.js";
import { POSES, esqueleto, hombros, NHUESOS, S, R, K, D, X, N, L } from "./poses.js";

const COLORES = { acero: [0.80, 0.83, 0.90, 0.9], rojo: [0.86, 0.06, 0.13, 0.35], amar: [1.0, 0.70, 0.03, 0.35], marco: [0.035, 0.075, 0.24, 0.5], cojin: [0.02, 0.03, 0.075, 0.25], cable: [0.78, 0.84, 1.0, 0.3] };
// Zonas de músculo en la pose neutra: [centro, radios]. Se pintan por píxel, así el borde queda limpio.
export const ZONAS = {
  pecho: [[0.084, 1.35, 0.09, 0.105, 0.07, 0.055]],
  espalda: [[0.118, 1.24, -0.085, 0.078, 0.16, 0.075], [0.035, 1.37, -0.115, 0.07, 0.10, 0.05]],
  hombro: [[0.215, 1.425, -0.01, 0.082, 0.09, 0.10]],
  trapecio: [[0.065, 1.505, -0.05, 0.09, 0.055, 0.055]],
  biceps: [[0.37, 1.415, 0.048, 0.10, 0.06, 0.045]],
  triceps: [[0.355, 1.41, -0.062, 0.115, 0.06, 0.047]],
  abdomen: [[0, 1.12, 0.11, 0.082, 0.135, 0.07]],
  cuadriceps: [[0.112, 0.705, 0.07, 0.085, 0.19, 0.075]],
  femoral: [[0.105, 0.69, -0.075, 0.08, 0.17, 0.065]],
  gluteo: [[0.085, 0.925, -0.10, 0.10, 0.095, 0.085]],
  aductor: [[0.045, 0.75, 0.0, 0.045, 0.13, 0.055]],
  pantorrilla: [[0.117, 0.375, -0.06, 0.07, 0.115, 0.055]],
};
// La figura de mujer tiene hombros más angostos: sus zonas de brazo y pecho se recorren.
const DX = -0.022, FIG = { h: { malla: CUERPO, dx: 0 }, m: { malla: CUERPO_M, dx: DX } };
const zonaM = (m, z) => (m === "pecho" ? [0.05, 1.388, 0.06, 0.118, 0.052, 0.085] : ["hombro", "biceps", "triceps"].includes(m) ? [z[0] + DX, ...z.slice(1)] : z);
const LISTA = Object.entries(ZONAS).flatMap(([m, zs]) => zs.map((z) => ({ m, z }))), NZ = LISTA.length;

const VS_PIEL = `attribute vec4 aP;attribute vec4 aN;attribute vec4 aJ;attribute vec4 aW;uniform mat4 uH[${NHUESOS}];uniform mat4 uVP;uniform mat4 uLuz;
varying vec3 vN;varying vec3 vP;varying vec3 vB;varying vec4 vS;
void main(){vec3 b=aP.xyz*${(32767 / 16000).toFixed(6)};mat4 m=uH[int(aJ.x+.5)]*aW.x+uH[int(aJ.y+.5)]*aW.y+uH[int(aJ.z+.5)]*aW.z+uH[int(aJ.w+.5)]*aW.w;
vec4 p=m*vec4(b,1.);vP=p.xyz;vB=b;vN=mat3(m)*aN.xyz;vS=uLuz*vec4(p.xyz+normalize(vN)*.014,1.);gl_Position=uVP*vec4(p.xyz,1.);}`;
const VS_EQ = `attribute vec3 aP;attribute vec3 aN;uniform mat4 uM;uniform vec4 uF;uniform mat4 uVP;uniform mat4 uLuz;
varying vec3 vN;varying vec3 vP;varying vec3 vB;varying vec4 vS;
void main(){vec3 q=uF.w>.5?aP*(uF.xyz-uF.w*0.)*1.:aP;vec3 h=uF.xyz;float r=uF.w;q=aP*(h-r)+aN*r;
vec4 p=uM*vec4(q,1.);vP=p.xyz;vB=vec3(0.);vN=mat3(uM)*aN;vS=uLuz*vec4(p.xyz+vN*.010,1.);gl_Position=uVP*vec4(p.xyz,1.);}`.replace("vec3 q=uF.w>.5?aP*(uF.xyz-uF.w*0.)*1.:aP;", "vec3 q;");
const VS_CIL = `attribute vec3 aP;attribute vec3 aN;uniform mat4 uM;uniform vec4 uF;uniform mat4 uVP;uniform mat4 uLuz;
varying vec3 vN;varying vec3 vP;varying vec3 vB;varying vec4 vS;
void main(){float b=uF.z;vec3 q=vec3(aP.x*(uF.x-b)+aN.x*b,aP.y*(uF.y-b)+aN.y*b,aP.z*(uF.x-b)+aN.z*b);
vec4 p=uM*vec4(q,1.);vP=p.xyz;vB=vec3(0.);vN=mat3(uM)*aN;vS=uLuz*vec4(p.xyz+vN*.010,1.);gl_Position=uVP*vec4(p.xyz,1.);}`;
const SOMBRA = `uniform sampler2D uT;
float lee(vec2 u){vec4 c=texture2D(uT,u);return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float sombra(vec4 s){vec3 p=s.xyz/s.w*.5+.5;if(p.x<.01||p.x>.99||p.y<.01||p.y>.99||p.z>1.)return 1.;float r=0.;
for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)r+=step(p.z-.0030,lee(p.xy+vec2(float(i),float(j))*uPx*1.25));return r/9.;}`;
const FS = `precision highp float;varying vec3 vN;varying vec3 vP;varying vec3 vB;varying vec4 vS;uniform float uPx;${SOMBRA}
uniform vec3 uDir;uniform vec3 uOjo;uniform vec4 uCol;uniform float uPiel;uniform float uMuj;uniform vec3 uZc[${NZ}];uniform vec3 uZr[${NZ}];uniform float uZi[${NZ}];
void main(){vec3 n=normalize(vN);vec3 v=normalize(uOjo-vP);if(dot(n,v)<-.2)n=-n;vec3 c=uCol.rgb;float br=uCol.a,em=0.;
if(uPiel>.5){c=vec3(.80,.82,.88);br=.42;vec3 q=vec3(abs(vB.x),vB.yz);
float s,cin;
if(uMuj>.5){float aa=.0025;float torso=1.-smoothstep(.150-aa,.150+aa,q.x+max(0.,q.y-1.30)*.42);
float escote=q.z>-.01?1.372+q.x*q.x*9.:1.418+q.x*q.x*7.;float top=smoothstep(1.043,1.046,q.y)*torso*(1.-smoothstep(escote-aa,escote+aa,q.y));
float corto=smoothstep(.610-aa,.610+aa,q.y)*(1.-smoothstep(1.043-aa,1.043+aa,q.y))*step(q.x,.24);
s=max(top,corto);cin=max(smoothstep(1.020,1.023,q.y)*corto,smoothstep(escote-.012,escote-.010,q.y)*top);
float pelo=smoothstep(.003,.006,q.y-1.655-.80*(q.z+.02))*smoothstep(1.55,1.58,q.y);c=mix(c,vec3(.045,.028,.05),pelo);br=mix(br,.55,pelo);
c=mix(c,vec3(.70,.03,.08),pelo*smoothstep(.0055,.0045,abs(q.y-1.7625-(q.z+.06)*.35))*step(q.z,-.02)*step(q.x,.05));}
else{s=smoothstep(.668,.672,q.y+q.x*.12-.012)*(1.-smoothstep(1.018,1.022,q.y))*step(q.x,.24);cin=smoothstep(1.0,1.002,q.y)*s;}
float z=smoothstep(.098,.094,q.y);c=mix(c,vec3(.018,.035,.12),s);c=mix(c,vec3(.85,.88,.95),cin*.9);c=mix(c,vec3(.70,.03,.08),z);c=mix(c,vec3(.9),z*smoothstep(.022,.02,q.y));br=mix(br,.15,s);
float m=0.;for(int i=0;i<${NZ};i++){float d=length((q-uZc[i])/uZr[i]);m=max(m,uZi[i]*(1.-smoothstep(.80,.98,d)));}
c=mix(c,vec3(1.,.50,.0),m);em=m;}
float ks=sombra(vS),dl=dot(n,uDir);float dif=max(dl,0.)*ks;vec3 h=normalize(uDir+v);
float sp=pow(max(dot(n,h),0.),mix(18.,90.,br))*br*ks;float fr=pow(1.-max(dot(n,v),0.),3.);
vec3 amb=mix(vec3(.10,.13,.27),vec3(.30,.35,.52),n.y*.5+.5);
vec3 o=c*(amb+vec3(1.22,1.17,1.08)*dif)+vec3(1.)*sp*.55+vec3(.45,.60,1.)*fr*.20*(.4+.6*max(n.y,0.));o+=c*em*.22;
o=o/(1.+max(max(o.r,o.g),o.b)*.12);gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1.);}`;
const FS_PISO = `precision highp float;varying vec3 vP;varying vec4 vS;varying vec3 vN;varying vec3 vB;uniform float uPx;${SOMBRA}uniform vec3 uCen;uniform float uRad;
void main(){float d=length(vP.xz-uCen.xz)/uRad;float s=1.-sombra(vS);float disco=1.-smoothstep(.985,1.,d);float borde=smoothstep(.955,.962,d)*disco;
float a=disco*.30+s*disco*.42;vec3 c=mix(vec3(.02,.07,.32),vec3(.55,.68,1.),borde*.55*(1.-s));gl_FragColor=vec4(c*a,a);}`;
const FS_PROF = `precision highp float;varying vec3 vN;varying vec3 vP;varying vec3 vB;varying vec4 vS;void main(){float z=gl_FragCoord.z;vec4 e=fract(z*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
const FS_TOCA = `precision highp float;varying vec3 vN;varying vec3 vP;varying vec3 vB;varying vec4 vS;void main(){gl_FragColor=vec4((vB+vec3(.95,.1,.3))/vec3(1.9,2.,.6),1.);}`;

// matrices en columnas
const por = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + f] * b[c * 4 + k]; o[c * 4 + f] = s; } return o; };
const mira = (o, c, u) => { const z = N(R(o, c)), x = N(X(u, z)), y = X(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -D(x, o), -D(y, o), -D(z, o), 1]); };
const persp = (f, a, n, l) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]); };
const orto = (r, n, l) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (l - n), 0, 0, 0, -(l + n) / (l - n), 1]);

function mallaCaja() { // esfera partida en ocho: el vértice se separa según el tamaño, así las esquinas quedan redondas
  const p = [], n = [], i = [], q = 3;
  for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [1, -1]) {
    const base = p.length / 3, w = 2 * q;
    const cs = []; for (const m of [-1, 1]) for (let k = 0; k < q; k++) cs.push([m, m < 0 ? -1 + k / (q - 1) : k / (q - 1)]);
    for (const [mu, u] of cs) for (const [mv, v] of cs) { const d = [0, 0, 0]; d[a] = s; d[b] = Math.tan(u * Math.PI / 4); d[c] = Math.tan(v * Math.PI / 4); const e = N(d), g = [0, 0, 0]; g[a] = s; g[b] = mu; g[c] = mv; p.push(...g); n.push(...e); }
    for (let x = 0; x < w - 1; x++) for (let y = 0; y < w - 1; y++) { const k = base + x * w + y, t = s > 0 ? [k, k + w, k + 1, k + 1, k + w, k + w + 1] : [k, k + 1, k + w, k + 1, k + w + 1, k + w]; i.push(...t); }
  }
  return { p, n, i };
}
function mallaCilindro(m = 28) {
  const p = [], n = [], i = [], fil = [[0, -1, 0, -1], [1, -1, 0, -1], [1, -1, 0.7, -0.7], [1, -1, 1, 0], [1, 1, 1, 0], [1, 1, 0.7, 0.7], [1, 1, 0, 1], [0, 1, 0, 1]];
  for (const [r, y, nr, ny] of fil) for (let k = 0; k <= m; k++) { const a = (k / m) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push(r * c, y, r * s); n.push(nr * c, ny, nr * s); }
  for (let f = 0; f < fil.length - 1; f++) for (let k = 0; k < m; k++) { const a = f * (m + 1) + k, b = a + m + 1; i.push(a, b, a + 1, a + 1, b, b + 1); }
  return { p, n, i };
}
const b64 = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };

export function crearMotor(lienzo, opciones = {}) {
  const gl = opciones.gl || lienzo.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const TAM = 1024;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    ["aP", "aN", "aJ", "aW"].forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, cuantos = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < cuantos; i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const bufer = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  let P, mallas = {}, mc, mk, piso, fbo, tex;
  function preparar() {
    P = { piel: prog(VS_PIEL, FS), caja: prog(VS_EQ, FS), cil: prog(VS_CIL, FS), pielS: prog(VS_PIEL, FS_PROF), cajaS: prog(VS_EQ, FS_PROF), cilS: prog(VS_CIL, FS_PROF), piso: prog(VS_CIL, FS_PISO), toca: prog(VS_PIEL, FS_TOCA) };
    mallas = {};
    const sube = (m) => { const d = []; for (let k = 0; k < m.p.length; k += 3) d.push(m.p[k], m.p[k + 1], m.p[k + 2], m.n[k], m.n[k + 1], m.n[k + 2]); return { v: bufer(gl.ARRAY_BUFFER, new Float32Array(d)), i: bufer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i)), n: m.i.length }; };
    mc = sube(mallaCaja()); mk = sube(mallaCilindro()); piso = sube(mallaCilindro(64));
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TAM, TAM, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, TAM, TAM); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  preparar();
  const cuerpoDe = (f) => { if (!mallas[f]) { const c = FIG[f].malla, ind = b64(c.i); mallas[f] = { v: bufer(gl.ARRAY_BUFFER, b64(c.v)), i: bufer(gl.ELEMENT_ARRAY_BUFFER, ind), n: ind.length / 2 }; } return mallas[f]; };

  const huesos = new Float32Array(NHUESOS * 16);
  const zc = new Float32Array(NZ * 3), zr = new Float32Array(NZ * 3), zi = new Float32Array(NZ); let zonas = [];
  const e = { anim: "cuerpo", fig: "h", zonas: {}, az: 0.3, el: 0.12, cen: [0, 0.9, 0], rad: 1, pulso: true };

  function figura(f) { // "h" o "m"
    e.fig = f === "m" ? "m" : "h"; hombros(FIG[e.fig].dx); zonas = LISTA.map(({ m, z }) => ({ m, z: e.fig === "m" ? zonaM(m, z) : z }));
    zonas.forEach(({ z }, i) => { zc.set(z.slice(0, 3), i * 3); zr.set(z.slice(3), i * 3); }); if (e.enc) e.enc = encuadre(e.anim);
  }
  const puntosEq = (l) => l.flatMap((q) => (q.k ? [S(q.o, q.m), R(q.o, q.m)] : [q.a, q.b]));
  function encuadre(anim) { // caja que contiene a la persona y al equipo en todo el movimiento
    const po = POSES[anim], lo = [9, 9, 9], hi = [-9, -9, -9], mete = (p, m = 0) => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - m); hi[k] = Math.max(hi[k], p[k] + m); } };
    for (const t of [0, 0.5, 1]) { const s = esqueleto(po.q(t), huesos); s.lados.forEach((l) => { mete(l.m, 0.07); mete(l.c, 0.05); mete(l.ro, 0.06); mete(l.to, 0.1); }); mete(s.ca, 0.16); mete(s.pel, 0.12); puntosEq(po.eq(s, t)).forEach((p) => mete([Math.max(-0.75, Math.min(0.75, p[0])), Math.max(0, Math.min(2.15, p[1])), Math.max(-0.95, Math.min(0.95, p[2]))])); }
    const c = K(S(lo, hi), 0.5), d = R(hi, lo); return { cen: c, alto: d[1], ancho: Math.hypot(d[0], d[2]) };
  }
  function poner(anim, zonas = {}, az) {
    e.anim = POSES[anim] ? anim : "cuerpo"; e.zonas = zonas; e.enc = encuadre(e.anim);
    e.az = ((az ?? POSES[e.anim].v) * Math.PI) / 180; e.el = 0.14;
    LISTA.forEach(({ m }, i) => { zi[i] = zonas[m] || 0; });
  }
  figura("h");
  function camara(w, h) {
    const f = 0.5, asp = w / h, tf = Math.tan(f / 2), c = [...e.enc.cen];
    const dist = Math.max((e.enc.alto * 0.5 + 0.1) / tf, (e.enc.ancho * 0.44 + 0.06) / (tf * asp)) + e.enc.ancho * 0.28;
    const ojo = S(c, K([Math.sin(e.az) * Math.cos(e.el), Math.sin(e.el), Math.cos(e.az) * Math.cos(e.el)], dist));
    return { ojo, vp: por(persp(f, asp, 0.1, 30), mira(ojo, c, [0, 1, 0])) };
  }
  const atr = (m, piel) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
    for (let k = 0; k < 4; k++) (k < 2 || piel ? gl.enableVertexAttribArray(k) : gl.disableVertexAttribArray(k));
    if (piel) { gl.vertexAttribPointer(0, 4, gl.SHORT, true, 20, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 20, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, 20, 12); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 20, 16); }
    else { gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); }
  };
  const MZ = new Float32Array(16);
  function matriz(q) {
    let x, y, z, o;
    if (q.k) { const g = (q.g * Math.PI) / 180, c = Math.cos(g), s = Math.sin(g); x = [1, 0, 0]; y = [0, c, s]; z = [0, -s, c]; o = q.o; }
    else { y = N(R(q.b, q.a)); x = N(X(y, Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); z = X(x, y); o = K(S(q.a, q.b), 0.5); }
    MZ.set([...x, 0, ...y, 0, ...z, 0, ...o, 1]); return MZ;
  }
  function objetos(lista, pc, pk, comun) {
    for (const [pr, ma, k] of [[pc, mc, 1], [pk, mk, 0]]) {
      const ls = lista.filter((q) => q.k === k); if (!ls.length) continue;
      gl.useProgram(pr.p); comun(pr.u); atr(ma, false);
      for (const q of ls) {
        gl.uniformMatrix4fv(pr.u.uM, false, matriz(q));
        if (k) gl.uniform4f(pr.u.uF, q.m[0], q.m[1], q.m[2], Math.min(q.r, q.m[0], q.m[1], q.m[2])); else { const h = L(R(q.b, q.a)) / 2; gl.uniform4f(pr.u.uF, q.r, h, Math.min(0.012, q.r * 0.35, h * 0.45), 0); }
        if (pr.u.uCol) gl.uniform4fv(pr.u.uCol, COLORES[q.c]);
        gl.drawElements(gl.TRIANGLES, ma.n, gl.UNSIGNED_SHORT, 0);
      }
    }
  }
  function dibujar(t, w, h, destino = null) {
    const cuerpo = cuerpoDe(e.fig);
    const po = POSES[e.anim], sk = esqueleto(po.q(t), huesos), eq = po.eq(sk, t), cam = camara(w, h);
    const la = e.az + 0.62, dir = N([Math.sin(la) * 0.62, 1, Math.cos(la) * 0.62]), c = [e.enc.cen[0], e.enc.cen[1], e.enc.cen[2]];
    const luz = por(orto(1.75, 0.1, 8), mira(S(c, K(dir, 4)), c, [0, 0, 1]));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // 1. sombra
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, TAM, TAM); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const cs = (u) => { gl.uniformMatrix4fv(u.uVP, false, luz); if (u.uLuz) gl.uniformMatrix4fv(u.uLuz, false, luz); };
    gl.useProgram(P.pielS.p); cs(P.pielS.u); gl.uniformMatrix4fv(P.pielS.u.uH, false, huesos); atr(cuerpo, true); gl.drawElements(gl.TRIANGLES, cuerpo.n, gl.UNSIGNED_SHORT, 0);
    objetos(eq, P.cajaS, P.cilS, cs);
    // 2. imagen
    gl.bindFramebuffer(gl.FRAMEBUFFER, destino); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    const comun = (u) => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uLuz, false, luz); gl.uniform1i(u.uT, 0); gl.uniform1f(u.uPx, 1 / TAM); if (u.uDir) gl.uniform3fv(u.uDir, dir); if (u.uOjo) gl.uniform3fv(u.uOjo, cam.ojo); };
    const pulso = po.ciclo || !e.pulso ? 1 : 0.86 + 0.14 * t, z2 = zi.map((v) => v * pulso);
    gl.useProgram(P.piel.p); comun(P.piel.u); gl.uniform1f(P.piel.u.uPiel, 1); gl.uniform1f(P.piel.u.uMuj, e.fig === "m" ? 1 : 0); gl.uniform4f(P.piel.u.uCol, 1, 1, 1, 0.4); gl.uniform3fv(P.piel.u.uZc, zc); gl.uniform3fv(P.piel.u.uZr, zr); gl.uniform1fv(P.piel.u.uZi, z2); gl.uniformMatrix4fv(P.piel.u.uH, false, huesos);
    atr(cuerpo, true); gl.drawElements(gl.TRIANGLES, cuerpo.n, gl.UNSIGNED_SHORT, 0);
    objetos(eq, P.caja, P.cil, (u) => { comun(u); gl.uniform1f(u.uPiel, 0); });
    // 3. piso
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const rp = Math.max(1.05, e.enc.ancho * 0.56);
    gl.useProgram(P.piso.p); comun(P.piso.u); gl.uniform3f(P.piso.u.uCen, c[0], 0, c[2]); gl.uniform1f(P.piso.u.uRad, rp); gl.uniform4f(P.piso.u.uF, rp, 0.004, 0.002, 0);
    MZ.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, c[0], -0.006, c[2], 1]); gl.uniformMatrix4fv(P.piso.u.uM, false, MZ); atr(piso, false);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, piso.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); gl.depthMask(true);
  }
  function tocar(px, py, w, h, t) { // músculo bajo el dedo
    const sk = esqueleto(POSES[e.anim].q(t), huesos), cam = camara(w, h), cuerpo = cuerpoDe(e.fig); void sk;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.toca.p); gl.uniformMatrix4fv(P.toca.u.uVP, false, cam.vp); gl.uniformMatrix4fv(P.toca.u.uH, false, huesos); atr(cuerpo, true); gl.drawElements(gl.TRIANGLES, cuerpo.n, gl.UNSIGNED_SHORT, 0);
    const b = new Uint8Array(4); gl.readPixels(Math.round(px), Math.round(h - py), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
    if (!b[3]) return null;
    const p = [Math.abs((b[0] / 255) * 1.9 - 0.95), (b[1] / 255) * 2 - 0.1, (b[2] / 255) * 0.6 - 0.3]; let mejor = null, d0 = 1.45;
    for (const { m, z } of zonas) { const d = Math.hypot((p[0] - z[0]) / z[3], (p[1] - z[1]) / z[4], (p[2] - z[2]) / z[5]); if (d < d0) { d0 = d; mejor = m; } }
    return mejor;
  }
  return { e, gl, poner, figura, dibujar, tocar, preparar };
}
const suave = (x) => (1 - Math.cos(Math.PI * x)) / 2;
export function avance(anim, ms) { // sube en 1.1 s, aprieta, baja más lento y descansa
  const c = POSES[anim] && POSES[anim].ciclo; if (c) return (ms / c) % 1;
  if (anim === "cuerpo") return 0;
  const m = ms % 3400; if (m < 1100) return suave(m / 1100); if (m < 1400) return 1; if (m < 3000) return 1 - suave((m - 1400) / 1600); return 0;
}
