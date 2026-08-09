from __future__ import annotations

import logging
import os
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, Field

from stt.faster_whisper_runner import FasterWhisperRunner
from tts.kokoro_runner import KokoroRunner

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [voice-engine] %(levelname)s %(message)s",
)
logger = logging.getLogger("voice-engine")

app = FastAPI(title="Nexa Voice Engine", version="0.1.0")

stt_runner: FasterWhisperRunner | None = None
tts_runner: KokoroRunner | None = None


class TtsRequest(BaseModel):
    text: str = Field(min_length=1)


def _suffix_from_filename(name: str | None) -> str:
    if not name or "." not in name:
        return ".webm"
    return "." + name.rsplit(".", 1)[-1].lower()


@app.on_event("startup")
def startup() -> None:
    global stt_runner, tts_runner
    logger.info("Starting voice engine on port %s", os.getenv("ENGINE_PORT", "3013"))
    stt_runner = FasterWhisperRunner()
    tts_runner = KokoroRunner()
    logger.info("Models ready")


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "stt": stt_runner is not None,
        "tts": tts_runner is not None,
    }


@app.post("/internal/stt")
async def internal_stt(audio: UploadFile = File(...)) -> dict[str, str]:
    if stt_runner is None:
        raise HTTPException(status_code=503, detail="STT model not loaded")

    data = await audio.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty audio")

    try:
        text = stt_runner.transcribe(
            data,
            suffix=_suffix_from_filename(audio.filename),
        )
    except Exception as exc:  # noqa: BLE001
        logger.exception("STT failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return {"text": text}


@app.post("/internal/tts")
async def internal_tts(body: TtsRequest) -> Response:
    if tts_runner is None:
        raise HTTPException(status_code=503, detail="TTS model not loaded")

    try:
        wav = tts_runner.synthesize(body.text.strip())
    except Exception as exc:  # noqa: BLE001
        logger.exception("TTS failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return Response(content=wav, media_type="audio/wav")


@app.post("/internal/tts/stream")
async def internal_tts_stream(body: TtsRequest) -> StreamingResponse:
    """Stream raw PCM s16le chunks (progressive playback)."""
    if tts_runner is None:
        raise HTTPException(status_code=503, detail="TTS model not loaded")

    try:
        chunks = list(tts_runner.synthesize_pcm_chunks(body.text.strip()))
    except Exception as exc:  # noqa: BLE001
        logger.exception("TTS stream failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    if not chunks:
        raise HTTPException(status_code=500, detail="Empty TTS stream")

    sample_rate = chunks[0][1]

    def generate():
        for pcm, _sr in chunks:
            yield len(pcm).to_bytes(4, "little") + pcm

    return StreamingResponse(
        generate(),
        media_type="application/octet-stream",
        headers={
            "X-Sample-Rate": str(sample_rate),
            "X-Audio-Format": "s16le",
            "X-Channels": "1",
        },
    )
