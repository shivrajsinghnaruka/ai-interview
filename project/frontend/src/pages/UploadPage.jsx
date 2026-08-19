import { useNavigate } from "react-router-dom";
import { useState } from "react";

const BACKEND_URL = "http://localhost:8000";

export default function UploadPage() {

    const navigate = useNavigate();

    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleUploadResume = async (event) => {

        event.preventDefault();

        if (!file) {
            setError("Please choose a PDF resume first.");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        try {

            setLoading(true);
            setError("");

            const response = await fetch(
                `${BACKEND_URL}/upload_resume`,
                {
                    method: "POST",
                    body: formData,
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Resume upload failed."
                );
            }

            console.log("Resume uploaded:", data);
            console.log("Session ID:", data.session_id);

            // Go to interview page
            navigate("/interview", {
                state: {
                    sessionId: data.session_id
                }
            });

        } catch (error) {

            console.error(error);
            setError(error.message);

        } finally {

            setLoading(false);

        }
    };

    return (

        <div className="upload-page">

            <h1>AI Interview Platform</h1>

            <p>
                Upload your resume to begin the interview.
            </p>

            <form
                className="upload-card"
                onSubmit={handleUploadResume}
            >

                <label className="file-picker">

                    <span>
                        Select PDF Resume
                    </span>

                    <input
                        type="file"
                        accept="application/pdf"
                        onChange={(event) =>
                            setFile(
                                event.target.files?.[0] || null
                            )
                        }
                    />

                </label>

                <button
                    type="submit"
                    disabled={loading || !file}
                >
                    {loading
                        ? "Uploading..."
                        : "Upload Resume"}
                </button>

            </form>

            {error && (
                <div className="error-box">
                    {error}
                </div>
            )}

        </div>
    );
}