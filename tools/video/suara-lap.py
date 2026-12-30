# lagu "Apex Precision" bar 92..121 (refrain jatuh tepat di garis start) + suara mobil asli dari game untuk satu putaran utuh
import sys, os, json, subprocess, wave, numpy as np
d = sys.argv[1]; SR = 48000; bar = 240 / 174; A = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./adegan-lap.cjs').ADEGAN.map(s=>[s.id,s.a,s.n])))"], cwd=os.path.dirname(os.path.abspath(__file__)))); NF = A[-1][1] + A[-1][2]; N = NF * SR // 60
w = wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/raw/musik/apex.wav')); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768; t = .088 + 92 * bar - .012 + np.arange(N) / SR; m = np.stack([np.interp(t * 44100, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1); e = np.zeros((N, 2))
for i, a, n in A:
    q = np.frombuffer(open(f'{d}/{i}.pcm', 'rb').read(), np.int16).reshape(-1, 2) / 32768; a = a * SR // 60; L = min(n * SR // 60, len(q), N - a); q = q[:L].copy(); r = np.sqrt((q ** 2).mean()) + 1e-6
    k = {'00': .015, '01': .015, '02': .03, '03': .16, '19': .06, '20': .03, '21': 0}.get(i, .1); q *= min(k / r, 6); f = min(480, L // 2); q[:f] *= np.linspace(0, 1, f)[:, None]; q[-f:] *= np.linspace(1, 0, f)[:, None]; e[a:a + L] += q
s0 = 331 * SR // 60; g = np.ones(N); g[:s0] = .85; g[s0:1821 * SR // 60] = .92; y = m * g[:, None] + np.tanh(e * 1.2) / 1.2; y[:480] *= np.linspace(0, 1, 480)[:, None]; y[-4800:] *= np.linspace(1, 0, 4800)[:, None]
# kenyaringan kira-kira -14 LUFS (BS.1770 sederhana) lalu pembatas lembut
F = np.fft.rfft(y, axis=0); fr = np.fft.rfftfreq(N, 1 / SR); W = np.clip((fr / 60) ** 2, 0, 1) * (1 + .58 * np.clip((fr - 900) / 1500, 0, 1)); p = np.fft.irfft(F * W[:, None], N, axis=0); lu = -.691 + 10 * np.log10((p ** 2).mean(0).sum()); y *= 10 ** ((-14 - lu) / 20)
pk = np.abs(y).max(1); P = 96; q = np.lib.stride_tricks.sliding_window_view(np.pad(pk, P), 2 * P + 1).max(1); gr = np.minimum(1, .84 / np.maximum(q, 1e-6)); gr = np.convolve(np.pad(gr, P, mode='edge'), np.hanning(2 * P + 1) / np.hanning(2 * P + 1).sum(), 'valid'); y = np.clip(y * gr[:, None], -.89, .89)
print('lagu %.1f LUFS, puncak %.2f, pembatas paling dalam %.1f dB' % (lu, np.abs(y).max(), 20 * np.log10(gr.min()))); o = wave.open(d + '/campur.wav', 'wb'); o.setparams((2, 2, SR, 0, 'NONE', '')); o.writeframes((y * 32767).astype(np.int16).tobytes()); o.close()
