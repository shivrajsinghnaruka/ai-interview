const DEFAULT_WS_URL = "ws://localhost:8000/ws/interview";

function normalizePayload(payload) {
    if (typeof payload === 'string') {
        try {
            return JSON.parse(payload)
        } catch {
            return payload
        }
    }

    return payload
}

export function createInterviewSocket({
    sessionId,
    url = DEFAULT_WS_URL,
    onOpen,
    onMessage,
    onClose,
    onError,
}) {
    if (!sessionId) {
        throw new Error('sessionId is required to create the interview WebSocket.')
    }

    const socket = new WebSocket(
        `${url}/${encodeURIComponent(sessionId)}`
    );

    const emit = (handler, event, payload) => {
        if (typeof handler === 'function') {
            handler(event, payload)
        }
    }

    socket.addEventListener("open", (event) => {
        console.log("✅ Connected");

        // Temporary test
        socket.send("Hello Backend");

        emit(onOpen, event, { readyState: socket.readyState });
    });

    socket.addEventListener("message", (event) => {

        console.log("Server:", event.data);

        const payload = normalizePayload(event.data);

        emit(onMessage, event, payload);
    });

    socket.addEventListener('close', (event) => {
        emit(onClose, event, { code: event.code, reason: event.reason })
    })

    socket.addEventListener('error', (event) => {
        emit(onError, event, { message: 'Interview WebSocket connection failed.' })
    })

    return {
        socket,
        sendStart() {
            if (socket.readyState !== WebSocket.OPEN) {
                throw new Error('WebSocket is not open yet.')
            }

            socket.send(JSON.stringify({ type: 'start', session_id: sessionId }))
        },
        sendAnswer(answer) {
            if (socket.readyState !== WebSocket.OPEN) {
                throw new Error('WebSocket is not open yet.')
            }

            socket.send(JSON.stringify({ type: 'answer', session_id: sessionId, answer }))
        },
        close() {
            socket.close()
        },
    }
}

export default createInterviewSocket
