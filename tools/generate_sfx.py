"""Generate lightweight retro chiptune SFX WAV files into assets/audio/."""

import math
import os
import struct
import wave

# 22050 Hz keeps every SFX well below the 50 KB mobile budget in MASTER_PRD.md.
SAMPLE_RATE = 22050
MAX_INT16 = 32767


def clamp_sample(value: float) -> int:
    scaled = int(max(-1.0, min(1.0, value)) * MAX_INT16)
    return scaled


def square_soft(phase: float, harmonic_blend: float = 0.2) -> float:
    """Blend a square wave with its fundamental sine to reduce harsh aliasing."""
    sine = math.sin(2.0 * math.pi * phase)
    sq = 1.0 if sine >= 0.0 else -1.0
    return (1.0 - harmonic_blend) * sq + harmonic_blend * sine


def triangle_wave(phase: float) -> float:
    frac = phase % 1.0
    return 4.0 * abs(frac - 0.5) - 1.0


def envelope_ad(t: float, duration: float, attack: float = 0.008) -> float:
    if t < attack and attack > 0.0:
        return t / attack
    remaining = max(0.0, duration - t)
    decay_window = max(0.01, duration - attack)
    return min(1.0, remaining / decay_window)


def write_wav_mono(path: str, samples: list[float]) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = struct.pack("<" + "h" * len(samples), *(clamp_sample(s) for s in samples))
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm)


def build_blip() -> list[float]:
    duration = 0.085
    total = int(SAMPLE_RATE * duration)
    samples: list[float] = []
    phase = 0.0
    for i in range(total):
        t = i / SAMPLE_RATE
        freq = 700.0 + (260.0 * (t / duration))
        phase += freq / SAMPLE_RATE
        env = envelope_ad(t, duration, attack=0.004)
        samples.append(0.38 * env * square_soft(phase, 0.35))
    return samples


def build_sirene() -> list[float]:
    # Duration matches the 950 ms siren overlay in uiManager.playSirenEffect.
    duration = 0.95
    total = int(SAMPLE_RATE * duration)
    samples: list[float] = []
    phase = 0.0
    for i in range(total):
        t = i / SAMPLE_RATE
        # Alternate smoothly between two emergency tones (~2.1 cycles total).
        lfo = 0.5 * (1.0 - math.cos(2.0 * math.pi * 2.2 * t))
        freq = 640.0 + 280.0 * lfo
        phase += freq / SAMPLE_RATE
        fade = 1.0
        if t < 0.03:
            fade = t / 0.03
        elif t > duration - 0.06:
            fade = max(0.0, (duration - t) / 0.06)
        tone = 0.65 * triangle_wave(phase) + 0.35 * square_soft(phase, 0.4)
        samples.append(0.45 * fade * tone)
    return samples


def build_sequence(notes: list[tuple[float, float]], wave_fn) -> list[float]:
    samples: list[float] = []
    for freq, note_dur in notes:
        count = int(SAMPLE_RATE * note_dur)
        phase = 0.0
        for i in range(count):
            t = i / SAMPLE_RATE
            phase += freq / SAMPLE_RATE
            env = envelope_ad(t, note_dur, attack=0.006)
            samples.append(0.42 * env * wave_fn(phase))
    return samples


def build_win() -> list[float]:
    notes = [
        (523.25, 0.09),  # C5
        (659.25, 0.09),  # E5
        (783.99, 0.09),  # G5
        (1046.50, 0.26), # C6
    ]
    return build_sequence(notes, lambda p: square_soft(p, 0.35))


def build_lose() -> list[float]:
    notes = [
        (392.00, 0.14),  # G4
        (311.13, 0.14),  # Eb4
        (261.63, 0.28),  # C4
    ]
    samples = build_sequence(notes, triangle_wave)
    # Apply slight pitch sag on the tail note for a classic comedic fail feel.
    tail_start = int(SAMPLE_RATE * 0.28)
    phase = 0.0
    for idx in range(tail_start, len(samples)):
        local_t = (idx - tail_start) / SAMPLE_RATE
        ratio = local_t / 0.28
        freq = 261.63 - 45.0 * ratio
        phase += freq / SAMPLE_RATE
        env = envelope_ad(local_t, 0.28, attack=0.006)
        samples[idx] = 0.42 * env * (0.6 * triangle_wave(phase) + 0.4 * square_soft(phase, 0.5))
    return samples


def main() -> None:
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    audio_dir = os.path.join(root_dir, "assets", "audio")
    targets = {
        "sfx_blip.wav": build_blip(),
        "sfx_sirene.wav": build_sirene(),
        "sfx_win.wav": build_win(),
        "sfx_lose.wav": build_lose(),
    }
    for filename, samples in targets.items():
        out_path = os.path.join(audio_dir, filename)
        write_wav_mono(out_path, samples)
        size_kb = os.path.getsize(out_path) / 1024.0
        print(f"Generated {filename} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
