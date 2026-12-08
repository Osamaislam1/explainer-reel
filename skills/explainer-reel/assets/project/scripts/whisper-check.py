# Second, independent voice check: faster-whisper small.en and medium.en on each line.
# Usage: <venv python with faster-whisper> -I scripts/whisper-check.py id [id...]   (run from the project folder; ffmpeg on PATH)
import subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
models = {m: WhisperModel(m, device="cpu", compute_type="int8") for m in ("small.en", "medium.en")}
for i in sys.argv[1:]:
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", f"assets/voice/{i}.wav", "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
    audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0
    for m, model in models.items():
        segs, _ = model.transcribe(audio, beam_size=5, language="en")
        print(f"{i} {m}: " + " ".join(s.text.strip() for s in segs), flush=True)
