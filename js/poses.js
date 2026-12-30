// Esqueleto 3D y postura de cada ejercicio. Metros; x = izquierda del muñeco, y = arriba, z = al frente.
// Una postura se describe para el lado izquierdo y se refleja. t: 0 = inicio, 1 = final del movimiento.
export const S = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const R = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const K = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const L = (a) => Math.hypot(a[0], a[1], a[2]);
export const N = (a) => K(a, 1 / (L(a) || 1));
const mix = (a, b, t) => a + (b - a) * t;
const M = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const G = (a, b, t) => { // gira de una dirección a otra a velocidad constante
  a = N(a); b = N(b); const w = Math.acos(Math.max(-1, Math.min(1, D(a, b))));
  return w < 1e-3 ? a : N(S(K(a, Math.sin((1 - t) * w)), K(b, Math.sin(t * w))));
};
const rad = (g) => (g * Math.PI) / 180;

// --- Huesos -----------------------------------------------------------------
const HOM = [0.185, 1.42, -0.01], CODO = [0.475, 1.405, -0.01], MUN = [0.735, 1.392, -0.01];
const CAD = [0.095, 0.92, 0], ROD = [0.108, 0.5, 0.008], TOB = [0.115, 0.085, -0.01];
const PEL = [0, 0.96, 0], ABD = [0, 1.03, 0], PEC = [0, 1.2, -0.005], CUE = [0, 1.48, -0.015], CAB = [0, 1.58, 0];
const lBra = L(R(CODO, HOM)), lAnt = L(R(MUN, CODO)), PUNO = 0.06, lMus = L(R(ROD, CAD)), lEsp = L(R(TOB, ROD));
export const NHUESOS = 21;
const espejo = (v, s) => [v[0] * s, v[1], v[2]];

const giroX = (g) => { const c = Math.cos(rad(g)), s = Math.sin(rad(g)); return [[1, 0, 0], [0, c, s], [0, -s, c]]; }; // columnas
const porEje = (m, v) => S(S(K(m[0], v[0]), K(m[1], v[1])), K(m[2], v[2]));
const marco = (y, x) => { x = N(R(x, K(y, D(x, y)))); return [x, y, X(x, y)]; };
// matriz final = colocar(pos, giro) * inversa(colocar(pos0, giro0))
function mat(out, i, r, p, r0, p0) {
  const m = [0, 1, 2].map((k) => S(S(K(r[0], r0[0][k]), K(r[1], r0[1][k])), K(r[2], r0[2][k])));
  const t = R(p, porEje(m, p0)), o = i * 16;
  for (let k = 0; k < 3; k++) { out[o + k * 4] = m[k][0]; out[o + k * 4 + 1] = m[k][1]; out[o + k * 4 + 2] = m[k][2]; out[o + k * 4 + 3] = 0; }
  out[o + 12] = t[0]; out[o + 13] = t[1]; out[o + 14] = t[2]; out[o + 15] = 1;
}
function ik(a, c, l1, l2, polo) {
  const v = R(c, a), d = Math.min(Math.max(L(v), Math.abs(l1 - l2) + 0.02), l1 + l2 - 0.002), e = N(v);
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  const p = N(R(polo, K(e, D(polo, e))));
  return [S(S(a, K(e, k)), K(p, h)), S(a, K(e, d))];
}
const giroMin = (a, b, m) => { // aplica a m el giro más corto que lleva a hacia b
  const v = X(a, b), c = D(a, b), k = 1 / (1 + Math.max(c, -0.999));
  return m.map((u) => S(S(K(u, c), X(v, u)), K(v, D(v, u) * k)));
};
const Id = giroX(0);
const bisagra = (d1, d2, a, b, c, polo) => { const e = N(R(c, a)), o = R(R(b, a), K(e, D(R(b, a), e))); return N(X(d1, S(o, K(polo, 0.03)))); };

export function esqueleto(q, out = new Float32Array(NHUESOS * 16)) {
  const g = q.g || 0, esp = q.esp || 0, cab = q.cab || 0;
  const rp = giroX(g), ra = giroX(g + esp * 0.5), rt = giroX(g + esp), rn = giroX(g + esp + cab * 0.5), rc = giroX(g + esp + cab);
  const pel = q.p, abd = S(pel, porEje(rp, R(ABD, PEL))), pec = S(abd, porEje(ra, R(PEC, ABD))), cue = S(pec, porEje(rt, R(CUE, PEC))), ca = S(cue, porEje(rn, R(CAB, CUE)));
  mat(out, 0, rp, pel, Id, PEL); mat(out, 1, ra, abd, Id, ABD); mat(out, 2, rt, pec, Id, PEC); mat(out, 3, rn, cue, Id, CUE); mat(out, 4, rc, ca, Id, CAB);
  const sk = { pel, pec, cue, ca, lados: [], enPecho: (v) => S(pec, porEje(rt, R(v, PEC))), enPelvis: (v) => S(pel, porEje(rp, R(v, PEL))), enCabeza: (v) => S(ca, porEje(rc, R(v, CAB))) };
  for (const s of [1, -1]) {
    const b = 5 + (s > 0 ? 0 : 5), h0 = sk.enPecho(espejo(HOM, s)), der = s < 0;
    const br = (der && q.br2) || q.br, polo = espejo((br && br.polo) || [0.2, -0.3, -1], s);
    let meta = br.m && espejo(br.m, s);
    if (br.pecho) meta = sk.enPecho(espejo(br.pecho, s));
    if (br.pelvis) meta = sk.enPelvis(espejo(br.pelvis, s));
    if (br.cabeza) meta = sk.enCabeza(espejo(br.cabeza, s));
    // el hombro sube y avanza un poco con el brazo, como lo hace la escápula
    const haciaA = br.u ? N(espejo(br.u, s)) : N(R(meta, h0)), arriba = Math.max(0, D(haciaA, rt[1])), frente = D(haciaA, rt[2]);
    const des = S(S(K(rt[1], arriba * 0.05 + (q.encoge || 0)), K(rt[2], frente * 0.025)), K(rt[0], -s * arriba * 0.025));
    const h = S(h0, des); let c, m;
    if (br.u) { c = S(h, K(N(espejo(br.u, s)), lBra)); m = S(c, K(N(espejo(br.f, s)), lAnt + PUNO)); }
    else [c, m] = ik(h, meta, lBra, lAnt + PUNO, polo);
    const d1 = N(R(c, h)), d2 = N(R(m, c)), eje = bisagra(d1, d2, h, c, m, polo), mu = S(c, K(d2, lAnt));
    const H0 = espejo(HOM, s), C0 = espejo(CODO, s), M0 = espejo(MUN, s), e1 = N(R(C0, H0)), e2 = N(R(M0, C0)), x0 = N(X(e1, [0, 0, -1]));
    mat(out, b, rt, S(sk.enPecho([s * 0.03, 1.43, -0.02]), des), Id, [s * 0.03, 1.43, -0.02]);
    mat(out, b + 1, giroMin(porEje(rt, e1), d1, rt), h, Id, H0);
    mat(out, b + 2, marco(d1, eje), h, marco(e1, x0), H0);
    mat(out, b + 3, marco(d2, eje), c, marco(e2, x0), C0);
    mat(out, b + 4, marco(d2, eje), mu, marco(e2, x0), M0);
    // pierna
    const pi = (der && q.pi2) || q.pi, k = 15 + (s > 0 ? 0 : 3), cd = sk.enPelvis(espejo(CAD, s)), pp = espejo(pi.polo || [0.18, 0, 1], s);
    let ro, to;
    if (pi.u) { ro = S(cd, K(N(espejo(pi.u, s)), lMus)); to = S(ro, K(N(espejo(pi.f, s)), lEsp)); } else [ro, to] = ik(cd, espejo(pi.a, s), lMus, lEsp, pp);
    const q1 = N(R(ro, cd)), q2 = N(R(to, ro)), ej = pi.u ? N(X(q1, pp)) : bisagra(q1, q2, cd, ro, to, pp);
    const J0 = espejo(CAD, s), O0 = espejo(ROD, s), T0 = espejo(TOB, s), f1 = N(R(O0, J0)), f2 = N(R(T0, O0)), y0 = N(X(f1, [0, 0, 1]));
    mat(out, k, marco(q1, ej), cd, marco(f1, y0), J0);
    mat(out, k + 1, marco(q2, ej), ro, marco(f2, y0), O0);
    const pd = pi.pie ? N(espejo(pi.pie, s)) : pi.u ? N(S(K(X(ej, q2), 1), K(q2, 0.12))) : N([s * 0.14, 0, 1]), pn = (d, u) => { const z = N(R(u, K(d, D(u, d)))); return [X(d, z), d, z]; };
    mat(out, k + 2, pn(pd, K(q2, -1)), to, pn(N([s * 0.08, 0, 1]), [0, 1, 0]), T0);
    sk.lados.push({ h, c, m, mu, ro, to, cd, d2, pd });
  }
  sk.huesos = out;
  return sk;
}

// --- Equipo: cilindros y cajas redondeadas ------------------------------------
const ACERO = "acero", ROJO = "rojo", MARCO = "marco", COJIN = "cojin", AMAR = "amar", CABLE = "cable";
const cil = (a, b, r, c) => ({ k: 0, a, b, r, c });
const caja = (o, m, c, g = 0, r = 0.02) => ({ k: 1, o, m, c, g, r });
const medio = (a, b) => K(S(a, b), 0.5);
const disco = (o, r, g, c, e = [1, 0, 0]) => cil(S(o, K(e, -g / 2)), S(o, K(e, g / 2)), r, c);
export function barra(o, { l = 1.0, r = 0.225, chica } = {}) {
  const x = (v) => S(o, [v, 0, 0]), out = [cil(x(-l), x(l), 0.014, ACERO)], d = chica ? l - 0.14 : 0.68;
  for (const s of [1, -1]) {
    out.push(cil(x(s * d), x(s * l), 0.024, ACERO), disco(x(s * (d + 0.03)), r, 0.045, ROJO), disco(x(s * (d + 0.056)), r * 0.5, 0.012, ACERO));
    if (!chica) out.push(disco(x(s * (d + 0.085)), r * 0.78, 0.034, AMAR), disco(x(s * (d + 0.12)), 0.035, 0.03, ACERO));
  }
  return out;
}
export function mancuerna(o, e = [1, 0, 0]) {
  e = N(e); const p = (v) => S(o, K(e, v));
  return [cil(p(-0.07), p(0.07), 0.015, ACERO), cil(p(0.062), p(0.125), 0.058, ROJO), cil(p(-0.125), p(-0.062), 0.058, ROJO), cil(p(0.125), p(0.132), 0.036, ACERO), cil(p(-0.132), p(-0.125), 0.036, ACERO)];
}
const banco = (z0, z1, y = 0.42) => [caja([0, y - 0.035, (z0 + z1) / 2], [0.14, 0.035, (z1 - z0) / 2], COJIN, 0, 0.025), caja([0, y - 0.09, (z0 + z1) / 2], [0.04, 0.025, (z1 - z0) / 2 - 0.05], MARCO, 0, 0.01),
  ...[z0 + 0.12, z1 - 0.12].flatMap((z) => [cil([0, y - 0.09, z], [0, 0.03, z], 0.028, MARCO), caja([0, 0.02, z], [0.22, 0.02, 0.03], MARCO, 0, 0.012)])];
const asiento = (y, z = 0.05, alto = 0) => [caja([0, y - 0.035, z], [0.19, 0.035, 0.2], COJIN, 0, 0.025), cil([0, y - 0.05, z], [0, 0.03, z], 0.035, MARCO), caja([0, 0.02, z], [0.24, 0.02, 0.26], MARCO, 0, 0.015),
  ...(alto ? [caja([0, y + 0.1 + alto / 2, z - 0.22 - alto * 0.04], [0.17, alto / 2, 0.035], COJIN, -5, 0.03), cil([0, y - 0.05, z - 0.12], [0, y + 0.1 + alto * 0.7, z - 0.3], 0.025, MARCO)] : [])];
const torre = (z, h = 2.25, x = 0) => [caja([x, h / 2, z], [0.05, h / 2, 0.05], MARCO, 0, 0.015), caja([x, 0.025, z], [0.28, 0.025, 0.22], MARCO, 0, 0.015), ...Array.from({ length: 8 }, (_, i) => caja([x, 0.16 + i * 0.075, z + 0.1], [0.13, 0.034, 0.045], i < 3 ? ROJO : ACERO, 0, 0.01))];
const manos = (sk) => sk.lados.map((l) => l.m), centro = (sk) => medio(sk.lados[0].m, sk.lados[1].m);
const agarre = (sk, a = 0.05) => { const [i, d] = manos(sk), e = N(R(i, d)); return [cil(S(d, K(e, -a)), S(i, K(e, a)), 0.014, ACERO)]; };
const cable = (a, b) => cil(a, b, 0.006, CABLE);
const enTrapecio = (sk) => sk.enPecho([0, 1.475, -0.088]);

// --- Ejercicios ---------------------------------------------------------------
const PIES = { a: [0.13, 0.085, 0] }, SENTADO = (y = 0.085, z = 0.46) => ({ a: [0.19, y, z] });
const parado = (t, o) => ({ p: [0, 0.957, 0], g: 0, pi: PIES, ...o });
const COLGANDO = { u: [0.1, -1, 0.02], f: [0.02, -1, 0.1] };
const acostado = (o) => ({ p: [0, 0.525, 0.25], g: -90, pi: { a: [0.24, 0.085, 0.62], polo: [0.35, 1, 0.3] }, ...o });
const sentado = (o) => ({ p: [0, 0.585, 0], g: -3, pi: SENTADO(), ...o });

export const POSES = {
  banca: { v: 58, q: (t) => acostado({ br: { m: M([0.36, 0.70, -0.12], [0.33, 1.115, -0.2], t), polo: [1, -0.75, 0.55] } }), eq: (s) => [...banco(-0.62, 0.42), ...barra(centro(s)), ...[1, -1].map((x) => cil([x * 0.5, 0, -0.42], [x * 0.5, 0.98, -0.42], 0.03, MARCO))] },
  inclinado: { v: 52, q: (t) => ({ p: [0, 0.565, 0.1], g: -62, pi: { a: [0.23, 0.085, 0.5], polo: [0.3, 1, 0.4] }, br: { m: M([0.37, 0.86, -0.17], [0.11, 1.39, -0.27], t), polo: [1, -1, 0.35] } }),
    eq: (s) => [caja([0, 0.62, -0.24], [0.14, 0.44, 0.035], COJIN, -62, 0.03), caja([0, 0.425, 0.16], [0.17, 0.035, 0.15], COJIN, -8, 0.025), cil([0, 0.4, 0.12], [0, 0.03, 0.2], 0.028, MARCO), cil([0, 0.68, -0.38], [0, 0.03, -0.46], 0.028, MARCO), caja([0, 0.02, -0.13], [0.05, 0.02, 0.4], MARCO, 0, 0.012), ...manos(s).flatMap((m) => mancuerna(m))] },
  frances: { v: 62, q: (t) => acostado({ br: { u: M([-0.06, 1, -0.22], [-0.1, 1, -0.1], t), f: G([-0.02, -0.12, -1], [-0.05, 1, -0.05], t), polo: [0.2, 1, 0.2] } }), eq: (s) => [...banco(-0.62, 0.42), ...barra(centro(s), { l: 0.5, r: 0.12, chica: true })] },
  sentadilla: { v: 48, q: (t) => ({ p: M([0, 0.957, 0], [0, 0.545, -0.27], t), g: mix(2, 40, t), esp: mix(0, -6, t), cab: mix(0, -26, t), pi: { a: [0.18, 0.085, -0.02], polo: [0.5, 0, 1], pie: [0.38, 0, 1] }, br: { pecho: [0.37, 1.475, -0.088], polo: [0.25, -1, -0.45] } }), eq: (s) => barra(enTrapecio(s)) },
  muerto: { v: 122, q: (t) => ({ p: M([0, 0.63, -0.3], [0, 0.957, 0], t), g: mix(56, 0, t), esp: mix(6, 0, t), cab: mix(-34, 0, t), pi: { a: [0.12, 0.085, -0.02] }, br: { m: M([0.25, 0.235, 0.09], [0.25, 0.8, 0.12], t), polo: [0.4, 0, -1] } }), eq: (s) => barra(centro(s)) },
  rumano: { v: 122, q: (t) => ({ p: M([0, 0.957, 0], [0, 0.90, -0.25], t), g: mix(0, 72, t), cab: mix(0, -30, t), pi: { a: [0.12, 0.085, -0.02] }, br: { m: M([0.24, 0.8, 0.12], [0.24, 0.44, 0.07], t), polo: [0.4, 0, -1] } }), eq: (s) => barra(centro(s)) },
  "remo-barra": { v: 128, q: (t) => ({ p: [0, 0.86, -0.22], g: 58, cab: -26, pi: { a: [0.14, 0.085, -0.02] }, br: { m: M([0.27, 0.5, 0.15], [0.27, 0.86, 0.0], t), polo: [0.45, 1, -0.8] } }), eq: (s) => barra(centro(s)) },
  "remo-mancuerna": { v: -125, q: (t) => ({ p: [0, 0.84, -0.22], g: 68, cab: -28, pi: { a: [0.16, 0.085, 0.1] }, pi2: { a: [0.16, 0.085, -0.34] }, br: { m: [0.2, 0.46, 0.34], polo: [1, 0, -0.4] }, br2: { m: M([0.2, 0.44, 0.24], [0.21, 0.85, -0.04], t), polo: [0.35, 1, -0.8] } }), eq: (s) => [...banco(0.2, 1.1).map((e) => mueve(e, [0.16, 0, 0])), ...mancuerna(s.lados[1].m, [0, 0, 1])] },
  "remo-polea": { v: 128, q: (t) => ({ p: [0, 0.5, 0], g: mix(12, -5, t), cab: mix(-10, 3, t), pi: { a: [0.13, 0.36, 0.77], polo: [0.25, 1, 0.1], pie: [0.08, 0.9, 0.35] }, br: { m: M([0.06, 0.82, 0.62], [0.06, 0.74, 0.2], t), polo: [0.5, -0.9, -0.8] } }), eq: (s) => [caja([0, 0.365, 0.12], [0.17, 0.035, 0.36], COJIN, 0, 0.025), cil([0, 0.35, -0.1], [0, 0.03, -0.1], 0.03, MARCO), caja([0, 0.16, 0.5], [0.035, 0.03, 0.75], MARCO, 0, 0.012), caja([0, 0.36, 0.9], [0.24, 0.16, 0.02], MARCO, -22, 0.015), ...torre(1.3, 1.5), cable(centro(s), [0, 0.7, 1.24]), ...agarre(s, 0.02)] },
  facepull: { v: 142, q: (t) => parado(t, { p: [0, 0.957, -0.05], g: mix(2, -5, t), pi: { a: [0.13, 0.085, 0.1] }, pi2: { a: [0.13, 0.085, -0.2] }, br: { m: M([0.07, 1.5, 0.52], [0.24, 1.62, 0.1], t), polo: M([1, -0.3, -0.1], [1, 0.05, -0.5], t) } }), eq: (s) => [...torre(1.25), cable(S(centro(s), [0, 0, 0.12]), [0, 1.6, 1.2]), ...manos(s).map((m) => cil(m, S(centro(s), [0, 0, 0.12]), 0.013, CABLE))] },
  curl: { v: 38, q: (t) => parado(t, { br: { u: M([0.12, -1, 0.02], [0.12, -1, 0.14], t), f: G([0.05, -1, 0.14], [0.04, 0.9, 0.5], t) } }), eq: (s) => barra(centro(s), { l: 0.62, r: 0.14, chica: true }) },
  martillo: { v: 40, q: (t) => parado(t, { br: { u: M([0.14, -1, 0], [0.14, -1, 0.12], t), f: G([0.02, -1, 0.14], [0.02, 0.9, 0.5], t) } }), eq: (s) => s.lados.flatMap((l) => mancuerna(l.m, X(l.d2, [1, 0, 0]))) },
  "curl-polea": { v: 42, q: (t) => parado(t, { p: [0, 0.957, -0.05], br: { u: M([0.1, -1, 0.06], [0.1, -1, 0.14], t), f: G([-0.02, -1, 0.3], [-0.04, 0.9, 0.5], t) }, pi: { a: [0.13, 0.085, -0.05] } }), eq: (s) => [...torre(0.95), ...agarre(s, 0.09), cable(centro(s), [0, 0.12, 0.88])] },
  "triceps-polea": { v: 112, q: (t) => parado(t, { p: [0, 0.957, -0.06], g: 9, cab: -5, pi: { a: [0.13, 0.085, -0.05] }, br: { u: [0.08, -1, 0.1], f: G([-0.1, 0.42, 1], [-0.02, -1, 0.16], t) } }), eq: (s) => [...torre(0.95), caja([0, 2.22, 0.72], [0.035, 0.03, 0.26], MARCO, 0, 0.01), ...agarre(s, 0.07), cable(centro(s), [0, 2.19, 0.5])] },
  "triceps-cabeza": { v: 65, q: (t) => parado(t, { br: { u: [-0.08, 1, 0.16], f: G([-0.42, -0.62, -0.75], [-0.38, 1, -0.02], t), polo: [0.3, 1, 0.6] } }), eq: (s) => { const c = centro(s), d = K(S(s.lados[0].d2, s.lados[1].d2), 0.5); return mancuerna(S(c, K(N(d), 0.03)), d); } },
  zancada: { v: 55, q: (t) => ({ p: M([0, 0.87, 0], [0, 0.6, 0.0], t), g: 3, pi: { a: [0.11, 0.085, 0.36] }, pi2: { a: [0.11, mix(0.15, 0.17, t), -0.43], polo: [0.05, -0.3, 1], pie: [0.03, -0.75, 0.7] }, br: COLGANDO }), eq: (s) => manos(s).flatMap((m) => mancuerna(m, [0, 0, 1])) },
  prensa: { v: 72, q: (t) => { const a = M([0.15, 0.965, 0.47], [0.17, 0.735, 0.24], t); return { p: [0, 0.43, -0.15], g: -52, cab: 14, pi: { a, polo: [0.55, 0.7, -0.4], pie: [0.12, 0.72, -0.7] }, br: { m: [0.3, 0.36, -0.12], polo: [1, -0.2, -0.6] } }; },
    eq: (s) => { const c = medio(s.lados[0].to, s.lados[1].to), n = [0, 0.707, 0.707], o = S(S(c, K(n, 0.085)), [0, 0.03, -0.03]); return [caja([0, 0.6, -0.55], [0.17, 0.4, 0.035], COJIN, -52, 0.03), caja([0, 0.3, -0.06], [0.19, 0.035, 0.15], COJIN, 12, 0.025), cil([0, 0.28, -0.1], [0, 0.03, -0.1], 0.04, MARCO), cil([0, 0.55, -0.62], [0, 0.03, -0.72], 0.03, MARCO), caja([0, 0.02, 0.1], [0.3, 0.02, 0.9], MARCO, 0, 0.012),
      ...[1, -1].map((x) => cil([x * 0.4, 0.12, -0.28], [x * 0.4, 1.35, 0.95], 0.026, MARCO)), ...[1, -1].map((x) => cil([x * 0.4, 1.35, 0.95], [x * 0.4, 0.03, 0.95], 0.026, MARCO)), caja(o, [0.3, 0.02, 0.2], MARCO, -45, 0.012), cil(S(S(o, K(n, 0.09)), [-0.55, 0, 0]), S(S(o, K(n, 0.09)), [0.55, 0, 0]), 0.022, ACERO), ...[1, -1].flatMap((x) => [disco(S(S(o, K(n, 0.09)), [x * 0.48, 0, 0]), 0.2, 0.05, ROJO), disco(S(S(o, K(n, 0.09)), [x * 0.53, 0, 0]), 0.16, 0.04, AMAR)])]; } },
  hack: { v: 60, q: (t) => ({ p: M([0, 1.03, 0.02], [0, 0.68, 0.222], t), g: -30, cab: 12, pi: { a: [0.17, 0.235, 0.41], polo: [0.35, 0.3, 1], pie: [0.25, 0.35, 1] }, br: { pecho: [0.2, 1.5, 0.13], polo: [0.6, -1, 0.3] } }),
    eq: (s) => { const e = N([0, 0.866, -0.5]), n = [0, -0.5, -0.866], b = S(s.pel, K(n, 0.135)), h = s.enPecho([0, 1.5, -0.05]); return [caja(S(b, K(e, 0.25)), [0.18, 0.42, 0.035], COJIN, -30, 0.03), ...[1, -1].map((x) => caja(S(h, [x * 0.13, 0.03, 0.05]), [0.045, 0.045, 0.11], COJIN, 60, 0.035)), ...[1, -1].map((x) => cil([x * 0.3, 0.05, 0.42], [x * 0.3, 1.95, -0.68], 0.026, MARCO)), cil([-0.3, 1.95, -0.68], [0.3, 1.95, -0.68], 0.026, MARCO), ...[1, -1].map((x) => cil([x * 0.3, 1.95, -0.68], [x * 0.3, 0.03, -0.8], 0.026, MARCO)), caja([0, 0.14, 0.47], [0.33, 0.02, 0.24], MARCO, -20, 0.012), caja([0, 0.03, -0.1], [0.32, 0.025, 0.75], MARCO, 0, 0.012), ...[1, -1].flatMap((x) => { const o = S(S(b, K(e, 0.45)), [x * 0.42, 0, 0]); return [cil(S(o, [-x * 0.12, 0, 0]), S(o, [x * 0.12, 0, 0]), 0.022, ACERO), disco(o, 0.2, 0.05, ROJO), disco(S(o, [x * 0.05, 0, 0]), 0.16, 0.04, AMAR)]; })]; } },
  extension: { v: 52, q: (t) => sentado({ p: [0, 0.68, 0], g: -8, cab: 6, pi: { u: [0.05, 0.02, 1], f: G([0, -1, -0.12], [0, -0.03, 1], t), polo: [0, 1, 0] }, br: { m: [0.27, 0.62, 0.05], polo: [0.6, 0.1, -1] } }), eq: (s) => { const p = medio(s.lados[0].to, s.lados[1].to), ro = medio(s.lados[0].ro, s.lados[1].ro), f = N(R(p, ro)), n = X([1, 0, 0], f); const r = S(p, K(n, -0.075)); return [...asiento(0.58, 0.12, 0.55), cil(S(r, [-0.24, 0, 0]), S(r, [0.24, 0, 0]), 0.045, COJIN), cil(S(ro, [0.25, 0, 0]), S(r, [0.25, 0, 0]), 0.02, ACERO), cil(S(ro, [0.25, 0, 0]), [0.25, 0.5, 0.05], 0.024, MARCO), ...[1, -1].map((x) => cil([x * 0.27, 0.62, -0.08], [x * 0.27, 0.62, 0.14], 0.016, ACERO))]; } },
  femoral: { v: 58, q: (t) => ({ p: [0, 0.68, 0.0], g: 90, cab: -20, pi: { u: [0.02, -0.02, -1], f: G([0, -0.06, -1], [0, 1, 0.1], t), polo: [0, -1, 0] }, br: { m: [0.2, 0.4, 0.62], polo: [1, -0.3, -0.2] } }), eq: (s) => { const p = medio(s.lados[0].to, s.lados[1].to), ro = medio(s.lados[0].ro, s.lados[1].ro), f = N(R(p, ro)), n = X([1, 0, 0], f), r = S(p, K(n, -0.08)); return [caja([0, 0.535, 0.12], [0.17, 0.035, 0.46], COJIN, 0, 0.025), cil([0, 0.5, 0.35], [0, 0.03, 0.35], 0.03, MARCO), cil([0, 0.5, -0.2], [0, 0.03, -0.2], 0.03, MARCO), caja([0, 0.02, 0.08], [0.06, 0.02, 0.5], MARCO, 0, 0.012), cil(S(r, [-0.24, 0, 0]), S(r, [0.24, 0, 0]), 0.045, COJIN), cil(S(ro, [0.25, -0.03, 0]), S(r, [0.25, 0, 0]), 0.02, ACERO), cil(S(ro, [0.25, -0.03, 0]), [0.25, 0.44, -0.2], 0.022, MARCO), cil([-0.26, 0.4, 0.62], [0.26, 0.4, 0.62], 0.016, ACERO), cil([0, 0.5, 0.45], [0, 0.4, 0.62], 0.02, MARCO)]; } },
  hipthrust: { v: 62, q: (t) => { const g = mix(-52, -88, t), u = giroX(g)[1], h = [0, 0.535, -0.36]; return { p: R(h, K(u, 0.43)), g, cab: mix(30, 34, t), pi: { a: [0.18, 0.085, 0.56], polo: [0.25, 1, 0.3] }, br: { pelvis: [0.36, 0.97, 0.155], polo: [1, 0, -0.3] } }; }, eq: (s) => [...banco(-0.6, 0.0).map((e) => (e.k ? { ...e, m: [e.m[2] + 0.12, e.m[1], 0.16], o: [0, e.o[1], -0.42] } : e)).filter((e, i) => i < 1), ...[1, -1].map((x) => cil([x * 0.3, 0.36, -0.42], [x * 0.3, 0.03, -0.42], 0.028, MARCO)), ...barra(s.enPelvis([0, 0.97, 0.155]))] },
  gemelos: { v: 128, q: (t) => talones(t, { br: COLGANDO }), eq: (s) => [escalon(), ...manos(s).flatMap((m) => mancuerna(m, [0, 0, 1]))] },
  "gemelos-smith": { v: 130, q: (t) => talones(t, { cab: -4, br: { pecho: [0.37, 1.475, -0.088], polo: [0.25, -1, -0.45] } }), eq: (s) => { const o = enTrapecio(s); return [escalon(), ...barra(o), ...[1, -1].flatMap((x) => [cil([x * 0.6, 0, o[2]], [x * 0.6, 2.15, o[2]], 0.022, ACERO), caja([x * 0.6, 0.03, o[2]], [0.06, 0.03, 0.4], MARCO, 0, 0.012), caja([x * 0.6, o[1], o[2]], [0.035, 0.05, 0.035], MARCO, 0, 0.01)]), cil([-0.6, 2.15, o[2]], [0.6, 2.15, o[2]], 0.026, MARCO)]; } },
  crunch: { v: 62, q: (t) => ({ p: [0, 0.1, 0.1], g: -90, esp: mix(4, 46, t), cab: mix(6, 14, t), pi: { a: [0.14, 0.085, 0.56], polo: [0.1, 1, 0.2] }, br: { cabeza: [0.13, 1.7, -0.04], polo: [1, 0, 0.3] } }), eq: () => [caja([0, 0.006, 0], [0.36, 0.006, 0.95], COJIN, 0, 0.006)] },
  plancha: { v: 62, q: (t) => ({ p: [0, 0.285 + Math.sin(t * Math.PI) * 0.008, 0], g: 85, cab: -8, pi: { a: [0.09, 0.13, -0.86], pie: [0.02, -1, 0.35], polo: [0, -1, 0.1] }, br: { u: [0.02, -1, 0.05], f: [-0.2, -0.03, 1], polo: [0, 0, -1] } }), eq: () => [caja([0, 0.006, -0.15], [0.36, 0.006, 1.0], COJIN, 0, 0.006)] },
  colgado: { v: 52, q: (t) => ({ p: [0, 1.17, -0.02 - t * 0.06], g: mix(0, -14, t), cab: mix(0, 12, t), pi: { u: G([0.03, -1, 0.02], [0.05, 0.12, 1], t), f: G([0, -1, -0.03], [0.02, -0.12, 1], t), polo: [0, 0.3, 1] }, br: { m: [0.26, 2.2, 0], polo: [1, 0, 0.3] } }), eq: () => marcoDominadas(2.2) },
  fondos: { v: 132, q: (t) => ({ p: M([0, 1.23, -0.02], [0, 1.0, -0.1], t), g: mix(4, 26, t), cab: mix(0, -14, t), pi: { u: [0.02, -1, 0.05], f: [0, -0.45, -1], polo: [0, 0, 1] }, br: { m: [0.3, 1.1, 0.02], polo: [0.35, 0.2, -1] } }), eq: () => [1, -1].flatMap((x) => [cil([x * 0.3, 1.1, -0.32], [x * 0.3, 1.1, 0.32], 0.02, ACERO), cil([x * 0.3, 1.09, -0.3], [x * 0.34, 0.03, -0.3], 0.028, MARCO), caja([x * 0.34, 0.025, -0.1], [0.04, 0.025, 0.45], MARCO, 0, 0.012), cil([x * 0.3, 1.09, 0.3], [x * 0.34, 0.03, 0.3], 0.028, MARCO)]) },
  flexion: { v: 40, q: (t) => { const y = mix(0.66, 0.24, t), a = Math.asin((y - 0.14) / 1.31), e = [0, Math.sin(a), Math.cos(a)], pie = [0, 0.14, -0.86]; return { p: S(pie, K(e, 0.875)), g: 90 - (a * 180) / Math.PI, cab: -10, pi: { a: [0.09, 0.14, -0.86], pie: [0.02, -1, 0.3], polo: [0, -1, 0.1] }, br: { m: [0.29, 0.06, 0.4], polo: [0.8, 0.3, -1] } }; }, eq: () => [] },
  correr: { v: 62, ciclo: 720, q: (t) => { const a = t * Math.PI * 2, s = Math.sin(a), l = (f) => { const m = Math.sin(f) * 0.62 + 0.12, d = 0.18 + Math.max(0, Math.cos(f)) * 1.35, k = m - d; return { u: [0.02, -Math.cos(m), Math.sin(m)], f: [0, -Math.cos(k), Math.sin(k)], polo: [0, 0, 1] }; }, b = (k) => ({ u: [0.16, -1, k * 0.7], f: [-0.1, 0.05 + k * 0.45, 1] }); return { p: [0, 0.965 + Math.abs(Math.cos(a)) * 0.035 + 0.13, 0], g: 7, cab: -5, br: b(-s), br2: b(s), pi: l(a), pi2: l(a + Math.PI) }; }, eq: () => [caja([0, 0.075, 0.05], [0.3, 0.05, 0.85], COJIN, 0, 0.03), ...[1, -1].flatMap((x) => [caja([x * 0.33, 0.07, 0.05], [0.04, 0.06, 0.88], MARCO, 0, 0.02), cil([x * 0.34, 0.1, 0.78], [x * 0.34, 1.2, 0.86], 0.028, MARCO), cil([x * 0.34, 1.12, 0.86], [x * 0.34, 1.1, 0.42], 0.018, ACERO)]), caja([0, 1.24, 0.86], [0.36, 0.13, 0.03], MARCO, -25, 0.02)] },
  bici: { v: 60, ciclo: 1100, q: (t) => { const a = -t * Math.PI * 2, c = [0, 0.42, 0.2], f = (o) => ({ a: [0.12, c[1] + Math.sin(a + o) * 0.165 + 0.08, c[2] + Math.cos(a + o) * 0.165 - 0.05], polo: [0.05, 0.4, 1] }); return { p: [0, 1.09, -0.16], g: 34, cab: -24, pi: f(0), pi2: f(Math.PI), br: { m: [0.2, 1.12, 0.47], polo: [0.7, -0.6, -0.5] } }; },
    eq: (s, t) => { const a = -t * Math.PI * 2, c = [0, 0.42, 0.2], p = (o, x) => [x, c[1] + Math.sin(a + o) * 0.165, c[2] + Math.cos(a + o) * 0.165]; return [caja([0, 0.965, -0.2], [0.09, 0.03, 0.14], COJIN, 0, 0.028), cil([0, 0.95, -0.2], [0, 0.4, 0.12], 0.03, MARCO), cil([0, 0.4, 0.12], [0, 1.08, 0.42], 0.03, MARCO), cil([-0.22, 1.12, 0.47], [0.22, 1.12, 0.47], 0.017, ACERO), disco([0, 0.38, 0.58], 0.24, 0.05, ROJO), disco([0, 0.38, 0.58], 0.09, 0.07, ACERO), cil([0, 0.4, 0.12], [0, 0.38, 0.58], 0.026, MARCO), caja([0, 0.025, 0.62], [0.24, 0.025, 0.04], MARCO, 0, 0.012), caja([0, 0.025, -0.3], [0.24, 0.025, 0.04], MARCO, 0, 0.012), cil([0, 0.4, 0.12], [0, 0.04, -0.3], 0.026, MARCO), cil([0, 0.36, 0.58], [0, 0.04, 0.62], 0.024, MARCO), cil(S(c, [0.06, 0, 0]), p(0, 0.06), 0.014, ACERO), cil(S(c, [-0.06, 0, 0]), p(Math.PI, -0.06), 0.014, ACERO), cil(p(0, 0.06), p(0, 0.17), 0.018, COJIN), cil(p(Math.PI, -0.06), p(Math.PI, -0.17), 0.018, COJIN), cil([-0.06, c[1], c[2]], [0.06, c[1], c[2]], 0.03, ACERO)]; } },
  jalon: { v: 148, q: (t) => sentado({ g: mix(2, -14, t), cab: mix(-6, 4, t), pi: SENTADO(0.085, 0.4), br: { m: M([0.4, 1.56, 0.08], [0.37, 1.13, 0.1], t), polo: [0.6, -1, -0.25] } }), eq: (s) => { const [i, d] = manos(s); return [...asiento(0.485, 0.05), ...torre(0.75, 2.35), caja([0, 2.32, 0.42], [0.04, 0.035, 0.36], MARCO, 0, 0.012), cil(d, i, 0.015, ACERO), cil(i, S(i, [0.12, -0.06, 0]), 0.015, ACERO), cil(d, S(d, [-0.12, -0.06, 0]), 0.015, ACERO), cable(centro(s), [0, 2.3, 0.1]), cil([-0.26, 0.76, 0.3], [0.26, 0.76, 0.3], 0.05, COJIN), cil([0, 0.76, 0.3], [0, 0.66, 0.7], 0.022, MARCO)]; } },
  dominada: { v: 155, q: (t) => ({ p: M([0, 1.13, 0], [0, 1.5, -0.07], t), g: mix(0, -12, t), cab: mix(-4, -4, t), pi: { u: [0.02, -1, 0.12], f: [-0.04, -1, -0.55], polo: [0, 0, 1] }, br: { m: [0.36, 2.15, 0], polo: [0.8, -1, -0.1] } }), eq: () => marcoDominadas(2.15) },
  militar: { v: 32, q: (t) => parado(t, { g: -2, br: { m: M([0.27, 1.45, 0.13], [0.27, 2.06, -0.01], t), polo: [0.35, -1, 0.35] } }), eq: (s) => barra(centro(s)) },
  "press-hombro": { v: 35, q: (t) => sentado({ g: -8, cab: 6, br: { m: M([0.42, 1.2, 0.0], [0.16, 1.66, -0.05], t), polo: [1, -0.8, 0.1] } }), eq: (s) => [...asiento(0.485, 0.05, 0.62), ...manos(s).flatMap((m) => mancuerna(m))] },
  lateral: { v: 22, q: (t) => parado(t, { g: 4, br: { u: G([0.16, -1, 0.04], [1, -0.02, 0.14], t), f: G([0.06, -1, 0.16], [1, -0.08, 0.32], t), polo: [0.1, 0.3, -1] } }), eq: (s) => s.lados.flatMap((l) => mancuerna(l.m, X(l.d2, N(X(l.d2, [0, 0, 1]))))) },
  encoger: { v: 160, q: (t) => parado(t, { encoge: mix(-0.012, 0.05, t), cab: 3, br: { u: [0.13, -1, 0], f: [0.05, -1, 0.06] } }), eq: (s) => manos(s).flatMap((m) => mancuerna(m, [0, 0, 1])) },
  pecdeck: { v: 30, q: (t) => sentado({ br: { u: G([1, -0.06, -0.05], [0.12, -0.04, 1], t), f: G([0.75, 0.02, 0.6], [-0.62, 0.02, 0.8], t), polo: [1, 0, -0.3] } }), eq: (s) => [...asiento(0.485, 0.05, 0.62), caja([0, 1.0, -0.42], [0.05, 0.98, 0.05], MARCO, 0, 0.015), ...s.lados.flatMap((l, i) => { const x = i ? -1 : 1, e = [x * 0.2, 1.9, -0.3], a = S(l.m, [0, 0.12, 0]), r = [a[0], 1.9, a[2]]; return [cil(S(l.m, [0, -0.09, 0]), a, 0.02, ACERO), cil(a, r, 0.02, MARCO), cil(e, r, 0.024, MARCO)]; }), cil([-0.2, 1.9, -0.3], [0.2, 1.9, -0.3], 0.03, MARCO)] },
  inverso: { v: 150, q: (t) => sentado({ g: 4, br: { u: G([0.05, -0.02, 1], [1, -0.02, -0.15], t), f: G([0.0, 0.02, 1], [1, 0.02, 0.05], t), polo: [1, -0.2, -0.4] } }), eq: (s) => [...asiento(0.485, 0.0), caja([0, 1.02, 0.22], [0.13, 0.22, 0.035], COJIN, 4, 0.03), caja([0, 0.98, 0.5], [0.05, 0.98, 0.05], MARCO, 0, 0.015), cil([0, 1.0, 0.25], [0, 1.0, 0.5], 0.025, MARCO), ...s.lados.flatMap((l, i) => { const x = i ? -1 : 1, e = [x * 0.12, 1.92, 0.42], r = [l.m[0], 1.92, l.m[2]]; return [cil(S(l.m, [0, -0.08, 0]), S(l.m, [0, 0.1, 0]), 0.018, ACERO), cil(S(l.m, [0, 0.1, 0]), r, 0.018, MARCO), cil(e, r, 0.024, MARCO)]; })] },
  cruce: { v: 24, q: (t) => ({ p: [0, 0.945, 0], g: 12, cab: -6, pi: { a: [0.12, 0.085, 0.22] }, pi2: { a: [0.12, 0.1, -0.26], pie: [0.12, -0.3, 1] }, br: { u: G([1, 0.05, 0.05], [0.35, -0.72, 0.62], t), f: G([0.85, 0.3, 0.45], [-0.72, -0.5, 0.5], t), polo: [0.9, 0.2, -0.6] } }), eq: (s) => [...[1, -1].flatMap((x) => torre(-0.15, 2.3, x * 1.2)), cil([-1.2, 2.3, -0.15], [1.2, 2.3, -0.15], 0.03, MARCO), ...s.lados.flatMap((l, i) => [cable(l.m, [(i ? -1 : 1) * 1.14, 2.1, -0.12]), cil(S(l.m, [0, -0.05, -0.03]), S(l.m, [0, 0.05, 0.03]), 0.016, ACERO)])] },
  "press-maquina": { v: 52, q: (t) => sentado({ br: { m: M([0.32, 1.0, 0.13], [0.25, 1.03, 0.55], t), polo: [1, -0.35, -0.3] } }), eq: (s) => [...asiento(0.485, 0.05, 0.62), caja([0, 0.9, -0.45], [0.05, 0.88, 0.05], MARCO, 0, 0.015), ...s.lados.flatMap((l, i) => { const x = i ? -1 : 1, e = [x * 0.4, 1.75, -0.35], q = S(l.m, [x * 0.12, 0.02, 0]); return [cil(S(l.m, [-x * 0.05, 0, 0]), q, 0.017, ACERO), cil(q, e, 0.022, MARCO), cil(e, [0, 1.75, -0.45], 0.026, MARCO), disco([x * 0.52, 1.5, -0.24], 0.17, 0.045, ROJO), cil([x * 0.4, 1.5, -0.24], [x * 0.56, 1.5, -0.24], 0.02, ACERO)]; })] },
  "remo-maquina": { v: 125, q: (t) => sentado({ g: 5, br: { m: M([0.2, 1.02, 0.6], [0.24, 0.95, 0.16], t), polo: [0.55, -0.6, -1] } }), eq: (s) => [...asiento(0.485, 0.0), caja([0, 0.99, 0.205], [0.12, 0.19, 0.035], COJIN, 4, 0.03), cil([0, 0.95, 0.23], [0, 0.6, 0.62], 0.028, MARCO), caja([0, 0.6, 0.9], [0.05, 0.58, 0.05], MARCO, 0, 0.015), cil([0, 0.6, 0.62], [0, 0.6, 0.9], 0.028, MARCO), caja([0, 0.03, 0.5], [0.05, 0.025, 0.5], MARCO, 0, 0.012), caja([0, 0.03, 0.9], [0.3, 0.025, 0.05], MARCO, 0, 0.012), ...s.lados.flatMap((l, i) => { const x = i ? -1 : 1, e = [x * 0.32, 0.3, 0.9]; return [cil(S(l.m, [0, -0.06, 0]), S(l.m, [0, 0.06, 0]), 0.017, ACERO), cil(l.m, S(l.m, [x * 0.08, 0, 0.04]), 0.017, ACERO), cil(S(l.m, [x * 0.08, 0, 0.04]), e, 0.022, MARCO), cil(e, [0, 0.3, 0.9], 0.026, MARCO), disco([x * 0.46, 0.55, 0.92], 0.17, 0.045, ROJO), cil([x * 0.3, 0.55, 0.92], [x * 0.5, 0.55, 0.92], 0.02, ACERO)]; })] },
  pulover: { v: 128, q: (t) => ({ p: [0, 0.95, -0.12], g: mix(26, 12, t), cab: -10, pi: { a: [0.13, 0.085, -0.04] }, br: { u: G([0.02, 0.35, 1], [0.1, -1, 0.12], t), f: G([-0.02, 0.35, 1], [0.0, -1, 0.3], t), polo: [0.6, 0.5, -0.5] } }), eq: (s) => [...torre(1.25, 2.3), ...agarre(s, 0.12), cable(centro(s), [0, 2.15, 1.2])] },
  abductor: { v: 24, q: (t) => piernasAbiertas(t), eq: (s) => rodilleras(s, 1) },
  aductor: { v: 24, q: (t) => piernasAbiertas(1 - t), eq: (s) => rodilleras(s, -1) },
  cuerpo: { v: 18, q: () => ({ p: [0, 0.957, 0], g: 0, pi: { a: [0.14, 0.085, 0] }, br: { u: [0.52, -1, 0], f: [0.34, -1, 0.14] } }), eq: () => [] },
};
function mueve(e, d) { return e.k ? { ...e, o: S(e.o, d) } : { ...e, a: S(e.a, d), b: S(e.b, d) }; }
function talones(t, o) { const pie = N([0.08, mix(0.22, -0.95, t), 1]), to = S(K(pie, -0.135), [0.115, 0.195, 0.155]); return { p: [0, to[1] + 0.872, to[2] + 0.02], g: 1, pi: { a: to, pie }, ...o }; }
const escalon = () => caja([0, 0.055, 0.22], [0.3, 0.055, 0.12], MARCO, 0, 0.02);
const marcoDominadas = (y) => [cil([-0.68, y, 0], [0.68, y, 0], 0.019, ACERO), ...[1, -1].flatMap((x) => [caja([x * 0.68, y / 2 + 0.03, 0], [0.045, y / 2 + 0.03, 0.045], MARCO, 0, 0.015), caja([x * 0.68, 0.025, 0], [0.06, 0.025, 0.42], MARCO, 0, 0.015)])];
const piernasAbiertas = (t) => sentado({ g: -8, cab: 4, pi: { u: G([0.06, 0, 1], [0.95, 0, 0.8], t), f: [0, -1, 0.05], polo: [0, 1, 0] }, br: { m: [0.27, 0.58, 0.02], polo: [0.8, 0.1, -1] } });
const rodilleras = (s, k) => [...asiento(0.485, 0.05, 0.62), ...s.lados.flatMap((l, i) => { const x = i ? -1 : 1, d = N(R(l.ro, l.cd)), n = K(N([d[2], 0, -d[0]]), x * k), c = S(l.ro, S(K(n, 0.085), K(d, -0.03))); return [cil(S(c, K(d, -0.09)), S(c, K(d, 0.07)), 0.05, COJIN), cil(S(c, K(n, 0.03)), S(c, [0, -0.2, 0]), 0.02, ACERO), cil(S(c, [0, -0.2, 0]), [x * 0.1, 0.34, 0.1], 0.022, MARCO)]; }), ...[1, -1].map((x) => cil([x * 0.27, 0.56, -0.08], [x * 0.27, 0.56, 0.12], 0.016, ACERO))];
