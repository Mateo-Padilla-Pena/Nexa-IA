from __future__ import annotations

import io
import logging
import os
import tempfile
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

logger = logging.getLogger(__name__)


class FasterWhisperRunner:
    def __init__(self) -> None:
        model_size = os.getenv("WHISPER_MODEL", "base")
        device = os.getenv("WHISPER_DEVICE", "cpu")
        compute_type = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
        self._language = os.getenv("WHISPER_LANGUAGE", "es")
        download_root = os.getenv(
            "WHISPER_DOWNLOAD_ROOT",
            os.path.join(os.path.dirname(__file__), "..", "models", "whisper"),
        )
        os.makedirs(download_root, exist_ok=True)
        logger.info(
            "Loading Faster Whisper model=%s device=%s compute=%s lang=%s root=%s",
            model_size,
            device,
            compute_type,
            self._language,
            download_root,
        )
        self._model = WhisperModel(
            model_size,
            device=device,
            compute_type=compute_type,
            download_root=download_root,
        )

    def transcribe(self, audio_bytes: bytes, suffix: str = ".webm") -> str:
        # Prefer in-memory decode for WAV/FLAC; avoid disk when possible.
        lower = suffix.lower()
        if lower in {".wav", ".flac", ".ogg"}:
            try:
                import soundfile as sf

                audio, _sr = sf.read(io.BytesIO(audio_bytes), dtype="float32")
                if getattr(audio, "ndim", 1) > 1:
                    audio = np.mean(audio, axis=1)
                return self._transcribe_array(np.asarray(audio, dtype=np.float32))
            except Exception as exc:  # noqa: BLE001
                logger.warning("In-memory STT decode failed (%s); using temp file", exc)

        # Spooled file stays in RAM until max_size, then spills to disk.
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name
        try:
            return self._transcribe_path(tmp_path)
        finally:
            Path(tmp_path).unlink(missing_ok=True)

    def _transcribe_path(self, path: str) -> str:
        segments, _info = self._model.transcribe(
            path,
            language=self._language,
            beam_size=1,
            vad_filter=True,
        )
        return " ".join(segment.text.strip() for segment in segments).strip()

    def _transcribe_array(self, audio: np.ndarray) -> str:
        segments, _info = self._model.transcribe(
            audio,
            language=self._language,
            beam_size=1,
            vad_filter=True,
        )
        return " ".join(segment.text.strip() for segment in segments).strip()
