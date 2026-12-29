# python -I tools/intai-glb.py <berkas.glb> <keluaran.png> : daftar bagian + tampak samping/depan/atas/miring, tiap bagian satu warna
import json, struct, sys, io, numpy as np
from PIL import Image, ImageDraw
b = open(sys.argv[1], 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]
CT = {5126: 'f4', 5125: 'u4', 5123: 'u2', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = NC[a['type']]; t = np.dtype(CT[a['componentType']]); s = v.get('byteStride') or c * t.itemsize; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.ndarray((a['count'], c), t, B, o, (s, t.itemsize)).copy()
def lok(d):
    if 'matrix' in d: return np.array(d['matrix']).reshape(4, 4).T
    x, y, z, w = d.get('rotation', [0, 0, 0, 1]); M = np.eye(4); M[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(d.get('scale', [1, 1, 1])); M[:3, 3] = d.get('translation', [0, 0, 0]); return M
out = []
def jalan(i, M, nm):
    d = j['nodes'][i]; W = M @ lok(d)
    if 'mesh' in d:
        for p in j['meshes'][d['mesh']]['primitives']:
            P = acc(p['attributes']['POSITION']).astype('f8') @ W[:3, :3].T + W[:3, 3]; I = acc(p['indices']).reshape(-1, 3).astype(int) if 'indices' in p else np.arange(len(P)).reshape(-1, 3); out.append((nm + '/' + d.get('name', ''), j['materials'][p['material']]['name'] if 'material' in p else '-', P, I, 'TEXCOORD_0' in p['attributes']))
    for c in d.get('children', []): jalan(c, W, nm + '/' + d.get('name', ''))
for r in j['scenes'][j.get('scene', 0)]['nodes']: jalan(r, np.eye(4), '')
for m in j['materials']: print(m['name'], json.dumps(m.get('pbrMetallicRoughness', m.get('extensions')))[:200])
print('gambar', [(i.get('name'), i.get('mimeType')) for i in j.get('images', [])])
rng = np.random.default_rng(1); S = []; W = []
for k, (n, m, P, I, u) in enumerate(out):
    print(k, n[-60:], m, len(I), 'min', P.min(0).round(3), 'max', P.max(0).round(3), 'uv' if u else '')
    T = P[I]; ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); S.append((T, ar, k))
A = sum(s[1].sum() for s in S); Q = []
for T, ar, k in S:
    n = int(3e6 * ar.sum() / A) + 1; i = rng.choice(len(T), n, p=ar / ar.sum()); u = rng.random((n, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; e1 = T[i, 1] - T[i, 0]; e2 = T[i, 2] - T[i, 0]; N = np.cross(e1, e2); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12
    import colorsys; c = np.array(colorsys.hsv_to_rgb(k * .381966 % 1, .65 if k % 2 else .9, 1)); Q.append(np.hstack([T[i, 0] + e1 * u[:, :1] + e2 * u[:, 1:], N, np.tile(c, (n, 1))]))
Q = np.vstack(Q); lo, hi = Q[:, :3].min(0), Q[:, :3].max(0); c = (lo + hi) / 2; s = 760 / (hi - lo).max(); im = np.zeros((1200, 1640, 3), 'u1')
a = .7; rot = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); e = .4; rot = np.array([[1, 0, 0], [0, np.cos(e), -np.sin(e)], [0, np.sin(e), np.cos(e)]]) @ rot
for (ox, oy), R in {(0, 0): np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]]), (820, 0): np.eye(3), (0, 600): np.array([[0, 0, 1], [1, 0, 0], [0, 1, 0]]), (820, 600): rot}.items():
    p = (Q[:, :3] - c) @ R.T * s; n = Q[:, 3:6] @ R.T; x = (p[:, 0] + 410).astype(int); y = (300 - p[:, 1]).astype(int); ok = (x >= 0) & (x < 820) & (y >= 0) & (y < 600); o = np.argsort(p[ok, 2]); sh = (.35 + .65 * np.abs(n[ok] @ np.array([.4, .6, .69])))[:, None]; im[oy + y[ok][o], ox + x[ok][o]] = (Q[ok, 6:] * sh * 255)[o]
Image.fromarray(im).save(sys.argv[2])
