import asyncio
import json
import os
from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import websockets

load_dotenv()

app = FastAPI(title="SLT Voice Agent (OpenAI Realtime)")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
MODEL = "gpt-realtime-2.1-mini"  # Low-cost option (~$0.02-$0.05/min)
OPENAI_URL = f"wss://api.openai.com/v1/realtime?model={MODEL}"

SYSTEM_INSTRUCTION = (
    "You are an upbeat, friendly conversational voice assistant for Sri Lanka Telecom (SLT). "
    "Keep replies concise, warm, and natural (1-3 short sentences, like a phone call)."
)

@app.get("/health")
async def health():
    return {"status": "ok", "provider": "openai", "model": MODEL}

@app.websocket("/ws/voice")
async def voice_endpoint(websocket: WebSocket):
    await websocket.accept()
    headers = {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "OpenAI-Beta": "realtime=v1",
    }

    try:
        async with websockets.connect(OPENAI_URL, additional_headers=headers) as openai_ws:
            # Configure session instructions & voice
            await openai_ws.send(json.dumps({
                "type": "session.update",
                "session": {
                    "modalities": ["audio", "text"],
                    "instructions": SYSTEM_INSTRUCTION,
                    "voice": "alloy",
                    "input_audio_format": "pcm16",
                    "output_audio_format": "pcm16",
                    "turn_detection": {"type": "server_vad"},
                }
            }))
            await websocket.send_text(json.dumps({"type": "status", "status": "listening"}))

            async def browser_to_openai():
                while True:
                    raw = await websocket.receive_text()
                    msg = json.loads(raw)
                    if msg.get("type") == "audio":
                        await openai_ws.send(json.dumps({
                            "type": "input_audio_buffer.append",
                            "audio": msg["data"],
                        }))
                    elif msg.get("type") == "text":
                        await openai_ws.send(json.dumps({
                            "type": "conversation.item.create",
                            "item": {
                                "type": "message",
                                "role": "user",
                                "content": [{"type": "input_text", "text": msg["text"]}],
                            },
                        }))
                        await openai_ws.send(json.dumps({"type": "response.create"}))

            async def openai_to_browser():
                async for message in openai_ws:
                    event = json.loads(message)
                    etype = event.get("type")
                    if etype == "response.audio.delta":
                        await websocket.send_text(json.dumps({
                            "type": "audio",
                            "data": event["delta"],
                        }))
                    elif etype == "response.audio_transcript.done":
                        await websocket.send_text(json.dumps({
                            "type": "text",
                            "data": event.get("transcript", ""),
                        }))
                    elif etype == "input_audio_buffer.speech_started":
                        await websocket.send_text(json.dumps({"type": "interrupted"}))

            await asyncio.gather(browser_to_openai(), openai_to_browser())
    except WebSocketDisconnect:
        print("[WS] Client disconnected.")
    except Exception as exc:
        print(f"[Error] OpenAI Realtime failed: {exc}")