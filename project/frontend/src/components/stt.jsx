import { useRef, useState } from "react";

const BACKEND_URL = "http://localhost:8000";

function getWebSocketUrl(path) {
    const protocol = BACKEND_URL.startsWith("https") ? "wss" : "ws";

    return `${protocol}://${BACKEND_URL.replace(
        /^https?:\/\//,
        ""
    )}${path}`;
}

export default function SpeechToText({ onTranscript }) {
    const [recording, setRecording] = useState(false);

    const sttWsRef = useRef(null);
    const streamRef = useRef(null);
    const audioContextRef = useRef(null);
    const processorRef = useRef(null);

    async function initSttWebSocket(sampleRate) {
        const ws = new WebSocket(
            getWebSocketUrl(`/stt?sample_rate=${sampleRate}`)
        );

        ws.binaryType = "arraybuffer";

        ws.onopen = () => {
            console.log("✅ STT WebSocket Connected");
        };

        ws.onmessage = (event) => {
            const transcript = event.data;

            console.log("📝 Transcript:", transcript);

            if (transcript && transcript.trim()) {
                onTranscript(transcript.trim());
            }
        };

        ws.onerror = (error) => {
            console.error("❌ STT WebSocket Error:", error);
        };

        ws.onclose = () => {
            console.log("🔌 STT WebSocket Closed");
        };

        sttWsRef.current = ws;

        // Wait until WebSocket is connected
        await new Promise((resolve, reject) => {
            ws.onopen = () => {
                console.log("✅ STT WebSocket Connected");
                resolve();
            };

            ws.onerror = (error) => {
                reject(error);
            };
        });
    }

    async function startRecording() {
        try {
            const stream =
                await navigator.mediaDevices.getUserMedia({
                    audio: {
                        channelCount: 1,
                        sampleRate: 16000,
                    },
                });

            streamRef.current = stream;

            const audioContext = new AudioContext({
                sampleRate: 16000,
            });

            audioContextRef.current = audioContext;

            console.log(
                "🎧 Actual sample rate:",
                audioContext.sampleRate
            );

            await initSttWebSocket(audioContext.sampleRate);

            const source =
                audioContext.createMediaStreamSource(stream);

            const processor =
                audioContext.createScriptProcessor(
                    4096,
                    1,
                    1
                );

            processorRef.current = processor;

            const gain = audioContext.createGain();

            gain.gain.value = 0;

            processor.onaudioprocess = (event) => {
                const input =
                    event.inputBuffer.getChannelData(0);

                const pcm16 = floatTo16BitPCM(input);

                if (
                    sttWsRef.current &&
                    sttWsRef.current.readyState ===
                    WebSocket.OPEN
                ) {
                    sttWsRef.current.send(
                        pcm16.buffer
                    );
                }
            };

            source.connect(processor);
            processor.connect(gain);
            gain.connect(audioContext.destination);

            setRecording(true);

            console.log("🎤 Recording started");
        } catch (error) {
            console.error(
                "❌ Recording error:",
                error
            );
        }
    }

    function floatTo16BitPCM(float32Array) {
        const buffer = new Int16Array(
            float32Array.length
        );

        for (
            let i = 0;
            i < float32Array.length;
            i++
        ) {
            let s = Math.max(
                -1,
                Math.min(1, float32Array[i])
            );

            buffer[i] =
                s < 0
                    ? s * 0x8000
                    : s * 0x7fff;
        }

        return buffer;
    }

    function stopRecording() {
        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current = null;
        }

        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        if (streamRef.current) {
            streamRef.current
                .getTracks()
                .forEach((track) => track.stop());

            streamRef.current = null;
        }

        if (sttWsRef.current) {
            sttWsRef.current.close();
            sttWsRef.current = null;
        }

        setRecording(false);

        console.log("⏹ Recording stopped");
    }

    return (
        <div className="recording-controls">
            {!recording ? (
                <button
                    type="button"
                    onClick={startRecording}
                >
                    🎤 Start Recording
                </button>
            ) : (
                <button
                    type="button"
                    onClick={stopRecording}
                >
                    ⏹ Stop Recording
                </button>
            )}
        </div>
    );
}