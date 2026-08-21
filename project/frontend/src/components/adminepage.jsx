import { useState } from "react";

const BACKEND_URL = "http://localhost:8000";

function AdminPage() {

    const [duration, setDuration] = useState(30);
    const [interviewLink, setInterviewLink] = useState("");
    const [expiresAt, setExpiresAt] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function createInterviewLink() {

        if (duration <= 0) {
            setError("Duration must be greater than 0 minutes.");
            return;
        }

        try {

            setLoading(true);
            setError("");
            setInterviewLink("");
            setExpiresAt("");

            const response = await fetch(
                `${BACKEND_URL}/access/create`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        duration_minutes: duration
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Unable to create interview link."
                );
            }

            const link =
                `${window.location.origin}/interview/${data.interview_id}`;

            setInterviewLink(link);
            setExpiresAt(data.expires_at);

        } catch (error) {

            console.error(error);
            setError(error.message);

        } finally {

            setLoading(false);

        }
    }


    function copyLink() {

        navigator.clipboard.writeText(interviewLink);

    }


    return (
        <div className="app-shell">

            <main className="chat-card">

                <div className="chat-header">

                    <div>
                        <p className="eyebrow">
                            Admin Panel
                        </p>

                        <h2>
                            Create Interview
                        </h2>

                        <p>
                            Generate a time-limited interview link
                            for a candidate.
                        </p>
                    </div>

                </div>


                <div className="interview-body">

                    <div className="interview-left">

                        <label>
                            Interview Duration
                        </label>

                        <input
                            type="number"
                            min="1"
                            value={duration}
                            onChange={(e) =>
                                setDuration(Number(e.target.value))
                            }
                        />

                        <p>
                            Duration: {duration} minutes
                        </p>


                        <button
                            type="button"
                            className="primary"
                            onClick={createInterviewLink}
                            disabled={loading}
                        >
                            {loading
                                ? "Creating..."
                                : "Generate Interview Link"
                            }
                        </button>


                        {error && (
                            <p>
                                ❌ {error}
                            </p>
                        )}

                    </div>


                    {interviewLink && (

                        <div className="interview-right">

                            <p className="question-label">
                                Interview Created
                            </p>


                            <div className="summary-box">

                                <p>
                                    <strong>
                                        Interview Link:
                                    </strong>
                                </p>

                                <p>
                                    {interviewLink}
                                </p>


                                <p>
                                    <strong>
                                        Expires:
                                    </strong>
                                </p>

                                <p>
                                    {new Date(
                                        expiresAt
                                    ).toLocaleString()}
                                </p>


                                <button
                                    type="button"
                                    onClick={copyLink}
                                >
                                    Copy Link
                                </button>

                            </div>

                        </div>

                    )}

                </div>

            </main>

        </div>
    );
}

export default AdminPage;