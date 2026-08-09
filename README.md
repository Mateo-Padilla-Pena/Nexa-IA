# Nexa-IA

Asistente personal local y modular. El LLM solo razona; las acciones pasan por tool calling hacia la API.

## Apps

| App | Puerto | Descripción |
|-----|--------|-------------|
| `apps/api` | 3010 | NestJS + Prisma + SQLite (tasks, reminders, conversations) |
| `apps/assistant-core` | 3011 | Orquestación LLM (Ollama) + tools |
| `apps/voice` | 3012 | Gateway STT/TTS (Nest; no conoce el Core) |
| `apps/voice/engine` | 3013 | Faster Whisper + Kokoro (Python, local) |
| `apps/frontend` | 8085 | Vue 3 chat dark + módulos |

## Requisitos

- Node.js >= 20
- npm
- **Python 3.10+ real** (solo para voz). En Windows: [python.org](https://www.python.org/downloads/) o `winget install Python.Python.3.12`. Desactiva los alias de `python.exe` / `python3.exe` en *Configuración → Aplicaciones → Alias de ejecución* si ves el mensaje de Microsoft Store.
- FFmpeg en el PATH (recomendado para Whisper)
- [Ollama](https://ollama.com) con un modelo que soporte tools (p. ej. `qwen3`)

```bash
ollama pull qwen3
```

## Setup

```bash
npm install
npm run db:migrate
```

Primera vez con voz (crea venv e instala modelos):

```bash
npm run dev:voice-engine
```

## Desarrollo

Abre cada servicio en su propia terminal (Windows Terminal en pestañas, o ventanas `cmd`):

```bash
npm run dev
```

Solo chat sin voz:

```bash
npm run dev:app
```

Todo en una sola terminal (logs mezclados):

```bash
npm run dev:one
```

Abre http://localhost:8085

### Voz en el chat

1. Pulsa el micrófono; habla. El VAD corta al silencio (también puedes pulsar de nuevo).
2. Flujo: audio → Voice STT → `POST /session/turn/stream` → Conversation Manager → TTS stream → autoplay.
3. El Core **no** conoce audio; emite estados de diálogo (`Thinking`, `ExecutingTool`, …).
4. Estados UX: Idle / Listening / Thinking / ExecutingTool / Speaking.
5. Autoplay TTS: `localStorage.nexa.voice.autoplay` (`true` por defecto). Solo suena tras turnos por voz.
6. WS: Core `/session/ws`, Voice `/voice/ws` (audio streaming).

## Arquitectura

```
Usuario → Frontend (SessionController + UxState)
            ├─ texto / eventos ──► Assistant Core (ConversationManager)
            │                              ↓ tools
            │                         API (SQLite + DialogueSession)
            └─ audio → Voice (/speech|/tts|/voice/ws) → engine
```

Sesión conversacional: `POST /session/turn` (o `/session/turn/stream`, WS `/session/ws`).
El Core no conoce audio; el frontend une Voice ↔ Core.

Herramientas MVP: `tasks.*` y `reminders.*`. Cualquier otra capacidad se rechaza en el system prompt.
