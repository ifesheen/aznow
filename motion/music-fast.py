#!/usr/bin/env python3
"""Original score for the energetic cut: 150 BPM, 14 bars, 22.4 s. Writes motion/music-fast.wav.
Pure Python, no samples. Bar map: 0-1 hook · 2-3 numbers · 4 build · 5 DROP · 6 formats ·
7-8 grid · 9-11 app · 12-13 mark."""
import math, random, struct, wave
from pathlib import Path

SR = 44100
BEAT = 0.4
BAR = BEAT * 4
DUR = BAR * 14
N = int(SR * DUR)
random.seed(11)
drums = [0.0] * N
music = [0.0] * N          # ducked by the kick
fx = [0.0] * N
TAU = 2 * math.pi
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
kicks = []


def put(bus, t0, length, fn, gain=1.0):
    a = int(round(t0 * SR))
    for i in range(int(length * SR)):
        j = a + i
        if 0 <= j < N:
            bus[j] += fn(i / SR) * gain


def kick(t, g=.95):
    kicks.append(t)
    phase = [0.0]
    def v(x):
        phase[0] += (46 + 130 * math.exp(-x * 32)) / SR
        return math.sin(TAU * phase[0]) * math.exp(-x * 9) + (random.random() - .5) * .5 * math.exp(-x * 220)
    put(drums, t, .36, v, g)


def clap(t, g=.42):
    last = [0.0]
    def v(x):
        n = random.random() * 2 - 1
        h = n - last[0]; last[0] = n
        env = sum(math.exp(-(x - d) * 120) for d in (0, .011, .022) if x >= d) * .55 + math.exp(-x * 17) * .8
        return (h * .55 + n * .35) * env
    put(drums, t, .26, v, g)


def hat(t, g=.14, decay=70):
    last = [0.0, 0.0]
    def v(x):
        n = random.random() * 2 - 1
        h = n - 2 * last[0] + last[1]; last[1], last[0] = last[0], n
        return h * .4 * math.exp(-x * decay)
    put(drums, t, .12, v, g)


def saw_note(bus, t, midi, length, g, cutoff=.18, detune=(1.0,), attack=.004, release=.03):
    f = hz(midi)
    state = [0.0, 0.0]
    def v(x):
        s = sum(2 * ((x * f * d) % 1.0) - 1 for d in detune) / len(detune)
        c = cutoff * (0.45 + 0.55 * math.exp(-x * 11))
        state[0] += c * (s - state[0]); state[1] += c * (state[0] - state[1])
        env = min(1, x / attack) * min(1, max(0, length - x) / release)
        return state[1] * env
    put(bus, t, length, v, g)


def stab(t, notes, g=.2, length=.26):
    for n in notes:
        saw_note(music, t, n, length, g, cutoff=.42, detune=(0.994, 1.0, 1.007), release=.12)


def blip(t, midi, g=.2):
    f = hz(midi)
    put(fx, t, .22, lambda x: math.exp(-x * 20) * (math.sin(TAU * f * x) + .35 * math.sin(TAU * 2 * f * x)), g)


def riser(t, length, g=.3):
    last = [0.0, 0.0]
    def v(x):
        k = x / length
        n = random.random() * 2 - 1
        last[0] += (.02 + .6 * k * k) * (n - last[0])
        return (last[0] + .22 * math.sin(TAU * (180 * x + 520 * x * x / length))) * k ** 1.7
    put(fx, t, length, v, g)


def impact(t, g=.75):
    kicks.append(t)
    lp = [0.0]
    phase = [0.0]
    def v(x):
        phase[0] += (34 + 90 * math.exp(-x * 7)) / SR
        lp[0] += .25 * ((random.random() * 2 - 1) - lp[0])
        return math.sin(TAU * phase[0]) * math.exp(-x * 3.2) + lp[0] * math.exp(-x * 5.5) * .8
    put(fx, t, 1.1, v, g)


# chords per bar: Bm G D A (bass root, stab voicing)
PROG = [(35, [59, 62, 66]), (31, [59, 62, 67]), (38, [62, 66, 69]), (33, [61, 64, 69])]
bar = lambda b, beat=0.0: b * BAR + beat * BEAT

# 0-1 hook: four slams
for b in (0, 1):
    for i in range(4):
        kick(bar(b, i), .9)
        stab(bar(b, i), PROG[b][1], .16, .2)
    for i in range(8):
        hat(bar(b, i * .5 + .25), .09)
clap(bar(1, 1)); clap(bar(1, 3))
impact(0, .6)
riser(bar(1, 2), BEAT * 2, .2)

# 2-3 numbers: groove + counting ticks
for b in (2, 3):
    root, ch = PROG[b % 4]
    for i in (0, 1.5, 2, 3):
        kick(bar(b, i), .85)
    clap(bar(b, 1)); clap(bar(b, 3))
    for i in range(16):
        hat(bar(b, i * .25), .1 if i % 4 else .16)
    for i in range(8):
        saw_note(music, bar(b, i * .5), root + (12 if i % 2 else 0), BEAT * .45, .5, cutoff=.11)
    for i in range(10):                       # the number counting up
        blip(bar(b) + i * .08, 74 + i, .07)
    blip(bar(b) + .8, 86, .22)
    stab(bar(b), ch, .13)

# 4 build
for i in range(4):
    kick(bar(4, i), .6 + i * .08)
for i in range(16):
    clap(bar(4, i * .1875), .08 + i * .018) if i < 12 else None
stab(bar(4), PROG[1][1], .15); stab(bar(4, 1), PROG[1][1], .15)
riser(bar(4), BEAT * 3.5, .42)
impact(bar(4, 2), .45)                        # the strike
# last half beat: silence, then the drop

# 5-11 full energy
for b in range(5, 12):
    root, ch = PROG[(b - 5) % 4]
    for i in range(4):
        kick(bar(b, i))
    clap(bar(b, 1)); clap(bar(b, 3))
    for i in range(16):
        hat(bar(b, i * .25), (.07, .05, .2, .08)[i % 4], 45 if i % 4 == 2 else 80)
    for i in range(8):
        saw_note(music, bar(b, i * .5 + (0 if i % 2 == 0 else .0)), root + (12 if i in (3, 7) else 0), BEAT * .44, .62, cutoff=.13)
    for i in (0, .75, 1.5, 2.5, 3.25):
        stab(bar(b, i), ch, .14, .18)
    arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24]
    for i in range(16):
        blip(bar(b, i * .25), arp[i % 4], .045 if b < 9 else .06)
impact(bar(5), .85)
for i, m in enumerate([74, 76, 78, 81, 83, 86]):        # six formats
    blip(bar(6, i), m, .3); blip(bar(6, i) + .06, m + 12, .12)
for i, m in enumerate([62, 66, 69, 74, 78, 81]):        # grid snaps in
    blip(bar(7, 2) + i * .2, m + 12, .17)
riser(bar(8, 2), BEAT * 2, .3)
impact(bar(9), .5); impact(bar(10), .45); impact(bar(11), .45)
riser(bar(11), BEAT * 2, .22)
blip(bar(11, 2), 90, .45); impact(bar(11, 2), .6)        # the tap
riser(bar(11, 2.5), BEAT * 1.5, .28)

# 12-13 mark
impact(bar(12), .95)
stab(bar(12), [50, 57, 62, 66, 69], .17, .7)
for i, m in enumerate([62, 66, 69, 74]):
    blip(bar(12) + i * .1, m + 12, .22)
for i in (0, 1, 2):
    kick(bar(12, i), .75)
impact(bar(12, 2), .8); stab(bar(12, 2), [62, 66, 69, 74, 78], .2, .5)
clap(bar(12, 3), .35)
impact(bar(13), .7)
stab(bar(13), [50, 57, 62, 66, 69, 74], .19, 1.6)
for i, m in enumerate([86, 90, 93]):
    blip(bar(13) + i * .13, m, .16)

# duck the musical bus under every kick, glue with soft clipping
duck = [1.0] * N
for k in kicks:
    a = int(round(k * SR))
    for i in range(int(.22 * SR)):
        if a + i < N:
            duck[a + i] = min(duck[a + i], .3 + .7 * (i / (.22 * SR)) ** 1.4)
mix = [math.tanh((drums[i] * .9 + music[i] * duck[i] + fx[i] * .8) * 1.15) for i in range(N)]
peak = max(map(abs, mix))
g = .93 / peak
fade = int(.5 * SR)
wide = int(.012 * SR)
out = Path(__file__).with_name("music-fast.wav")
with wave.open(str(out), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    frames = bytearray()
    for i in range(N):
        k = g * min(1, (N - i) / fade) * 32767
        side = music[i - wide] * duck[i] * .12 if i >= wide else 0.0
        l = max(-1, min(1, mix[i] + side)) * k
        r = max(-1, min(1, mix[i] - side)) * k
        frames += struct.pack("<hh", int(l), int(r))
    w.writeframes(bytes(frames))
print("music-fast.wav", round(DUR, 1), "s")
