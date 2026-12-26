"""Builds the game's recorded sounds: fetch the recordings, cut them, encode them, write the manifest and the credits.

  python3 -I tools/audio/build.py --cache DIR [stem ...]

sources.txt says what is cut from which recording, keys.txt which cuts a sound key plays, recordings.json where the
recordings are. Keys that keys.txt does not name keep the files and gain they have in src/audio/sampleManifest.ts.
Nothing here makes a sound: it only edits recordings (dsp.py). Needs ffmpeg, curl and numpy; DIR holds the downloads
(about 1 GB, one empty folder a recording) and is not part of the project.
"""
import argparse, json, os, re, subprocess, sys, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from dsp import SR, decode, highpass, lowpass, denoise, takes, finish, loop, loud, db, encode

ROOT = os.path.dirname(os.path.dirname(HERE)); SFX = ROOT + '/src/assets/sfx'; MANIFEST = ROOT + '/src/audio/sampleManifest.ts'
# where the recordings are: the Internet Archive item, what it is called, who made it. All CC0 1.0 (each item's own page says so)
ITEMS = {'tdc': ('designers-choice-complete', "The Complete Designer's Choice SFX Collection", 'Nicholas A. Judy'),
         'ff': ('the-free-firearm-sound-effects-library-by-still-north-media', 'The Free Firearm Sound Effects Library', 'Still North Media')}
LICENCE = 'CC0'
RECS = {int(k): v for k, v in json.load(open(HERE + '/recordings.json')).items()}  # "path", or "ff:path" for the other item


def where(i):
    n, _, p = RECS[i].rpartition(':') if RECS[i].startswith('ff:') else ('tdc', '', RECS[i]); a, b, c = p.partition('.zip/')
    return ITEMS[n], f'https://archive.org/download/{ITEMS[n][0]}/' + (urllib.parse.quote(a + b) + urllib.parse.quote(c, safe='') if b else urllib.parse.quote(p)), os.path.splitext(p)


def lines(name):
    for l in open(f'{HERE}/{name}'):
        l = l.split('#')[0].split()
        if l: yield l


def opts(words): return {k: v or True for k, _, v in (w.partition('=') for w in words)}


def fetch(i, cache):
    d = f'{cache}/{i}'; have = [f for f in os.listdir(d)] if os.path.isdir(d) else []
    if have: return f'{d}/{have[0]}'
    os.makedirs(d); out = d + '/a' + where(i)[2][1]
    r = subprocess.run(['curl', '-sSL', '--fail', '--retry', '3', '-o', out, where(i)[1]])
    if r.returncode: raise SystemExit(f'could not fetch {i}: {RECS[i]}')
    return out


def cut(stem, src, n, longest, o, cache):
    """the takes of one family: [(samples, recording)]"""
    got, L = [], 'loop' in o
    for s in src.split(','):
        i, _, start = s.partition('@'); i = int(i); x = decode(fetch(i, cache))[int(float(start or 0) * SR):]
        if 'speed' in o: x = np.interp(np.arange(0, len(x) - 1, float(o['speed'])), np.arange(len(x)), x).astype(np.float32)
        if 'span' in o: a, b = (float(v) for v in o['span'].split('-')); x = x[int(a * SR):int(b * SR)]
        elif 'at' not in o: x = x[:(120 if L else 100) * SR]
        x = highpass(x, float(o.get('hp', 45 if L else 70)))
        if 'lp' in o: x = lowpass(x, float(o['lp']))
        dn = float(o.get('dn', -16)); y = denoise(x, dn) if dn else x
        if L: return [(loop(y, longest, at=float(o['at']) if 'at' in o else None), i)]
        if 'at' in o:
            for q in str(o['at']).split('/'):
                s0 = int((float(q) if float(q) >= 0 else len(y) / SR + float(q)) * SR); got.append((y[s0:s0 + int(longest * SR)], i, 0, 40.))
        else:
            t = takes(y, gap=float(o.get('gap', .16)), maxlen=longest)
            if 'every' in o: k, q = (int(v) for v in o['every'].split('/')); t = t[q::k]
            got += [(y[a:b], i, pk, over) for a, b, pk, over in t]
    if 'pick' in o: got = [got[int(v)] for v in str(o['pick']).split('/')]
    elif len(got) > n:
        # the loud clean ones, spread over the recordings
        top = np.percentile([g[2] for g in got], 85); ids = len(src.split(',')); out, per = [], {}
        rank = sorted((abs(g[2] - top) + max(0, 25 - g[3]) * .6 + (4 if len(g[0]) < .03 * SR else 0), j) for j, g in enumerate(got))
        for _, j in rank:
            if ids > 1 and per.get(got[j][1], 0) >= int(np.ceil(n / ids)): continue
            out.append(j); per[got[j][1]] = per.get(got[j][1], 0) + 1
            if len(out) == n: break
        out += [j for _, j in rank if j not in out][:n - len(out)]; got = [got[j] for j in sorted(out)]
    res = []
    for g in got:
        y = g[0][::-1] if 'rev' in o else g[0]
        res.append((finish(y, fade=float(o.get('fade', min(.12, .3 * len(y) / SR))), hd=float(o.get('hd', .12 if longest <= .6 and 'rev' not in o else .03))), g[1]))
    # takes of one family sit within 3 dB of the softest: a key has one gain for all of them
    ls = [loud(x) for x, _ in res]; m = min(ls) * 10 ** (3 / 20); return [(x * min(1, m / v), i) for (x, i), v in zip(res, ls)]


def read_manifest():
    t = open(MANIFEST).read(); g = lambda n: re.search(rf'{n}[^=]*=\s*(?:new Set(?:<number>)?\()?(\[.*?\])\)?;', t, re.S).group(1)
    files = json.loads(g('SAMPLE_FILES')); body = t[t.index('SAMPLE_KEYS'):t.index('PRELOAD')]; keys = {}
    for k, v in re.findall(r'^  (\w+): (\[\[.*\]),$', body, re.M): e = json.loads(v); keys[k] = [[files[i] for i in e[0]], *e[1:]]
    return files, keys, {files[i] for i in json.loads(g('LOOP_SAMPLES'))}, json.loads(g('PRELOAD'))


def level(path, is_loop):
    x = decode(path); return float(db(np.sqrt((x ** 2).mean()) if is_loop else loud(x)))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--cache', required=True); ap.add_argument('stems', nargs='*'); a = ap.parse_args()
    files, keys, loops, preload = read_manifest(); fam = {l[0]: l[1:] for l in lines('sources.txt')}; want = {}
    for l in lines('keys.txt'): want[l[0]] = (l[1].split(','), opts(w.lstrip('=') if w[0] != '=' else 'like=' + w[1:] for w in l[2:]))
    lv = HERE + '/levels.json'; levels = json.load(open(lv)) if os.path.exists(lv) else {}
    path = lambda f: f'{SFX}/{f}.mp3'
    # how loud each key was, once: the loudness it keeps
    for k in [*want, *(o['like'] for _, o in want.values() if 'like' in o)]:
        if k not in levels and k in keys:
            f, g = keys[k][0], keys[k][1]; levels[k] = round(float(np.mean([level(path(q), q in loops) for q in f]) + 20 * np.log10(g)), 1)
    json.dump(levels, open(lv, 'w'), indent=0, sort_keys=True)
    # cut what the keys ask for
    spec = lambda w: (lambda s, _, n: (s, int(n) if n else 0))(*w.partition('/')); used = sorted({spec(w)[0] for ws, _ in want.values() for w in ws if spec(w)[0] in fam})
    made = HERE + '/made.json'; done = json.load(open(made)) if os.path.exists(made) else {}
    need = {s: {n for ws, _ in want.values() for w in ws for q, n in [spec(w)] if q == s} for s in used}
    there = lambda s: all(os.path.exists(path(f)) for f in done[s]['files'] if 0 in need[s] or int(f.rsplit('_', 1)[1]) in need[s])
    for s in used:
        sig = ' '.join(fam[s])
        if s in a.stems or done.get(s, {}).get('sig') != sig or not there(s):
            src, n, longest, *o = fam[s]; o = opts(o); L = 'loop' in o; out = {}
            for i, (x, rec) in enumerate(cut(s, src, int(n), float(longest), o, a.cache)): f = f'r_{s}_{i + 1}'; encode(x, path(f), 32 if L else 48); out[f] = rec
            done[s] = {'sig': sig, 'loop': L, 'files': out}; print(s, list(out)); json.dump(done, open(made, 'w'), indent=0, sort_keys=True)
    # the keys
    lev = {}
    def lv_of(f, L):
        if f not in lev: lev[f] = level(path(f), L)
        return lev[f]
    for k, (ws, o) in want.items():
        fs = []
        for w in ws:
            s, n = spec(w)
            if s in fam: q = list(done[s]['files']); fs += [q[n - 1]] if n else q
            else: assert os.path.exists(path(w)), (k, w); fs.append(w)
        L = any(f in loops or (f[2:].rsplit('_', 1)[0] in done and done[f[2:].rsplit('_', 1)[0]]['loop']) for f in fs)
        ls = [lv_of(f, L) for f in fs]; to = float(o['db']) if 'db' in o else levels.get(o.get('like', k))
        if to is None: raise SystemExit(f'{k}: say how loud (db=)')
        g = 10 ** ((to - float(np.mean(ls))) / 20)
        if max(ls) - min(ls) > 6: print(f'  uneven {k}: ' + ' '.join(f'{f} {v:.0f}' for f, v in zip(fs, ls)))
        if g > 2.8: print(f'  quiet {k}: wants {to}, gets {to - 20 * np.log10(g / 2.2):.1f}')
        r = float(o.get('rate', 1)); pv = o.get('pv'); keys[k] = [fs, round(min(2.2, max(.02, g)), 3), *([r] if r != 1 or pv else []), *([float(pv)] if pv else [])]
    for s in used:
        if done[s]['loop']: loops |= set(done[s]['files'])
    # the manifest, and only the files it names
    inuse = {f for e in keys.values() for f in e[0]}; order = [f for f in files if f in inuse and f not in {q for s in used for q in done[s]['files']}]
    order += [f for s in used for f in done[s]['files'] if f in inuse]; ix = {f: i for i, f in enumerate(order)}; num = lambda v: f'{v:g}' if isinstance(v, float) else str(v)
    t = ['// GENERATED by tools/audio/build.py from recorded CC0 sounds (see CREDITS-AUDIO.md). Do not edit by hand: change', '// tools/audio/sources.txt or keys.txt and run it again. Sample index -> file in src/assets/sfx/.',
         'export const SAMPLE_FILES = ' + json.dumps(order) + ';', '/** samples that cycle: the loader drops the MP3 padding at both ends */', 'export const LOOP_SAMPLES = new Set<number>(' + json.dumps([ix[f] for f in order if f in loops]) + ');',
         '/** key -> [files, gain, playback rate (1), pitch variation] */', 'export const SAMPLE_KEYS: Record<string, [number[], number, number?, number?]> = {']
    t += [f'  {k}: [[{",".join(str(ix[f]) for f in e[0])}], {", ".join(num(v) for v in e[1:])}],' for k, e in keys.items()]
    t += ['};', '/** keys to decode right after the first gesture */', 'export const PRELOAD = ' + json.dumps(preload) + ';', '']
    open(MANIFEST, 'w').write('\n'.join(t))
    gone = [f for f in os.listdir(SFX) if f[:-4] not in inuse]
    for f in gone: os.remove(f'{SFX}/{f}')
    credits(order, {f: r for s in used for f, r in done[s]['files'].items() if f in inuse})
    print(len(order), 'files,', len(keys), 'keys,', len(gone), 'files removed')


def credits(order, new):
    """the table of old packs loses what is gone; the recordings cut here are listed one by one"""
    md = ROOT + '/CREDITS-AUDIO.md'; t = open(md).read().split('\n## Recordings from the Internet Archive')[0].rstrip(); stems = {re.sub(r'_\d+$', '', f) for f in order if f not in new}; rows = []; dropped = []
    for l in t.split('\n'):
        c = [q.strip() for q in l.split('|')]
        if len(c) == 7 and c[4] == 'CC0' and 'opengameart.org' in c[3]:
            use = c[5].split(', '); more = use[-1].endswith('...') or '(not itemised)' in use; use = [u.replace(' ...', '') for u in use]; left = [u for u in use if u in stems]
            if not left and not more: dropped.append(re.search(r'<(.*?)>', c[3]).group(1)); continue
            l = f'| {c[1]} | {c[2]} | {c[3]} | CC0 | {", ".join(left) or "(not itemised)"}{" ..." if more and left else ""} |'
        rows.append(l)
    by = {}; books = {}
    for f, r in new.items(): by.setdefault(r, []).append(f[2:])
    for r in by: books.setdefault(where(r)[0], []).append(r)
    out = ['## Recordings from the Internet Archive', '', 'Recorded sounds released under **CC0 1.0** (<https://creativecommons.org/publicdomain/zero/1.0/>), one line a recording;', 'the game files carry the prefix `r_`.']
    for (item, title, author), rs in books.items():
        out += ['', f'### [{title}](https://archive.org/details/{item}), {author}, CC0', '', '| Recording | Author | Licence | Files in `src/assets/sfx/` |', '|---|---|---|---|']
        for r in sorted(rs, key=lambda i: RECS[i]): _, url, (name, _e) = where(r); out.append(f'| [{(name if item != ITEMS["tdc"][0] else os.path.basename(name)).split(".zip/")[-1].replace("|", "/")}]({url}) | {author} | {LICENCE} | {", ".join(sorted(by[r]))} |')
    open(md, 'w').write('\n'.join(rows) + '\n\n' + '\n'.join(out) + '\n')
    p = ROOT + '/src/audio/credits.ts'; t = open(p).read()
    for u in dropped: t = re.sub(r'^.*' + re.escape(json.dumps(u)) + r'.*\n', '', t, flags=re.M)
    for item, title, author in books:
        page = f'https://archive.org/details/{item}'
        if page not in t: t = t.replace('];\n', '  { title: ' + json.dumps(title) + f', author: "{author}", url: "{page}", license: "{LICENCE}" }},\n];\n')
    open(p, 'w').write(t); print('packs no longer used:', dropped)
    # CREDITS.md (shipped with the game) carries the same packs, by name
    p = ROOT + '/CREDITS.md'; have = set(re.findall(r'url: "(.*?)"', t)); L = [l for l in open(p).read().split('\n') if not (m := re.search(r'<(https://opengameart\.org/.*?)>', l)) or m.group(1) in have]
    end = max(i for i, l in enumerate(L) if 'https://opengameart.org/content/' in l) + 1
    for item, title, author in books:
        if not any(f'/details/{item}>' in l for l in L): L.insert(end, f'| {title} | {author} | <https://archive.org/details/{item}> |')
    open(p, 'w').write('\n'.join(L))


main()
