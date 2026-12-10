"""Insert pickup recordings (re-recorded missing lines) into a raw voiceover.

Usage: python3 -I tools/splice_vo.py <episode_audio_dir>
Reads  <dir>/splice.json:
  {"source": "vo_raw.m4a",
   "inserts": [{"file": "vo_pickup.m4a", "from": 1.9, "to": 5.09,   # pickup interval (s)
                "at": 100.9, "win": 0.2, "pad": 0.15, "why": "..."}]}
"at" is moved to the quietest 20 ms point within +-win in the main take, so the splice lands in a pause.
Each inserted piece gets "pad" seconds of silence on both sides and 10 ms fades.
Writes <dir>/vo_spliced.wav (48 kHz mono) and prints where each insert landed (raw time -> spliced time).
"""
import json, os, subprocess, sys, wave
import numpy as np

SR = 48000
d = sys.argv[1]
cfg = json.load(open(os.path.join(d, "splice.json")))


def load(name):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(d, name), "-ac", "1", "-ar", str(SR),
                        "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def quietest(a, t, win, frame=0.02, hop=0.005):
    best, bt = 1e9, t
    for c in np.arange(t - win, t + win, hop):
        s = a[int(c * SR): int((c + frame) * SR)]
        e = float((s ** 2).mean()) if len(s) else 1e9
        if e < best:
            best, bt = e, c + frame / 2
    return bt


def faded(s):
    f = int(0.01 * SR)
    s = s.copy()
    ramp = np.linspace(0, 1, f, dtype=np.float32)
    s[:f] *= ramp
    s[-f:] *= ramp[::-1]
    return s


main = load(cfg["source"])
cache = {}
ins = []
for it in cfg["inserts"]:
    p = cache.setdefault(it["file"], load(it["file"]))
    at = quietest(main, it["at"], it.get("win", 0.2))
    piece = faded(p[int(it["from"] * SR): int(it["to"] * SR)])
    pad = np.zeros(int(it.get("pad", 0.15) * SR), np.float32)
    ins.append((at, np.concatenate([pad, piece, pad]), it.get("why", "")))
ins.sort(key=lambda x: x[0])

out, cur, shift = [], 0, 0.0
for at, piece, why in ins:
    i = int(at * SR)
    out.append(faded(main[cur:i]) if cur else main[:i])
    out.append(piece)
    print(f"insert '{why}' at raw {at:.3f}s -> spliced {at + shift:.3f}s, +{len(piece) / SR:.2f}s")
    shift += len(piece) / SR
    cur = i
out.append(faded(main[cur:]))
y = np.concatenate(out)
with wave.open(os.path.join(d, "vo_spliced.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
print("duration", round(len(y) / SR, 2))
