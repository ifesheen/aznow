#!/usr/bin/env python3
"""Original score for the intro motion: 120 BPM, 32 s, hits placed on the visual events.
Writes motion/music.wav (stereo, 44.1 kHz). Pure Python, no samples."""
import math, random, struct, wave
from pathlib import Path

SR, DUR = 44100, 32.0
N = int(SR * DUR)
L, R = [0.0] * N, [0.0] * N
random.seed(7)
f = lambda midi: 440.0 * 2 ** ((midi - 69) / 12)


def add(t0, length, fn, gain=1.0, pan=0.0):
    a = int(t0 * SR)
    gl, gr = gain * math.cos((pan + 1) * math.pi / 4), gain * math.sin((pan + 1) * math.pi / 4)
    for i in range(int(length * SR)):
        j = a + i
        if 0 <= j < N:
            v = fn(i / SR)
            L[j] += v * gl
            R[j] += v * gr


def pad(t0, length, notes, gain):
    for k, n in enumerate(notes):
        hz = f(n)
        def v(t, hz=hz):
            env = min(1, t / .9) * min(1, (length - t) / 1.1)
            return env * (math.sin(2 * math.pi * hz * t) + .35 * math.sin(2 * math.pi * hz * 1.003 * t) + .12 * math.sin(4 * math.pi * hz * t))
        add(t0, length, v, gain, (-.5, .1, .45, -.2)[k % 4])


def pluck(t0, midi, gain=.16, pan=0.0):
    hz = f(midi)
    add(t0, 1.1, lambda t: math.exp(-t * 5.5) * min(1, t / .004) * (math.sin(2 * math.pi * hz * t) + .4 * math.sin(4 * math.pi * hz * t) * math.exp(-t * 9)), gain, pan)


def thump(t0, gain=.34):
    add(t0, .28, lambda t: math.exp(-t * 16) * math.sin(2 * math.pi * (52 + 60 * math.exp(-t * 38)) * t), gain)


def tick(t0, gain=.035, pan=.3):
    add(t0, .045, lambda t: math.exp(-t * 130) * (random.random() * 2 - 1), gain, pan)


def swell(t0, length, gain=.07):
    prev = [0.0]
    def v(t):
        prev[0] += .12 * ((random.random() * 2 - 1) - prev[0])
        return prev[0] * (t / length) ** 2.2
    add(t0, length, v, gain)


# harmony: D major, one chord per section
pad(0.0, 4.4, [50, 57, 62, 66], .030)
pad(4.0, 4.4, [47, 54, 59, 62], .032)
pad(8.0, 4.4, [43, 55, 59, 66], .036)
pad(12.0, 6.4, [50, 57, 61, 66], .036)
pad(18.0, 4.4, [47, 54, 62, 66], .034)
pad(22.0, 4.8, [45, 57, 61, 64], .036)
pad(26.8, 5.2, [50, 57, 66, 69, 74], .036)

# the dot: full stop, hop, landing
pluck(.45, 74, .2); pluck(1.5, 69, .13, .4); pluck(3.1, 81, .15); pluck(4.0, 62, .17, .5)
for i, n in enumerate([66, 69, 71, 74, 76, 78]):          # travel along the line
    pluck(4.9 + i * .38, n, .075, .6 - i * .24)
swell(7.0, .65)
thump(8.0); pluck(8.0, 62, .18)
pluck(9.25, 57, .12); pluck(9.5, 74, .2); thump(9.5, .3)
# six formats, one per beat
for i, n in enumerate([74, 76, 78, 81, 83, 86]):
    pluck(13.0 + i * .5, n, .15, .5 if i < 3 else -.5)
swell(17.0, .8, .06)
# pulse under the product
for k in range(int((26.5 - 12.0) / .5)):
    t = 12.0 + k * .5
    thump(t, .17 if k % 4 == 0 else .09)
    tick(t + .25)
thump(18.0, .3); pluck(18.6, 69, .13)
for t in (21.45, 23.8):                                      # touches
    pluck(t, 86, .12); tick(t, .09, 0)
pluck(25.65, 78, .2); pluck(25.77, 85, .17, .2); thump(25.65, .3)
swell(26.7, .75, .09)
thump(27.5, .36)
# resolve with the mark
for i, n in enumerate([62, 66, 69, 74]):
    pluck(28.4 + i * .13, n, .16, -.4 + i * .27)
pluck(29.15, 81, .17); pluck(29.8, 78, .11); pluck(30.35, 86, .1)

peak = max(max(map(abs, L)), max(map(abs, R)))
g = .84 / peak
fade = int(1.4 * SR)
out = Path(__file__).with_name("music.wav")
with wave.open(str(out), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b"".join(struct.pack("<hh", int(L[i] * g * min(1, (N - i) / fade) * 32767), int(R[i] * g * min(1, (N - i) / fade) * 32767)) for i in range(N)))
print("music.wav", round(DUR, 1), "s")
