# python tools/olah-musik.py : assets/raw/musik/Apex_Precision.mp3 (Gemini) -> assets/musik/apex.m4a, siap diputar berulang tanpa jeda.
# Susunan hasil: [hening .15][intro 16 bar = menu][64 bar = balapan][ekor = salinan awal balapan]. Angka cetakan dipakai di js/musik.js
import subprocess, wave, os, numpy as np
FF = os.path.expanduser('~') + '/Projects/remotion-studio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'; os.makedirs('assets/musik', exist_ok=True); W = 'assets/raw/musik/apex.wav'; H = 'assets/raw/musik/apex-olah.wav'; SR = 44100
subprocess.run([FF, '-v', 'error', '-y', '-i', 'assets/raw/musik/Apex_Precision.mp3', '-ac', '2', '-ar', str(SR), '-c:a', 'pcm_s16le', W], check=True); w = wave.open(W); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(float) / 32768
bar = 240 / 174; drop = .088 + 16 * bar; S = drop - .11; E = S + 64 * bar; P = .15; s, e = round(S * SR), round(E * SR)
def redup(y, i, n=220):   # celah 5 ms sampai nol tepat di titik sambung: tidak terdengar, tidak ada bunyi klik
    k = np.abs(np.linspace(-1, 1, 2 * n + 1))[:, None]; y[i - n:i + n + 1] *= np.sin(k * np.pi / 2)
redup(x, s); redup(x, e); y = np.concatenate([np.zeros((round(P * SR), 2)), x[:e], x[s:s + SR // 2]]) * .89
v = wave.open(H, 'wb'); v.setparams((2, 2, SR, 0, 'NONE', '')); v.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); v.close()
subprocess.run([FF, '-v', 'error', '-y', '-i', H, '-c:a', 'libfdk_aac', '-b:a', '112k', '-movflags', '+faststart', '-f', 'mp4', 'assets/musik/apex.m4a'], check=True)
print('menu %.4f-%.4f drop %.4f balapan %.4f-%.4f' % (P + S - 16 * bar, P + S, P + drop, P + S, P + E), 'KB', os.path.getsize('assets/musik/apex.m4a') // 1024)
