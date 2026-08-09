from __future__ import annotations

import io
import logging
import os
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

from tts.sanitize import sanitize_for_speech

logger = logging.getLogger(__name__)

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
ONNX_URL = (
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/"
    "model-files-v1.0/kokoro-v1.0.onnx"
)
VOICES_URL = (
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/"
    "model-files-v1.0/voices-v1.0.bin"
)


class KokoroRunner:
    def __init__(self) -> None:
        # Spanish female default (Nexa). Other ES voices: em_alex, em_santa.
        self._voice = os.getenv("KOKORO_VOICE", "ef_dora")
        self._lang = os.getenv("KOKORO_LANG", "es")
        self._sample_rate = 24000
        self._kokoro = None
        self._load()

    def _download(self, url: str, dest: Path) -> None:
        if dest.exists() and dest.stat().st_size > 0:
            return
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(dest.suffix + ".part")
        logger.info("Downloading %s → %s", url, dest)
        urllib.request.urlretrieve(url, tmp)
        tmp.replace(dest)

    def _ensure_models(self) -> tuple[Path, Path]:
        onnx_path = MODELS_DIR / "kokoro-v1.0.onnx"
        voices_path = MODELS_DIR / "voices-v1.0.bin"
        self._download(ONNX_URL, onnx_path)
        self._download(VOICES_URL, voices_path)
        return onnx_path, voices_path

    def _load(self) -> None:
        from kokoro_onnx import Kokoro

        onnx_path, voices_path = self._ensure_models()
        logger.info(
            "Loading Kokoro ONNX model=%s voices=%s voice=%s lang=%s",
            onnx_path,
            voices_path,
            self._voice,
            self._lang,
        )
        self._kokoro = Kokoro(str(onnx_path), str(voices_path))

    def synthesize(self, text: str) -> bytes:
        waveform, sample_rate = self._synthesize_waveform(text)
        buffer = io.BytesIO()
        sf.write(
            buffer,
            waveform,
            int(sample_rate or self._sample_rate),
            format="WAV",
        )
        return buffer.getvalue()

    def synthesize_pcm_chunks(
        self, text: str, chunk_samples: int = 4800
    ):
        """Yield (pcm_s16le_bytes, sample_rate) frames for progressive playback."""
        waveform, sample_rate = self._synthesize_waveform(text)
        pcm = np.clip(waveform, -1.0, 1.0)
        pcm_i16 = (pcm * 32767.0).astype(np.int16)
        sr = int(sample_rate or self._sample_rate)
        for start in range(0, len(pcm_i16), chunk_samples):
            frame = pcm_i16[start : start + chunk_samples]
            yield frame.tobytes(), sr

    def _synthesize_waveform(self, text: str) -> tuple[np.ndarray, int]:
        assert self._kokoro is not None
        cleaned = sanitize_for_speech(text)
        if not cleaned:
            raise ValueError("Nothing left to speak after sanitizing text")

        samples, sample_rate = self._kokoro.create(
            cleaned,
            voice=self._voice,
            lang=self._lang,
            speed=1.0,
        )
        waveform = np.asarray(samples, dtype=np.float32)
        if waveform.size == 0:
            raise RuntimeError("Kokoro produced empty audio")
        return waveform, int(sample_rate or self._sample_rate)
