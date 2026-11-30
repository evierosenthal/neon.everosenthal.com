#!/usr/bin/env python3
"""Synthesises the Christmas level's ice sounds:

  ice-crack.m4a    a snowflake freezes part of the ship. The game currently
                   plays a downloaded clip here instead ("Zombie crunch"
                   from Myinstants, see www/README.md), so this script
                   leaves the file alone unless asked:
                     --crunch  a home-made crunch: a big bite through
                               something crisp, a second bite and a small
                               last munch (a bit over half a second)
                     --crack   a sharp ice crack with a falling "ping"
  ice-shatter.m4a  the ship is frozen solid and crumbles: a big crack and
                   thump, then a cascade of crunching chunks and glassy
                   tinkles that thins out as the last pieces settle (a
                   little over two seconds)

Everything is made here from noise bursts and decaying sine "pings", with a
fixed random seed, so the sounds can be re-rendered or tweaked by editing
the numbers below. Needs numpy; on macOS `afconvert` turns the WAVs into the
AAC .m4a files the game plays.

    python3 tools/compose-ice-sounds.py            # writes the shatter (web + iOS)
    python3 tools/compose-ice-sounds.py --crunch   # ... and replaces the freeze sound
    python3 tools/compose-ice-sounds.py --crack
    python3 tools/compose-ice-sounds.py --wav-only

Outputs: www/sounds/ice-*.m4a and ios/NitroNebula/Resources/Sounds/ice-*.m4a
(plus WAVs in /tmp).
"""
import os
import subprocess
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(1225)


# --- building blocks ------------------------------------------------------

def band_noise(seconds, lo, hi):
    """White noise limited to lo..hi Hz (smooth edges, done in the frequency
    domain so it needs no filter library)."""
    n = max(16, int(seconds * SR))
    spec = np.fft.rfft(rng.standard_normal(n))
    freqs = np.fft.rfftfreq(n, 1 / SR)
    gain = 1 / np.sqrt(1 + (lo / np.maximum(freqs, 1)) ** 8) / np.sqrt(1 + (freqs / hi) ** 8)
    out = np.fft.irfft(spec * gain, n=n)
    return out / (np.max(np.abs(out)) + 1e-9)


def decay(n, seconds):
    """Exponential fade: down 60 dB after `seconds`."""
    return np.exp(-6.9 * np.arange(n) / (seconds * SR))


def click(lo, hi, seconds):
    """A dry snap: a band of noise that dies in a few milliseconds."""
    x = band_noise(seconds * 1.5, lo, hi)
    return x * decay(len(x), seconds)


def ping(freq, seconds, bend=0.0):
    """A glassy ring: two slightly detuned decaying sines. `bend` slides the
    pitch down by that fraction over the ring (ice "pew")."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    sweep = freq * (1 - bend * (1 - np.exp(-4 * t / seconds)))
    phase = 2 * np.pi * np.cumsum(sweep) / SR
    x = np.sin(phase) + 0.5 * np.sin(phase * 1.507 + 1.0)
    attack = np.minimum(1, np.arange(n) / (0.0006 * SR))
    return x * decay(n, seconds) * attack / 1.5


def thump(f0, f1, seconds):
    """A low knock sliding from f0 down to f1 Hz."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    freq = f1 + (f0 - f1) * np.exp(-5 * t / seconds)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * decay(n, seconds)


class Mix:
    def __init__(self, seconds):
        self.n = int(seconds * SR)
        self.left = np.zeros(self.n)
        self.right = np.zeros(self.n)

    def add(self, x, at, gain=1.0, pan=0.0):
        """Place `x` at `at` seconds; pan -1 (left) .. 1 (right)."""
        i = int(at * SR)
        if i >= self.n:
            return
        x = x[: self.n - i]
        self.left[i:i + len(x)] += x * gain * np.sqrt((1 - pan) / 2) * 1.414
        self.right[i:i + len(x)] += x * gain * np.sqrt((1 + pan) / 2) * 1.414

    def render(self, drive=1.5, peak=0.89, tail=0.04):
        mix = np.stack([self.left, self.right], axis=1)
        mix = np.tanh(mix * drive / (np.max(np.abs(mix)) + 1e-9))
        fade = int(tail * SR)
        mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
        mix *= peak / np.max(np.abs(mix))
        return (mix * 32767).astype('<i2')


def crack(mix, at, gain, low=True):
    """One crack: the snap itself, its ring, and (optionally) the knock of
    the ice giving way."""
    mix.add(click(1800, 12000, 0.012), at, gain)
    mix.add(click(600, 3500, 0.03), at, gain * 0.6)
    mix.add(ping(3400, 0.09, bend=0.35), at + 0.001, gain * 0.25, pan=-0.2)
    mix.add(ping(5200, 0.07, bend=0.25), at + 0.002, gain * 0.18, pan=0.2)
    if low:
        mix.add(thump(210, 95, 0.09), at, gain * 0.7)


# --- ice-crack: part of the ship freezes ----------------------------------

def bite(mix, at, seconds, gain):
    """One crunch: a short, lumpy burst of mid noise (the bite going
    through), a spray of tiny snaps packed into it (the crisp bits
    breaking), and the knock of the jaw closing."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    # the body: gritty, not hissy; loud at once, gone by the end
    lumps = np.abs(band_noise(seconds, 35, 140)) ** 1.2
    env = (1 - np.exp(-t / 0.002)) * np.exp(-1.8 * t / seconds) * (0.15 + 0.85 * lumps)
    mix.add(band_noise(seconds, 260, 3200) * env, at, gain * 0.9)
    mix.add(band_noise(seconds, 1800, 6500) * env ** 1.5, at, gain * 0.25)
    # the crisp bits, all through the bite (a few more early on)
    for _ in range(int(330 * seconds)):
        when = seconds * rng.random() ** 1.25 * 0.95
        g = gain * rng.uniform(0.25, 0.9) * (1 - 0.6 * when / seconds)
        mix.add(click(rng.uniform(450, 1400), rng.uniform(3000, 7000), rng.uniform(0.002, 0.008)),
                at + when, g, rng.uniform(-0.6, 0.6))
    mix.add(thump(190, 75, 0.07), at, gain * 0.55)


def compose_crunch():
    """The freeze sound: crunch, crunch, munch."""
    global rng
    kept, rng = rng, np.random.default_rng(1031)   # its own dice: the shatter's stay as they were
    mix = Mix(0.66)
    bite(mix, 0.004, 0.17, 1.0)
    bite(mix, 0.2, 0.15, 0.8)
    bite(mix, 0.39, 0.11, 0.5)
    # a little frost in the air, so it still belongs to the ice
    mix.add(band_noise(0.3, 5000, 12000) * decay(int(0.3 * SR), 0.28), 0.01, 0.03)
    pcm = mix.render(drive=1.8)
    rng = kept
    return pcm


def compose_crack():
    mix = Mix(0.7)
    crack(mix, 0.004, 1.0)
    # the falling "pew" of a crack running through ice
    mix.add(ping(4600, 0.22, bend=0.62), 0.012, 0.3)
    # hairline cracks spreading: quick at first, then a few stragglers
    t = 0.035
    for k in range(9):
        t += 0.008 + 0.012 * k * rng.uniform(0.6, 1.4)
        g = rng.uniform(0.45, 0.95) * (1 - k / 16)
        pan = rng.uniform(-0.7, 0.7)
        mix.add(click(2200, 11000, rng.uniform(0.006, 0.014)), t, g, pan)
        if k % 2 == 0:
            mix.add(ping(rng.uniform(3000, 7500), rng.uniform(0.04, 0.09)), t, g * 0.4, pan)
    # frost settling
    mix.add(band_noise(0.3, 5000, 12000) * decay(int(0.3 * SR), 0.28), 0.03, 0.09)
    return mix.render(drive=1.6)


# --- ice-shatter: frozen solid, the ship crumbles --------------------------

def compose_shatter():
    length = 2.4
    mix = Mix(length)
    # The break: a double crack, a wide burst and a deep knock
    crack(mix, 0.004, 1.0)
    crack(mix, 0.062, 0.8)
    mix.add(click(500, 9000, 0.11), 0.006, 0.8)
    mix.add(thump(130, 48, 0.3), 0.004, 1.0)
    mix.add(ping(3900, 0.3, bend=0.6), 0.02, 0.22, pan=-0.3)
    mix.add(ping(2700, 0.34, bend=0.55), 0.07, 0.2, pan=0.3)

    # The crumble: chunks letting go one after another. Most fall in the
    # first second; the cascade thins out towards the end.
    times = np.concatenate([
        0.05 + rng.exponential(0.5, 190),    # the main slide
        rng.uniform(0.08, 0.7, 40),          # the chunks letting go (0.6 s)
    ])
    for t in np.sort(times[times < length - 0.25]):
        fade = np.exp(-0.75 * t)
        pan = rng.uniform(-0.85, 0.85)
        kind = rng.random()
        if kind < 0.5:
            # a crunchy chunk: mid noise with a tiny knock
            g = rng.uniform(0.2, 0.6) * fade
            mix.add(click(rng.uniform(350, 900), rng.uniform(2200, 5000), rng.uniform(0.012, 0.045)), t, g, pan)
            if rng.random() < 0.35:
                mix.add(thump(rng.uniform(160, 260), 90, 0.05), t, g * 0.5, pan)
        elif kind < 0.82:
            # a glassy tinkle
            g = rng.uniform(0.08, 0.26) * (0.4 + 0.6 * fade)
            mix.add(ping(rng.uniform(2600, 9000), rng.uniform(0.04, 0.16), bend=rng.uniform(0, 0.15)), t, g, pan)
            mix.add(click(4000, 12000, 0.003), t, g * 0.8, pan)
        else:
            # a dry little snap
            mix.add(click(2500, 11000, rng.uniform(0.003, 0.008)), t, rng.uniform(0.15, 0.4) * fade, pan)

    # The rubble bed: low grinding that swells and dies under the cascade
    n = int(1.5 * SR)
    bed = band_noise(1.5, 140, 1100)
    t = np.arange(n) / SR
    grit = np.abs(band_noise(1.5, 8, 45))            # slow random lumps
    env = (1 - np.exp(-t / 0.03)) * np.exp(-t / 0.55) * (0.35 + 0.65 * grit)
    mix.add(bed * env, 0.02, 0.5)

    # The last pieces settling
    for t, f, g, pan in [(1.72, 5200, 0.14, -0.5), (1.9, 7100, 0.12, 0.4), (2.06, 4300, 0.1, 0.1)]:
        mix.add(ping(f, 0.2, bend=0.05), t, g, pan)
        mix.add(click(4000, 12000, 0.003), t, g, pan)
    return mix.render(drive=1.9, tail=0.12)


# --- write ------------------------------------------------------------------

def write(name, pcm):
    wav_path = f'/tmp/{name}.wav'
    with wave.open(wav_path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'wrote {wav_path} ({len(pcm) / SR:.2f} s)')
    if '--wav-only' in sys.argv:
        return
    repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    targets = [
        os.path.join(repo, 'www', 'sounds', name + '.m4a'),
        os.path.join(repo, 'ios', 'NitroNebula', 'Resources', 'Sounds', name + '.m4a'),
    ]
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '160000', '-q', '127', '-s', '2',
                    wav_path, targets[0]], check=True)
    for t in targets[1:]:
        subprocess.run(['cp', targets[0], t], check=True)
    for t in targets:
        print('wrote', t)


# (the crack is always composed, so the shatter that follows it draws the
# same random numbers whichever freeze sound is written)
crack_pcm = compose_crack()
crunch_pcm = compose_crunch()
if '--crack' in sys.argv:
    write('ice-crack', crack_pcm)
elif '--crunch' in sys.argv:
    write('ice-crack', crunch_pcm)
write('ice-shatter', compose_shatter())
