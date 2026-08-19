from fastapi import  WebSocket,  APIRouter
from deepgram import AsyncDeepgramClient
from deepgram.core.events import EventType
import asyncio

router = APIRouter()

async def register_deepgram_handlers(connection, websocket: WebSocket):
    """Wires up the Deepgram event handlers for this connection."""

    async def on_message(message):
        print("🔥 DEEPGRAM EVENT RECEIVED")
        print("TYPE:", type(message))
        print("MESSAGE:", message)
        if message.type == "Results":
            transcript = message.channel.alternatives[0].transcript
            if transcript:
                await websocket.send_text(transcript)
                print("📝 Transcript:", transcript)
    connection.on(EventType.MESSAGE, on_message)


@router.websocket("/stt")
async def websocket_endpoint(websocket: WebSocket, sample_rate: int = 16000):
    await websocket.accept()
    deepgram = AsyncDeepgramClient()

    try:
        async with deepgram.listen.v1.connect(
            model="nova-3",
            language="multi",
            punctuate=True,
            interim_results=False,
            encoding="linear16",
            sample_rate=sample_rate,
        ) as connection:

            await register_deepgram_handlers(connection, websocket)
            listen_task = asyncio.create_task(connection.start_listening())

            try:
                while True:
                    data = await websocket.receive_bytes()
                    
                    await connection.send_media(data)
                pass
            finally:
                listen_task.cancel()
    finally:
        if websocket.client_state.name != "DISCONNECTED":
            await websocket.close()