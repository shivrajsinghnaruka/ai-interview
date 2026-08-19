from fastapi import WebSocket, WebSocketDisconnect, APIRouter
from deepgram import AsyncDeepgramClient
from deepgram.core.events import EventType
from deepgram.speak.v1.types import SpeakV1Text

import asyncio
import json

router = APIRouter()



async def register_deepgram_tts_handlers(connection,websocket: WebSocket):

    async def on_message(message):

        print("🔥 DEEPGRAM TTS EVENT RECEIVED")
        print("TYPE:", type(message))

       
        if isinstance(message, bytes):

            print(
                "🔊 AUDIO:",
                len(message),
                "bytes"
            )

            await websocket.send_bytes(message)

    

        else:

            message_type = getattr(
                message,
                "type",
                None
            )

            print(
                "📨 TTS EVENT TYPE:",
                message_type
            )

            # Deepgram finished generating audio
            if message_type == "Flushed":

                print("✅ Deepgram finished audio")

                await websocket.send_json({
                    "type": "audio_end"
                })

    connection.on(
        EventType.MESSAGE,
        on_message
    )



# TTS WEBSOCKET


@router.websocket("/ws/{session_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    session_id: str
):

    await websocket.accept()

    print("🟢 TTS WebSocket connected")
    print("Session:", session_id)

    deepgram = AsyncDeepgramClient()

    try:

       
        # CONNECT TO DEEPGRAM TTS
       

        async with deepgram.speak.v1.connect(
            model="aura-2-asteria-en",
            encoding="linear16",
            sample_rate=24000,
        ) as connection:

            
            # REGISTER HANDLER
            

            await register_deepgram_tts_handlers(
                connection,
                websocket
            )

          
            # START LISTENING
           

            listen_task = asyncio.create_task(
                connection.start_listening()
            )

            try:

                while True:

                    
                    # RECEIVE TEXT FROM REACT
                   

                    data = await websocket.receive_text()

                    print("📥 RECEIVED:", data)

                    message = json.loads(data)

                    text = message.get("text")

                    if not text:

                        await websocket.send_json({
                            "type": "error",
                            "content": "No text provided"
                        })

                        continue

                    print("🗣️ TTS TEXT:")
                    print(text)

                    
                    # AUDIO START
                    

                    await websocket.send_json({
                        "type": "audio_start"
                    })

                   
                    # SEND TEXT TO DEEPGRAM
                    

                    await connection.send_text(
                        SpeakV1Text(
                            text=text
                        )
                    )

                    print(
                        "➡️ Text sent to Deepgram"
                    )

                    
                    # FLUSH
                   

                    await connection.send_flush()

                    print(
                        "➡️ Flush sent"
                    )

            except WebSocketDisconnect:

                print(
                    f"🔌 Client disconnected: {session_id}"
                )

            finally:

                
                # STOP LISTENER
               

                listen_task.cancel()

                try:

                    await listen_task

                except asyncio.CancelledError:

                    pass

                
                # CLOSE DEEPGRAM
                

                await connection.send_close()

    except Exception as e:

        print("❌ TTS ERROR:")
        print(type(e))
        print(e)

    finally:

        if websocket.client_state.name != "DISCONNECTED":

            await websocket.close()