import { useState } from "react";


const BACKEND_URL = "http://localhost:8000";

export default function HandleUploadResume({
    interviewId,
    // onResumeUploaded,
    // setSessionId,
    // setHistory,
    // setSummary,
    // setQuestion,
    // setQuestionNumber,
    // setTotalQuestion,
    // setStatus,
    // setError,
    // loading,
    // setLoading,
    // setShowInterview
}) {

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
        formData.append("interview_id", interviewId);

        formData.append("file", file);

        try {

            setLoading(true);
            setError("");
            // setStatus("Uploading resume...");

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

            // Receive session ID from FastAPI
            // setSessionId(data.session_id);
            console.log(
                "Resume uploaded:",
                data.session_id
            );
            window.open(
                `/ai-interview/${data.session_id}`,
                "_blank"
            );
            // if (onResumeUploaded) {
            //     onResumeUploaded();
            // }
            // setShowInterview(true);
            // // Reset interview data
            // setHistory([]);
            // setSummary("");
            // setQuestion("");
            // setQuestionNumber(0);
            // setTotalQuestion(0);

            // setStatus(
            //     "Resume uploaded. Start the interview when you are ready."
            // );

        } catch (err) {
            console.error(
                "Resume upload error:",
                err
            );
            setError(err.message);
            // setStatus("Resume upload failed.");

        } finally {

            setLoading(false);

        }
    };

    return (
        <form
            className="upload-card"
            onSubmit={handleUploadResume}
        >

            <label className="file-picker">

                <span>Select PDF Resume</span>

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

            <div className="toolbar">

                <button
                    type="submit"
                    disabled={loading || !file}
                >
                    {loading
                        ? "Working..."
                        : "Upload Resume"}
                </button>

            </div>

        </form>
    );
}