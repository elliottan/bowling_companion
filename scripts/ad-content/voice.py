"""Speaks the ad voiceover lines with Kokoro, an open text-to-speech model.

record.mjs runs this once before recording, with a JSON list on stdin:
[{"text": "...", "out": "/path/to/line.wav"}, ...]
(a line may carry its own "speed"; ADS_TTS_SPEED is the rest's; a line with
"outs" instead of "out" is said in one breath and cut at its pauses into
one clip per path) and reads back one JSON object per line on stdout: {"out": ..., "seconds": ...}.
A clip that already exists is measured, not spoken again.

Setup, once (the model is Apache 2.0, so the voice can run in paid ads):
    python3 -m venv ~/.headpin-tts
    ~/.headpin-tts/bin/pip install kokoro-onnx soundfile
    curl -L -o kokoro-v1.0.onnx https://huggingface.co/fastrtc/kokoro-onnx/resolve/main/kokoro-v1.0.onnx
    curl -L -o voices-v1.0.bin https://huggingface.co/fastrtc/kokoro-onnx/resolve/main/voices-v1.0.bin
then point ADS_TTS_PYTHON at that venv's python and ADS_TTS_MODELS at the
folder holding the two files.
"""

import itertools
import json
import os
import sys

import soundfile as sf

models = os.environ["ADS_TTS_MODELS"]
voice = os.environ.get("ADS_TTS_VOICE", "af_heart")
speed = float(os.environ.get("ADS_TTS_SPEED", "1.0"))
lines = json.load(sys.stdin)

import numpy as np

kokoro = None


def trim(samples, rate):
    """Cuts the model's own silence off both ends, so the timeline's pause is
    the only pause: a little air is kept before the first sound and after the
    last, where a breath or a final consonant fades."""
    env = np.abs(samples)
    loud = np.where(env > env.max() * 0.02)[0]
    if len(loud) == 0:
        return samples
    out = samples[max(loud[0] - int(0.03 * rate), 0): loud[-1] + int(0.08 * rate)].copy()
    # A short fade at each end, so a cut between two run-on words can't click.
    f = min(int(0.01 * rate), len(out) // 2)
    out[:f] *= np.linspace(0, 1, f)
    out[len(out) - f:] *= np.linspace(1, 0, f)
    return out


def split(samples, rate, n, weights):
    """Cuts one passage into n clips, one per phrase, so a sentence said in
    one breath can be laid over several beats. Each cut goes in the pause
    nearest to where that phrase should end by its share of the time
    (a stop consonant leaves a gap too, so the longest gaps are not enough)."""
    hop = int(0.01 * rate)
    frames = np.array([np.abs(samples[i:i + hop]).max() for i in range(0, len(samples) - hop, hop)])
    quiet = frames < frames.max() * 0.06
    runs, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if start > 0 and i - start >= 2:
                runs.append((start, i))
            start = None
    loud = np.where(~quiet)[0]
    first, last = loud[0], loud[-1]
    total = sum(weights)
    wants, done = [], 0
    for w in weights[:-1]:
        done += w
        wants.append(first + (last - first) * done / total)
    inner = [r for r in runs if r[1] < last]
    # Kokoro runs some commas straight on with no pause, so the quietest
    # dips between words are candidates too, counted as a 10 ms pause.
    smooth = np.convolve(frames, np.ones(5) / 5, mode="same")
    for i in range(first + 5, last - 5):
        if smooth[i] == smooth[i - 5:i + 6].min() and not any(a - 2 <= i <= b + 2 for a, b in inner):
            inner.append((i, i + 1))
    inner.sort()
    if len(inner) < n - 1:
        raise SystemExit(f"found {len(inner)} pauses, wanted {n - 1}")
    # The set of pauses, in order, closest to where the phrases should end; a
    # comma's pause is longer than a consonant's gap, so each 10 ms of pause
    # counts as 30 ms closer.
    cost = lambda combo: sum(abs((a + b) / 2 - w) - 3 * (b - a) for (a, b), w in zip(combo, wants))
    cuts = min(itertools.combinations(inner, n - 1), key=cost)
    bounds = [0] + [((a + b) // 2) * hop for a, b in cuts] + [len(samples)]
    return [samples[bounds[i]:bounds[i + 1]] for i in range(n)]


for line in lines:
    outs = line.get("outs", [line["out"]] if "out" in line else [])
    if not all(os.path.exists(o) for o in outs):
        if kokoro is None:
            from kokoro_onnx import Kokoro

            kokoro = Kokoro(
                os.path.join(models, "kokoro-v1.0.onnx"),
                os.path.join(models, "voices-v1.0.bin"),
            )
        samples, rate = kokoro.create(line["text"], voice=voice, speed=line.get("speed", speed), lang="en-us")
        parts = [samples]
        if len(outs) > 1:
            # Each phrase said alone gives its length, which says where in the
            # whole breath it should end better than its letters do.
            weights = [len(trim(kokoro.create(p, voice=voice, speed=line.get("speed", speed), lang="en-us")[0], rate)) for p in line["phrases"]]
            parts = split(samples, rate, len(outs), weights)
        for o, part in zip(outs, parts):
            sf.write(o, trim(part, rate), rate)
    for o in outs:
        info = sf.info(o)
        print(json.dumps({"out": o, "seconds": round(info.frames / info.samplerate, 3)}))
