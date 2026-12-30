"""Genera los dos cuerpos 3D (js/cuerpo.js y js/cuerpo-m.js) a partir de volúmenes propios unidos con mezcla suave.
Uso: python3 herramientas/cuerpo.py [h|m]   (necesita numpy y scikit-image). Sin argumento genera los dos."""
import base64, pathlib, subprocess, sys, numpy as np
from skimage.measure import marching_cubes

if len(sys.argv) < 2:
    for f in "hm": subprocess.run([sys.executable, __file__, f], check=True)
    sys.exit()
MUJER = sys.argv[1] == "m"
DX = -.022 if MUJER else 0.   # hombros más angostos; js/poses.js usa el mismo valor
HOM, CODO, MUN, MANO = (np.array([x + DX, y, z]) for x, y, z in ([.185, 1.42, -.01], [.475, 1.405, -.01], [.735, 1.392, -.01], [.80, 1.389, -.01]))
CAD, ROD, TOB, PUNTA = map(np.array, ([.095, .92, 0.], [.108, .50, .008], [.115, .085, -.01], [.128, .03, .15]))

def elip(P, c, r, giro=0.):
    q = P - np.array(c)
    if giro:
        s, k = np.sin(giro), np.cos(giro); x, y = q[..., 0] * k + q[..., 1] * s, -q[..., 0] * s + q[..., 1] * k
        q = np.stack([x, y, q[..., 2]], -1)
    r = np.array(r); a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / r**2, axis=-1)
    return a * (a - 1) / np.maximum(b, 1e-6)
def cono(P, a, b, r1, r2, ex=1., ez=1.):
    e = np.array([ex, 1, ez]); a, b = np.array(a, float), np.array(b, float); d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1); q = (P - a - t[..., None] * d) / e
    return np.linalg.norm(q, axis=-1) - (r1 + (r2 - r1) * t)
def une(ds, k):
    d = ds[0]
    for e in ds[1:]:
        h = np.clip(.5 + .5 * (e - d) / k, 0, 1); d = e * (1 - h) + d * h - k * h * (1 - h)
    return d

def torso(P):
    Q = P.copy(); Q[..., 0] = np.abs(Q[..., 0])
    d = une([elip(Q, (0, .955, -.005), (.15, .10, .10)), cono(Q, (0, 1.0, -.002), (0, 1.17, -.004), .118, .122, 1.06, .76),
             elip(Q, (0, 1.275, -.012), (.158, .19, .112)), elip(Q, (0, 1.405, -.02), (.185, .068, .082)),
             elip(Q, (.128, 1.27, -.05), (.052, .135, .058), -.12), cono(Q, (0, 1.535, -.03), (.145, 1.455, -.03), .042, .032)], .05)
    d = une([d, elip(Q, (.088, 1.362, .046), (.098, .074, .052), -.16)], .03)
    d = une([d] + [elip(Q, (.034, y, .070 + z), (.033, .032, .022)) for y, z in ((1.195, .005), (1.128, .004), (1.062, .002))], .02)
    d = une([d, elip(Q, (.040, 1.16, -.066), (.030, .17, .030)), elip(Q, (.085, 1.385, -.075), (.075, .06, .035), .3)], .02)   # erectores y escápula
    d = une([d, elip(Q, (.078, .925, -.062), (.086, .092, .078))], .03)
    d = une([d, cono(Q, (0, 1.44, -.02), (0, 1.58, .0), .058, .053)], .035)
    cab = une([elip(Q, (0, 1.68, .0), (.077, .094, .096)), elip(Q, (0, 1.622, .034), (.052, .054, .058))], .04)
    return une([d, cab], .022)
def brazo(P):
    u = lambda t, dy=0, dz=0: HOM + (CODO - HOM) * t + np.array([0, dy, dz])
    f = lambda t, dy=0, dz=0: CODO + (MUN - CODO) * t + np.array([0, dy, dz])
    d = une([cono(P, HOM, CODO, .044, .036), elip(P, HOM + np.array([.012, .004, 0]), (.073, .064, .064))], .03)
    d = une([d, elip(P, u(.60, .004, .021), (.092, .035, .031)), elip(P, u(.55, -.004, -.023), (.105, .037, .032))], .02)
    d = une([d, cono(P, CODO, MUN, .036, .026), elip(P, f(.27, .008, .004), (.092, .04, .037))], .03)
    return une([d, elip(P, MANO + np.array([.004, 0, .004]), (.05, .042, .034)), elip(P, MANO + np.array([-.006, .012, .034]), (.034, .018, .016))], .018)
def pierna(P):
    d = une([cono(P, CAD, ROD, .080, .050), elip(P, (.108, .735, .026), (.068, .175, .058)), elip(P, (.10, .70, -.03), (.06, .165, .052))], .03)
    d = une([d, elip(P, (.077, .565, .028), (.032, .055, .032)), elip(P, (.142, .60, .022), (.03, .075, .034)), elip(P, ROD + np.array([0, .004, .024]), (.034, .04, .03))], .022)
    d = une([d, cono(P, ROD, TOB, .046, .033), elip(P, (.103, .375, -.030), (.040, .105, .042)), elip(P, (.132, .385, -.026), (.036, .10, .038))], .028)
    pie = np.maximum(une([elip(P, (.122, .045, .06), (.05, .052, .135)), elip(P, (.116, .055, -.03), (.043, .06, .052))], .03), -P[..., 1])
    return une([d, pie], .02)
def torso_m(P):
    Q = P.copy(); Q[..., 0] = np.abs(Q[..., 0])
    d = une([elip(Q, (0, .950, -.006), (.155, .102, .099)), cono(Q, (0, 1.02, -.002), (0, 1.17, -.004), .110, .107, 1.06, .78),
             elip(Q, (0, 1.275, -.012), (.136, .18, .098)), elip(Q, (0, 1.402, -.02), (.160, .062, .072)),
             elip(Q, (.106, 1.28, -.045), (.045, .125, .050), -.12), cono(Q, (0, 1.530, -.026), (.124, 1.455, -.03), .039, .030)], .05)
    d = une([d, elip(Q, (.060, 1.330, .052), (.074, .066, .054), -.10), elip(Q, (.070, 1.385, .030), (.075, .055, .045), -.2)], .035)
    d = une([d] + [elip(Q, (.028, y, .056 + z), (.028, .032, .020)) for y, z in ((1.190, .004), (1.125, .004), (1.062, .004))], .025)
    d = une([d, elip(Q, (.034, 1.16, -.056), (.026, .17, .027)), elip(Q, (.075, 1.385, -.066), (.064, .055, .032), .3)], .022)
    d = une([d, elip(Q, (.080, .922, -.056), (.083, .092, .074))], .03)
    d = une([d, cono(Q, (0, 1.44, -.02), (0, 1.58, .0), .050, .047)], .035)
    cab = une([elip(Q, (0, 1.68, .0), (.073, .092, .092)), elip(Q, (0, 1.620, .034), (.045, .050, .054))], .04)
    corte = -(Q[..., 1] - 1.655 - .80 * (Q[..., 2] + .02)) * .78   # línea del cabello, igual que en el sombreador
    pelo = np.maximum(elip(Q, (0, 1.688, -.006), (.081, .098, .098)), corte)
    return une([d, une([cab, pelo], .008), elip(Q, (0, 1.782, -.060), (.040, .036, .040))], .016)
def brazo_m(P):
    u = lambda t, dy=0, dz=0: HOM + (CODO - HOM) * t + np.array([0, dy, dz])
    f = lambda t, dy=0, dz=0: CODO + (MUN - CODO) * t + np.array([0, dy, dz])
    d = une([cono(P, HOM, CODO, .038, .030), elip(P, HOM + np.array([.010, .003, 0]), (.062, .054, .054))], .03)
    d = une([d, elip(P, u(.60, .003, .016), (.088, .029, .026)), elip(P, u(.55, -.003, -.018), (.100, .031, .027))], .02)
    d = une([d, cono(P, CODO, MUN, .030, .0215), elip(P, f(.27, .006, .003), (.088, .033, .031))], .03)
    return une([d, elip(P, MANO + np.array([.002, 0, .004]), (.047, .037, .031)), elip(P, MANO + np.array([-.006, .011, .031]), (.032, .016, .014))], .018)
def pierna_m(P):
    d = une([cono(P, CAD, ROD, .080, .046), elip(P, (.108, .740, .022), (.067, .170, .055)), elip(P, (.100, .71, -.03), (.061, .165, .054))], .03)
    d = une([d, elip(P, (.080, .565, .025), (.029, .055, .028)), elip(P, (.138, .60, .019), (.028, .075, .031)), elip(P, ROD + np.array([0, .004, .021]), (.031, .038, .027))], .022)
    d = une([d, cono(P, ROD, TOB, .042, .029), elip(P, (.104, .375, -.028), (.036, .100, .038)), elip(P, (.129, .385, -.024), (.033, .095, .034))], .028)
    pie = np.maximum(une([elip(P, (.121, .043, .052), (.045, .049, .122)), elip(P, (.116, .053, -.028), (.039, .056, .048))], .03), -P[..., 1])
    return une([d, pie], .02)
if MUJER: torso, brazo, pierna = torso_m, brazo_m, pierna_m
def escena(P):
    D = P.copy(); D[..., 0] = np.abs(D[..., 0])
    dt, db, dl = torso(P), brazo(D), pierna(D)
    d = une([une([dt, db], .034), dl], .035)
    y = P[..., 1]; r = np.clip((y - .655) / .012, 0, 1) * np.clip((1.03 - y) / .02, 0, 1)   # short con un poco de volumen
    if MUJER:   # short ajustado y playera, con apenas volumen
        r = np.clip((y - .600) / .010, 0, 1) * np.clip((1.055 - y) / .014, 0, 1); return d - .003 * r * (np.abs(P[..., 0]) < .3), dt, db, dl
    return d - .007 * r * (np.abs(P[..., 0]) < .3), dt, db, dl

paso = .0146
ejes = [np.arange(-.90, .90 + paso, paso), np.arange(-.03, 1.83, paso), np.arange(-.21, .27, paso)]
V = np.concatenate([escena(np.stack(np.meshgrid(ejes[0][i:i+20], ejes[1], ejes[2], indexing="ij"), -1))[0] for i in range(0, len(ejes[0]), 20)])
v, caras, _, _ = marching_cubes(V, 0., spacing=(paso,) * 3)
v += np.array([e[0] for e in ejes])
def grad(p, h=.0035):
    g = np.stack([escena(p + h * np.eye(3)[i])[0] - escena(p - h * np.eye(3)[i])[0] for i in range(3)], -1); return g / np.linalg.norm(g, axis=-1, keepdims=True)
for _ in range(3): v -= grad(v) * escena(v)[0][:, None]
# relajación tangencial: triángulos más parejos
E = np.concatenate([caras[:, [0, 1]], caras[:, [1, 2]], caras[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]])
for _ in range(4):
    s = np.zeros_like(v); c = np.zeros(len(v)); np.add.at(s, E[:, 0], v[E[:, 1]]); np.add.at(c, E[:, 0], 1)
    n = grad(v); m = s / c[:, None] - v; v += .5 * (m - n * (m * n).sum(-1, keepdims=True)); v -= grad(v) * escena(v)[0][:, None]
N = grad(v)
t = v[caras]; cr = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
if ((cr * N[caras].mean(1)).sum(-1)).mean() < 0: caras = caras[:, ::-1]

# --- Pesos por hueso ---
PEL, ABD, PEC, CUE, CAB, CLA, HSW, BRA, ANT, MAN = range(10); lado = lambda i, s: np.where(s, i, i + 5)
MUS, ESP, PIE = 15, 16, 17
ss = lambda x, a, b: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / (b - a), 0, 1))
_, dt, db, dl = escena(v); izq = v[:, 0] > 0; ax = np.abs(v[:, 0]); y = v[:, 1]
W = np.zeros((len(v), 21)); I = np.arange(len(v))
gt, gb, gl = np.exp(-np.maximum(dt, 0) / .016), np.exp(-np.maximum(db, 0) / .016), np.exp(-np.maximum(dl, 0) / .022)
gb *= ss(ax, .125 + DX, .215 + DX); gl *= 1 - ss(y, .86, 1.0); gt *= 1 - ss(ax, .20 + DX, .27 + DX) ; gt *= np.where(y < 1.1, ss(y, .80, .93), 1)
g = gt + gb + gl + 1e-9; gt, gb, gl = gt / g, gb / g, gl / g
a1, a2, a3, a4 = ss(y, .97, 1.09), ss(y, 1.14, 1.27), ss(y, 1.47, 1.55), ss(y, 1.55, 1.62)
for b, w in ((PEL, 1 - a1), (ABD, a1 * (1 - a2)), (PEC, a2 * (1 - a3)), (CUE, a3 * (1 - a4)), (CAB, a4)): W[:, b] += gt * w
c = gt * ss(ax, .05, .17) * ss(y, 1.30, 1.42) * (1 - a3) * .75; W[:, PEC] -= np.minimum(c, W[:, PEC]); W[I, lado(CLA, izq)] += c
x = ax; e1, e2, e3 = ss(x, HOM[0] + .02, HOM[0] + .22), ss(x, CODO[0] - .032, CODO[0] + .032), ss(x, MUN[0] - .02, MUN[0] + .02)
for b, w in ((HSW, 1 - e1), (BRA, e1 * (1 - e2)), (ANT, e2 * (1 - e3)), (MAN, e3)): W[I, lado(b, izq)] += gb * w
k1, k2 = 1 - ss(y, ROD[1] - .045, ROD[1] + .045), 1 - ss(y, .075, .125)
for b, w in ((MUS, 1 - k1), (ESP, k1 * (1 - k2)), (PIE, k1 * k2)): W[I, np.where(izq, b, b + 3)] += gl * w
top = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, top, 1); w /= w.sum(1, keepdims=True)
q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)

buf = np.zeros(len(v), dtype=[("p", "<i2", 3), ("z", "<i2"), ("n", "i1", 4), ("j", "u1", 4), ("w", "u1", 4)])
buf["p"] = np.round(v * 16000); buf["n"][:, :3] = np.round(N * 127); buf["j"] = top; buf["w"] = q
assert len(v) < 65536
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
sal = pathlib.Path(__file__).resolve().parent.parent / "js" / ("cuerpo-m.js" if MUJER else "cuerpo.js")
sal.write_text("// Generado por herramientas/cuerpo.py. No editar a mano.\n// Cada vértice: posición int16x3 + relleno, normal int8x4, huesos uint8x4, pesos uint8x4.\n"
  f"export const {"CUERPO_M" if MUJER else "CUERPO"} = {{ vertices: {len(v)}, escala: 16000,\n  v: \"{b64(buf)}\",\n  i: \"{b64(caras.astype('<u2'))}\" }};\n")
print(len(v), "vértices", len(caras), "caras", sal.stat().st_size // 1024, "KB")
