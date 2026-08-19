import { useEffect, useRef } from "react";

export default function TextToSpeech({ sessionId, text }) {

  const ttsAudioContextRef = useRef(null);
  const nextAudioTimeRef = useRef(0);
  const ttsWsRef = useRef(null);


  // =====================================
  // LINEAR16 PLAYBACK
  // =====================================

  function playLinear16Chunk(arrayBuffer) {

    if (!ttsAudioContextRef.current) {
      ttsAudioContextRef.current =
        new AudioContext({
          sampleRate: 24000,
        });
    }

    const audioContext =
      ttsAudioContextRef.current;

    const pcm16 =
      new Int16Array(arrayBuffer);

    const float32 =
      new Float32Array(pcm16.length);

    for (let i = 0; i < pcm16.length; i++) {

      float32[i] =
        pcm16[i] < 0
          ? pcm16[i] / 32768
          : pcm16[i] / 32767;
    }

    const audioBuffer =
      audioContext.createBuffer(
        1,
        float32.length,
        24000
      );

    audioBuffer
      .getChannelData(0)
      .set(float32);

    const source =
      audioContext.createBufferSource();

    source.buffer = audioBuffer;

    source.connect(
      audioContext.destination
    );

    const currentTime =
      audioContext.currentTime;

    if (
      nextAudioTimeRef.current <
      currentTime
    ) {
      nextAudioTimeRef.current =
        currentTime;
    }

    source.start(
      nextAudioTimeRef.current
    );

    nextAudioTimeRef.current +=
      audioBuffer.duration;
  }


  // =====================================
  // TTS WEBSOCKET
  // =====================================

  useEffect(() => {

    if (!sessionId) {
      return;
    }

    console.log(
      "🔊 Opening TTS WebSocket:",
      sessionId
    );

    const ws = new WebSocket(
      `ws://localhost:8000/ws/${sessionId}`
    );

    ws.binaryType = "arraybuffer";


    // =================================
    // CONNECTED
    // =================================

    ws.onopen = () => {

      console.log(
        "🔊 TTS WebSocket connected"
      );

    };


    // =================================
    // MESSAGE
    // =================================

    ws.onmessage = async (event) => {

      // -------------------------------
      // TEXT / JSON MESSAGE
      // -------------------------------

      if (
        typeof event.data === "string"
      ) {

        const data =
          JSON.parse(event.data);


        if (data.type === "audio_start") {

          console.log(
            "🔊 Audio started"
          );

          nextAudioTimeRef.current = 0;

          if (!ttsAudioContextRef.current) {

            ttsAudioContextRef.current =
              new AudioContext({
                sampleRate: 24000,
              });
          }

          if (
            ttsAudioContextRef.current.state ===
            "suspended"
          ) {

            await ttsAudioContextRef.current
              .resume();
          }

          return;
        }


        if (data.type === "audio_end") {

          console.log(
            "🔊 Audio ended"
          );

          return;
        }


        if (data.type === "error") {

          console.error(
            "❌ TTS Error:",
            data.content
          );

          return;
        }
      }


      // -------------------------------
      // LINEAR16 AUDIO
      // -------------------------------

      if (
        event.data instanceof ArrayBuffer
      ) {

        console.log(
          "🔊 PCM chunk:",
          event.data.byteLength,
          "bytes"
        );

        playLinear16Chunk(
          event.data
        );

        return;
      }


      // -------------------------------
      // BLOB FALLBACK
      // -------------------------------

      if (
        event.data instanceof Blob
      ) {

        const arrayBuffer =
          await event.data.arrayBuffer();

        playLinear16Chunk(
          arrayBuffer
        );
      }
    };


    // =================================
    // ERROR
    // =================================

    ws.onerror = (error) => {

      console.error(
        "❌ TTS WebSocket error:",
        error
      );

    };


    // =================================
    // CLOSED
    // =================================

    ws.onclose = () => {

      console.log(
        "🔌 TTS WebSocket closed"
      );

    };


    ttsWsRef.current = ws;


    // =================================
    // CLEANUP
    // =================================

    return () => {

      console.log(
        "🧹 Closing TTS WebSocket"
      );

      ws.close();

      ttsWsRef.current = null;

    };

  }, [sessionId]);


  // =====================================
  // SEND QUESTION TO TTS
  // =====================================

  useEffect(() => {

    if (!text) {
      return;
    }

    if (
      !ttsWsRef.current ||
      ttsWsRef.current.readyState !==
      WebSocket.OPEN
    ) {

      console.log(
        "⏳ TTS WebSocket not ready"
      );

      return;
    }

    console.log(
      "🗣️ Sending question to TTS:",
      text
    );

    ttsWsRef.current.send(
      JSON.stringify({
        text: text
      })
    );

  }, [text]);


  return null;
}