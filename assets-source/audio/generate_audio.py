"""Generate Chemistry Frontier audio with Blender's bundled NumPy and FFmpeg."""

import json
import tempfile
import wave
from pathlib import Path

import aud
import bpy
import numpy as np

RATE = 48000
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/assets/audio"

# ID: duration, playback gain, (onset, instrument, MIDI pitch, relative gain).
SFX = {
    "dice_roll": (.70, .62, [(t, "tap", n, g) for t, n, g in
                              [(0, 48, .8), (.08, 54, .7), (.17, 46, 1),
                               (.27, 57, .6), (.39, 51, .8), (.54, 45, .75)]]),
    "dice_land": (.26, .72, [(0, "tap", 40, 1), (.035, "glass", 70, .30)]),
    "step": (.15, .42, [(0, "wood", 56, 1), (0, "tap", 46, .25)]),
    "select": (.11, .38, [(0, "wood", 84, 1)]),
    "confirm": (.34, .54, [(0, "glass", 69, 1), (.075, "glass", 76, .78)]),
    "cancel": (.25, .50, [(0, "wood", 72, .85), (.068, "wood", 65, 1)]),
    "coin": (.47, .58, [(0, "metal", 83, 1), (.063, "metal", 90, .69)]),
    "research": (.62, .62, [(0, "glass", 62, .7), (.09, "glass", 69, .9),
                             (.21, "glass", 76, 1)]),
    "element_get": (.52, .56, [(0, "glass", 74, 1), (.12, "metal", 81, .43)]),
    "element_new": (.93, .67, [(0, "glass", 74, .75), (.10, "glass", 78, .75),
                                (.20, "glass", 81, .85), (.34, "metal", 86, .8),
                                (.34, "glass", 78, .5)]),
    "card_get": (.32, .52, [(0, "brush", 63, .7), (.10, "wood", 76, 1)]),
    "card_use": (.32, .56, [(0, "brush", 53, .87), (.13, "tap", 55, 1)]),
    "quiz_correct": (.57, .66, [(0, "wood", 72, .8), (.09, "glass", 76, .8),
                                  (.19, "glass", 84, 1)]),
    "quiz_wrong": (.40, .56, [(0, "wood", 65, .9), (.126, "wood", 61, 1)]),
    "synth_success": (.76, .66, [(0, "glass", 62, .9), (.12, "glass", 69, .9),
                                   (.25, "tap", 53, .65), (.25, "glass", 74, .9),
                                   (.25, "metal", 81, .42)]),
    "build": (.68, .67, [(0, "tap", 38, 1), (.16, "tap", 47, .87),
                          (.31, "wood", 62, .72), (.39, "metal", 74, .48)]),
    "upgrade": (.73, .63, [(0, "wood", 57, .82), (.12, "wood", 64, .87),
                            (.25, "glass", 69, .85), (.37, "metal", 76, .61)]),
    "unlock": (1.10, .68, [(0, "tap", 45, .85), (.14, "glass", 57, .8),
                            (.27, "glass", 64, .8), (.40, "glass", 71, .82),
                            (.57, "glass", 76, .8), (.57, "metal", 81, .53)]),
    "destination": (1.15, .71, [(0, "wood", 67, 1), (.14, "wood", 67, .84),
                                  (.32, "glass", 74, .83), (.52, "glass", 79, 1),
                                  (.52, "wood", 71, .65)]),
    "sabotage": (.51, .57, [(0, "brush", 44, 1), (.09, "tap", 42, .9),
                              (.22, "wood", 54, .8), (.31, "wood", 49, .8)]),
    "shield": (.74, .61, [(0, "tap", 41, .75), (0, "metal", 62, .78),
                           (.14, "glass", 69, .85), (.24, "glass", 74, .75)]),
    "settlement": (.80, .63, [(0, "wood", 60, .95), (.12, "wood", 67, .85),
                               (.28, "metal", 72, .8), (.28, "glass", 76, .68)]),
    "victory": (1.45, .72, [(0, "wood", 60, .83), (.14, "glass", 67, .78),
                             (.28, "glass", 72, .86), (.44, "glass", 76, .82),
                             (.64, "glass", 84, 1), (.64, "glass", 79, .66),
                             (.64, "wood", 72, .63)]),
}

PARTIALS = {
    "glass": [(1, 1, .17), (2.01, .25, .095), (3.97, .10, .045)],
    "metal": [(1, 1, .13), (2.76, .36, .094), (5.37, .13, .034)],
    "wood": [(1, 1, .091), (2.97, .26, .029), (5.24, .09, .015)],
    "tap": [(1, 1, .033), (1.79, .26, .023)],
    "brush": [(1, .14, .066)],
    "bass": [(1, 1, .28), (2, .21, .18), (3, .07, .085)],
    "pad": [(1, 1, 1.3), (2, .15, .88), (3, .04, .67)],
}


def note(kind, midi, duration, rng):
    t = np.arange(max(1, round(duration * RATE))) / RATE
    freq = 440 * 2 ** ((midi - 69) / 12)
    samples = sum(gain * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t / decay)
                  for ratio, gain, decay in PARTIALS[kind])
    if kind in ("tap", "brush"):
        noise = rng.uniform(-1, 1, len(t))
        smooth = np.convolve(noise, np.hanning(17) / 8, mode="same")
        decay = .073 if kind == "brush" else .018
        samples += (noise * .22 + smooth * 1.1) * np.exp(-t / decay)
    attack = {"pad": .24, "brush": .009, "bass": .009}.get(kind, .002)
    release = .23 if kind == "pad" else min(.045, duration / 4)
    envelope = np.sin(np.pi / 2 * np.clip(t / attack, 0, 1)) ** 2
    envelope *= np.sin(np.pi / 2 * np.clip((t[-1] - t) / release, 0, 1)) ** 2
    return samples * envelope


def effect(duration, events, rng):
    samples = np.zeros(round(duration * RATE))
    for onset, kind, pitch, gain in events:
        start = round(onset * RATE)
        samples[start:] += gain * note(kind, pitch, duration - onset, rng)
    return samples * (10 ** (-3 / 20) / np.max(np.abs(samples)))


# 32 bars per cue. Beat durations align with Blender's 100 Hz frame grid.
# Progressions contain bass, chord voicing, and melody notes by chord degree.
BGM = {
    "title": (.68, .82, [(48, 60, 64, 67, 74), (45, 57, 60, 64, 71),
                        (41, 57, 60, 65, 72), (43, 55, 62, 67, 71)],
              [(0, 2), (1.5, 3), (2.75, 1), (3.5, 2)], "glass"),
    "board": (.72, .74, [(50, 57, 62, 66, 69), (47, 57, 59, 62, 66),
                        (43, 55, 59, 62, 69), (45, 57, 61, 64, 71)],
              [(.5, 1), (2.5, 2)], "wood"),
    "settlement": (.50, .84, [(48, 60, 64, 67, 72), (52, 59, 62, 64, 67),
                             (41, 57, 60, 65, 72), (43, 55, 59, 67, 74)],
                   [(0, 1), (.75, 2), (1.5, 3), (2.25, 2), (3, 3)], "wood"),
    "result": (.58, .82, [(53, 57, 60, 65, 72), (50, 57, 62, 65, 69),
                         (46, 58, 62, 65, 72), (48, 60, 64, 67, 74)],
               [(0, 3), (1, 2), (1.75, 1), (3, 2)], "glass"),
}


def music(beat, progression, motif, lead, rng):
    samples = np.zeros((round(128 * beat * RATE), 2))

    def add(when, kind, pitch, duration, gain, pan):
        tone = note(kind, pitch, duration, rng) * gain
        stereo = tone[:, None] * np.sqrt([(1 - pan) / 2, (1 + pan) / 2])
        offset = round(when * RATE) % len(samples)
        head = min(len(tone), len(samples) - offset)
        samples[offset:offset + head] += stereo[:head]
        samples[:len(tone) - head] += stereo[head:]

    for bar in range(32):
        start = 4 * bar * beat
        phrase, position = divmod(bar, 4)
        root, *chord = progression[position]
        add(start, "bass", root, 2.3 * beat, .75, 0)
        add(start + 2.5 * beat, "bass", root + (12 if bar % 2 else 7),
            1.4 * beat, .30, 0)
        for index, pitch in enumerate(chord[:3]):
            add(start - .15 * beat, "pad", pitch - 12, 4.4 * beat, .29,
                (-.45, .40, .10)[index])
        for index, (offset, degree) in enumerate(motif):
            pitch = chord[degree]
            if phrase in (2, 5) and index == len(motif) - 1:
                pitch = chord[(degree + 1) % len(chord)]
            if position == 3 and phrase in (3, 7) and index == len(motif) - 1:
                continue
            gain = .32 if index % 2 == 0 else .24
            add(start + offset * beat, lead, pitch, .83, gain, -.28)
            add(start + offset * beat + .16, lead, pitch, .64, gain * .15, .55)
        if lead == "wood" or phrase in (2, 3, 6):
            for offset in (1, 3):
                add(start + offset * beat, "brush", 51, .15, .095, .32)

    peak_limit = 10 ** (-2 / 20)
    mastered = peak_limit * np.tanh(samples / peak_limit)
    # Smooth the codec splice over a few milliseconds while keeping the
    # musical tails wrapped across the loop.
    edge = np.sin(np.linspace(0, np.pi / 2, round(.006 * RATE)))[:, None] ** 2
    mastered[:len(edge)] *= edge
    mastered[-len(edge):] *= edge[::-1]
    return mastered * min(10 ** ((-14 - loudness(mastered)) / 20),
                          peak_limit / np.max(np.abs(mastered)))


def loudness(samples):
    """BS.1770 integrated estimate, using the 48 kHz K-weight filters."""
    z = np.exp(-2j * np.pi * np.fft.rfftfreq(len(samples)))
    shelf = ((1.5351248596 - 2.6916961894 * z + 1.1983928109 * z**2) /
             (1 - 1.6906592932 * z + .7324807742 * z**2))
    highpass = ((1 - 2 * z + z**2) / (1 - 1.9900474548 * z + .9900722504 * z**2))
    weighted = np.fft.irfft(np.fft.rfft(samples, axis=0) *
                            (shelf * highpass)[:, None], n=len(samples), axis=0)
    power = np.sum(weighted**2, axis=1)
    blocks = np.array([power[i:i + 19200].mean()
                       for i in range(0, len(power) - 19199, 4800)])
    absolute = blocks[blocks > 10 ** ((-70 + .691) / 10)]
    return float(-.691 + 10 * np.log10(absolute[absolute > absolute.mean() / 10].mean()))


def encode(samples, destination, wav_path):
    frames, channels = len(samples), 1 if samples.ndim == 1 else 2
    with wave.open(str(wav_path), "wb") as wav:
        wav.setparams((channels, 2, RATE, 0, "NONE", "not compressed"))
        wav.writeframes(np.rint(samples * 32767).astype("<i2").tobytes())

    scene = bpy.context.scene
    scene.render.fps = 100
    scene.render.fps_base = 1
    editor = scene.sequence_editor_create()
    strip = editor.strips.new_sound("Source", str(wav_path), channel=1, frame_start=1)
    try:
        scene.frame_start = 1
        scene.frame_end = int(np.ceil(frames / (RATE / 100)))
        result = bpy.ops.sound.mixdown(
            filepath=str(destination), check_existing=False, container="OGG",
            codec="VORBIS", channels="MONO" if channels == 1 else "STEREO",
            format="F32", mixrate=RATE, bitrate=112 if channels == 1 else 192,
        )
        if result != {"FINISHED"}:
            raise RuntimeError(f"Mixdown failed: {destination} ({result})")
    finally:
        sound = strip.sound
        editor.strips.remove(strip)
        bpy.data.sounds.remove(sound)

    ogg = destination.read_bytes()
    last_page = ogg.rfind(b"OggS")
    granule = int.from_bytes(ogg[last_page + 6:last_page + 14], "little")
    if not ogg.startswith(b"OggS") or b"\x01vorbis" not in ogg[:128] or granule != frames:
        raise ValueError(f"Unexpected Ogg codec or duration: {destination}")
    decoded = aud.Sound(str(destination)).data()
    # Audaspace may expose Vorbis priming or padding. The Ogg granule above
    # specifies the exact playback length independently of that decoder.
    if decoded.shape[1] != channels or abs(len(decoded) - frames) > 1024:
        raise ValueError(f"{destination}: expected {(frames, channels)}, got {decoded.shape}")
    return decoded


def generate():
    rng = np.random.default_rng(6006)
    manifest = {"sfx": {}, "bgm": {}}
    with tempfile.TemporaryDirectory(prefix="cf-audio-") as tmp:
        wav_path = Path(tmp) / "source.wav"
        for group, library in (("sfx", SFX), ("bgm", BGM)):
            (OUTPUT / group).mkdir(parents=True, exist_ok=True)
            for name, spec in library.items():
                duration_or_beat, gain, *score = spec
                samples = (effect(duration_or_beat, *score, rng) if group == "sfx"
                           else music(duration_or_beat, *score, rng))
                relative = f"{group}/{name}.ogg"
                decoded = encode(samples, OUTPUT / relative, wav_path)
                duration = len(samples) / RATE
                peak = 20 * np.log10(np.max(np.abs(decoded)))
                entry = {"file": relative, "volume": gain}
                if group == "sfx":
                    onset = np.flatnonzero(np.abs(decoded[:, 0]) > 10 ** (-60 / 20))[0]
                    assert .1 <= duration <= 1.5 and peak <= -1 and onset <= RATE * .005
                    detail = f"onset {onset / RATE * 1000:.2f} ms"
                else:
                    integrated = loudness(decoded)
                    seam = float(np.max(np.abs(samples[0] - samples[-1])))
                    assert 60 <= duration <= 120 and -15 <= integrated <= -13 and seam < .01, (
                        relative, duration, integrated, seam)
                    entry.update(loopStart=0, loopEnd=duration)
                    detail = f"{integrated:.2f} LUFS, seam {seam:.5f}"
                manifest[group][name] = entry
                print(f"{group}/{name}: {duration:.2f} s, {peak:.2f} dBFS, {detail}", flush=True)
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    generate()
