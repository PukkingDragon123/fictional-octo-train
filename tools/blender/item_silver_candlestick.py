"""The silver candlestick (item 'silver_candlestick'): a weighted sterling candlestick standing on the floor. A
stepped round foot, a knopped baluster stem, a sconce cup with a drip pan; bright where it is handled, black
tarnish deep in every groove; a stub of white candle with a dark wick and a run of wax down the side. Item frame:
standing upright, centred."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
prof = [(0.0, 0.0), (0.05, 0.0), (0.052, 0.004), (0.048, 0.008), (0.034, 0.014), (0.03, 0.02), (0.016, 0.03), (0.011, 0.045), (0.018, 0.055),
        (0.011, 0.065), (0.0085, 0.09), (0.0075, 0.13), (0.013, 0.14), (0.0085, 0.15), (0.01, 0.17), (0.024, 0.176), (0.026, 0.18),
        (0.016, 0.182), (0.016, 0.205), (0.019, 0.21), (0.0, 0.21)]
cs = lathe('stick', prof, 40)
dense(cs, 0.006)
shade(cs)
cav = None
def ccol(g, n):
    r = np.hypot(g[:, 0], g[:, 2])
    c = hexmix(0x8a9094, 0xb8bec2, smooth(-0.2, 0.9, np.abs(n[:, 1]) * 0.5 + 0.5 * nz(g, 400, 360)))
    groove = smooth(0.2, -0.4, n[:, 1] * np.sign(g[:, 1] - 0.1) * 0 + (np.abs(n[:, 1]) - 0.5))
    tarn = smooth(0.0, 0.6, nz(g, 200, 361, 2) + 0.3) * (1 - smooth(0.6, 0.95, np.abs(n[:, 1])))
    return c + (C(0x2a2622) - c) * (tarn * 0.55)[:, None]
paint(cs, ccol, edge=0xe0e6ea)
give(cs, M_CHROME)
cd = lathe('candle', [(0.0, 0.2), (0.0145, 0.2), (0.0145, 0.232), (0.013, 0.236), (0.0, 0.234)], 28)
wick = cyl('wick', (0, 0.238, 0), 0.0012, 0.008, 6)
run = ellipsoid('run', (0.0148, 0.22, 0.0), (0.0025, 0.012, 0.004), n=4)
cw = join([cd, wick, run], 'candle')
shade(cw)
paint(cw, lambda g, n: np.where((g[:, 1] > 0.235)[:, None] & (np.hypot(g[:, 0], g[:, 2]) < 0.002)[:, None], C(0x1a1410) * np.ones((len(g), 3)), hexmix(0xe8e4d8, 0xf0ece2, 0.5 + 0.3 * nz(g, 500, 362))), edge=0xffffff)
give(cw, material('candle_wax', grain=(400, 0.04), ao=(0.004, 0.4), surf='ceramic'))
m = join([cs, cw], 'main')
budget(m)
ground([m])
finish([m], 256, 128, 'silver_candlestick', angle=70)
