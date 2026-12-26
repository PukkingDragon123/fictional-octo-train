"""Cutting recorded sounds into game samples: decode, clean, split into takes, trim, level, loop, encode.

Only edits recordings (gain, fades, filters, a noise gate, varispeed, a crossfade for loops); it never makes a sound.
Needs ffmpeg/ffprobe and numpy. Used by build.py; run with `python3 -I`-safe imports (build.py adds its own folder).
"""
import subprocess
import numpy as np

SR = 44100      # working rate
OUT = 22050     # the game's sample rate


def decode(path):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode()[-300:])
    return np.frombuffer(r.stdout, np.float32).copy()


def highpass(x, f):
    """zero-phase high-pass by FFT with a soft edge (rumble and handling noise)"""
    n = len(x); m = 1 << int(np.ceil(np.log2(n + SR // 4)))
    X = np.fft.rfft(x, m); fr = np.fft.rfftfreq(m, 1 / SR)
    X *= 1 / np.sqrt(1 + (f / np.maximum(fr, 1e-3)) ** 6)
    return np.fft.irfft(X, m)[:n].astype(np.float32)


def lowpass(x, f):
    n = len(x); m = 1 << int(np.ceil(np.log2(n + SR // 4)))
    X = np.fft.rfft(x, m); fr = np.fft.rfftfreq(m, 1 / SR)
    X *= 1 / np.sqrt(1 + (fr / f) ** 6)
    return np.fft.irfft(X, m)[:n].astype(np.float32)


def denoise(x, floor_db=-16, over=1.6, pct=12):
    """spectral gate against the recording's own quietest moments"""
    W, H = 1024, 256
    if len(x) < W * 6:
        return x
    w = np.hanning(W + 1)[:W].astype(np.float32)
    n = 1 + (len(x) + W) // H
    p = np.concatenate([np.zeros(W, np.float32), x, np.zeros(W * 2, np.float32)])
    out = np.zeros_like(p); norm = np.zeros_like(p)
    fr = np.lib.stride_tricks.sliding_window_view(p, W)[::H][:n]
    # digital silence (the paddings, a gated recording) says nothing about the noise
    e = (fr ** 2).mean(1); live = e > 1e-10
    if live.sum() < 12:
        return x
    thr = np.percentile(e[live], pct)
    N = np.zeros(W // 2 + 1); c = 0
    for i in np.flatnonzero(live & (e <= thr))[:4000]:
        N += np.abs(np.fft.rfft(fr[i] * w)) ** 2; c += 1
    N = N / max(1, c)
    fl = 10 ** (floor_db / 20); prev = None
    for i in range(n):
        X = np.fft.rfft(fr[i] * w); P = np.abs(X) ** 2
        g = np.sqrt(np.maximum(0, 1 - over ** 2 * N / np.maximum(P, 1e-14)))
        g = np.convolve(g, [.25, .5, .25], 'same')
        if prev is not None:
            g = np.maximum(g, prev * .72)      # let tails ring out
        prev = g
        y = np.fft.irfft(X * np.maximum(g, fl), W) * w
        out[i * H:i * H + W] += y; norm[i * H:i * H + W] += w * w
    out /= np.maximum(norm, 1e-3)
    return out[W:W + len(x)].astype(np.float32)


HOP = int(.004 * SR)


def env(x, win=.008):
    n = max(1, int(win * SR)); k = max(1, len(x) // HOP)
    c = np.concatenate([[0], np.cumsum(x.astype(np.float64) ** 2)])
    i = np.arange(k) * HOP; j = np.minimum(len(x), i + n)
    return np.sqrt((c[j] - c[i]) / np.maximum(1, j - i))


def db(v):
    return 20 * np.log10(np.maximum(v, 1e-7))


def takes(x, gap=.16, minlen=.02, maxlen=2.0, on=22, off=36):
    """split a recording into separate sounds: [(start, end, peak_db, over_noise_db)] in samples"""
    e = env(x); d = db(e)
    live = d[d > -90]
    if not len(live):
        return []
    noise = np.percentile(live, 15); top = np.percentile(live, 99.7)
    thr = max(noise + 9, top - on)
    act = d > thr; out = []; i = 0; G = int(gap * SR / HOP)
    while i < len(act):
        if not act[i]:
            i += 1; continue
        a = i; last = i
        while i < len(act) and i - last <= G:
            if act[i]:
                last = i
            i += 1
        b = last
        pk = d[a:b + 1].max()
        lo = max(noise + 4, pk - off)
        while a > 0 and d[a - 1] > max(lo, pk - 30) and (not out or a * HOP > out[-1][1]):
            a -= 1
        end = b
        lim = min(len(d) - 1, a + int(maxlen * SR / HOP))
        while end < lim and d[end] > lo:
            end += 1
        s, t = a * HOP, min(len(x), max((end + 1) * HOP, s_min(a, minlen)))
        if (b - a + 1) * HOP / SR >= .006:
            out.append((s, min(t, s + int(maxlen * SR)), float(pk), float(pk - noise)))
        i = max(i, end)
    return out


def s_min(a, minlen):
    return a * HOP + int(minlen * SR)


def loud(x):
    """loudness of a one-shot: its loudest 60 ms, ears' weighting roughly (high-passed at 150 Hz)"""
    y = highpass(x, 150) if len(x) > 2000 else x
    n = min(len(y), int(.06 * SR)); c = np.concatenate([[0], np.cumsum(y.astype(np.float64) ** 2)])
    return float(np.sqrt(((c[n:] - c[:-n]) / n).max()))


def trim_head(x, lead=.003, hd=.03):
    """start on the sound: under 20 ms before the first audible sample"""
    pk = np.abs(x).max()
    if pk < 1e-5:
        return x
    i = int(np.argmax(np.abs(x) > pk * hd))
    return x[max(0, i - int(lead * SR)):]


def finish(x, fade=.03, target=.24, peak=.9, hd=.03):
    x = trim_head(np.asarray(x, np.float32), hd=hd)
    n = len(x); f = min(int(fade * SR), n // 2); a = min(int(.0015 * SR), n // 8)
    x = x.copy()
    if a: x[:a] *= np.linspace(0, 1, a)
    if f: x[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
    g = min(target / max(loud(x), 1e-6), peak / max(np.abs(x).max(), 1e-6) * 1.6)
    x = x * g
    over = np.abs(x) > peak * .7                      # a soft knee on the last few dB instead of a clipped peak
    k = peak * .7; r = peak - k
    x[over] = np.sign(x[over]) * (k + r * np.tanh((np.abs(x[over]) - k) / r))
    return x.astype(np.float32)


def steady(x, secs):
    """start of the most even stretch of `secs` seconds"""
    L = int(secs * SR); st = SR // 10
    if len(x) <= L + st:
        return 0
    b = np.array([np.sqrt((x[i:i + st] ** 2).mean() + 1e-12) for i in range(0, len(x) - st, st)])
    b = db(b); m = L // st; best = (1e9, 0); med = np.median(b)
    for i in range(0, len(b) - m):
        w = b[i:i + m]; s = w.std() + abs(w[:5].mean() - w[-5:].mean()) * .5 + (w.max() - w.min()) * .12 + max(0, med - w.mean()) * .4
        if s < best[0]: best = (s, i * st)
    return best[1]


def loop(x, secs=6.0, xf=.35, at=None, target=.13, peak=.85):
    n = int(secs * SR); f = int(xf * SR)
    if n + f > len(x):
        n = len(x) - f - 1
    s = int(at * SR) if at is not None else steady(x, (n + f) / SR)
    y = x[s:s + n + f].copy()
    # equal-power blend of the tail into the head: the end runs straight into the start
    w = np.linspace(0, np.pi / 2, f)
    o = y[:n].copy(); o[:f] = y[:f] * np.sin(w) + y[n:n + f] * np.cos(w)
    r = np.sqrt((o ** 2).mean())
    o *= min(target / max(r, 1e-6), 3.2 * peak / max(np.abs(o).max(), 1e-6))
    k = peak * .7; q = peak - k; ov = np.abs(o) > k
    o[ov] = np.sign(o[ov]) * (k + q * np.tanh((np.abs(o[ov]) - k) / q))
    return o.astype(np.float32)


def encode(x, path, kbps):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', str(OUT), '-ac', '1',
                        '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', path], input=x.astype(np.float32).tobytes(), capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode()[-300:])
