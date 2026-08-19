import { useEffect, useRef, useState } from "react";

export default function Webcam({ start }) {

    const videoRef = useRef(null);

    const [cameraStarted, setCameraStarted] = useState(false);

    const startCamera = async () => {

        try {

            const stream =
                await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true
                });

            videoRef.current.srcObject = stream;
            await videoRef.current.play();

            setCameraStarted(true);

        } catch (error) {

            console.error(
                "Error in accessing camera:",
                error
            );

        }
    };

    const stopCamera = () => {

        if (videoRef.current?.srcObject) {

            videoRef.current.srcObject
                .getTracks()
                .forEach((track) => track.stop());

            videoRef.current.srcObject = null;
        }

        setCameraStarted(false);
    };

    useEffect(() => {

        if (start) {
            startCamera();
        } else {
            stopCamera();
        }

        return () => {
            stopCamera();
        };

    }, [start]);

    return (
        <div>

            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                width="200"
            />

            <p>
                Camera: {cameraStarted ? "ON" : "OFF"}
            </p>

        </div>
    );
}