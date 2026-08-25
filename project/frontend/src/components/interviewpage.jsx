import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import HandleUploadResume from "./resumeupload";
import MainApp from "./mainapp";

const BACKEND_URL = "http://localhost:8000";

function InterviewPage() {

    const { interview_id } = useParams();

    const [loading, setLoading] = useState(true);
    const [active, setActive] = useState(false);
    const [message, setMessage] = useState("");
    const [expiresAt, setExpiresAt] = useState(null);
    const [timeLeft, setTimeLeft] = useState(0);
    // const [resumeUploaded, setResumeUploaded] = useState(false);

    // Check interview link
    useEffect(() => {

        async function checkInterview() {

            try {

                const response = await fetch(
                    `${BACKEND_URL}/access/${interview_id}`
                );

                const data = await response.json();

                if (!response.ok) {

                    setActive(false);
                    setMessage(
                        data.detail || "Interview link is invalid."
                    );

                    return;
                }

                setActive(data.active);
                setMessage(data.message);

                if (data.expires_at) {
                    setExpiresAt(data.expires_at);
                }

            } catch (error) {

                console.error(error);

                setActive(false);
                setMessage(
                    "Unable to connect to interview server."
                );

            } finally {

                setLoading(false);

            }
        }

        checkInterview();

    }, [interview_id]);


    // Timer
    useEffect(() => {

        if (!expiresAt || !active) {
            return;
        }

        function updateTimer() {

            const remaining =
                new Date(expiresAt).getTime() - Date.now();

            if (remaining <= 0) {

                setTimeLeft(0);
                setActive(false);
                setMessage("This interview link has expired.");

                return;
            }

            setTimeLeft(remaining);
        }

        updateTimer();

        const timer = setInterval(
            updateTimer,
            1000
        );

        return () => clearInterval(timer);

    }, [expiresAt, active]);


    // Loading
    if (loading) {

        return (
            <div className="app-shell">

                <main className="chat-card">

                    <h2>
                        Checking interview link...
                    </h2>

                </main>

            </div>
        );
    }


    // Expired / invalid
    if (!active) {

        return (
            <div className="app-shell">

                <main className="chat-card">

                    <h1>
                        "Oops! This link has expired" indicates that the URL you are trying to access is no longer valid, often due to time limits, restricted access, or server issues.
                    </h1>

                    <p>
                        {message}
                    </p>

                </main>

            </div>
        );
    }


    // Convert milliseconds



    // Valid interview
    return (
        <div className="app-shell">

            <main className="chat-card">

                <div className="chat-header">

                    <div>

                        <p className="eyebrow">
                            Candidate Interview
                        </p>

                        <h2>
                            Upload Your Resume
                        </h2>

                    </div>

                    <div className="resume-timer">

                        <p>
                            Resume Upload Time Remaining
                        </p>

                        <h1>
                            {Math.floor(timeLeft / 1000 / 60)}:
                            {Math.floor((timeLeft / 1000) % 60)
                                .toString()
                                .padStart(2, "0")}
                        </h1>

                    </div>

                </div>

                <div className="interview-body">

                    <div className="interview-left">

                        <HandleUploadResume
                            interviewId={interview_id}
                        />

                    </div>

                </div>

            </main>

        </div>
    );
}
export default InterviewPage;