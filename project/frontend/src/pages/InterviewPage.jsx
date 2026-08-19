import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

import SpeechToText from "../components/stt";
import TextToSpeech from "../components/tts";
import Webcame from "../components/webcame";

import "../App.css";

const BACKEND_URL = "http://localhost:8000";

export default function InterviewPage() {

    const location = useLocation();

    // Get session ID from UploadPage
    const sessionId = location.state?.sessionId;

    const [question, setQuestion] = useState("");
    const [questionNumber, setQuestionNumber] = useState(0);
    const [totalQuestion, setTotalQuestion] = useState(0);

    const [answer, setAnswer] = useState("");
    const [history, setHistory] = useState([]);
    const [summary, setSummary] = useState("");

    const [status, setStatus] = useState(
        "Resume uploaded. Start the interview when you are ready."
    );

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    /*
     * Interview is considered started
     * only when sessionId AND question exist.
     */
    const interviewStarted = useMemo(
        () => Boolean(sessionId && question),
        [sessionId, question]
    );


    // =========================
    // START INTERVIEW
    // =========================

    async function startInterview() {

        if (!sessionId) {

            setError(
                "Please upload a resume before starting the interview."
            );

            return;
        }

        try {

            setLoading(true);
            setError("");

            setStatus(
                "Generating the first interview question..."
            );

            const response = await fetch(
                `${BACKEND_URL}/interview/start`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        session_id: sessionId
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.detail ||
                    "Unable to start the interview."
                );
            }

            setQuestion(data.question);

            setQuestionNumber(
                data.question_number
            );

            setTotalQuestion(
                data.total_question
            );

            setHistory((current) => [
                ...current,
                {
                    role: "interviewer",
                    content: data.question
                }
            ]);

            setStatus(
                `Question ${data.question_number} of ${data.total_question}`
            );

        } catch (err) {

            setError(err.message);

            setStatus(
                "Interview could not be started."
            );

        } finally {

            setLoading(false);

        }
    }


    // =========================
    // SUBMIT ANSWER
    // =========================

    async function submitAnswer(event) {

        event.preventDefault();

        if (!answer.trim()) {

            setError(
                "Please enter your answer before submitting."
            );

            return;
        }

        try {

            setLoading(true);
            setError("");

            setStatus(
                "Submitting your answer..."
            );

            const response = await fetch(
                `${BACKEND_URL}/interview/answer`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        session_id: sessionId,
                        answer: answer
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.detail ||
                    "Unable to submit your answer."
                );
            }

            // Add candidate answer to history
            setHistory((current) => [
                ...current,
                {
                    role: "student",
                    content: answer
                }
            ]);

            setAnswer("");


            // Interview finished
            if (data.done) {

                setSummary(data.summary);

                setQuestion("");

                setStatus(
                    "Interview complete. Here is your summary."
                );

                return;
            }


            // Next question
            setQuestion(data.question);

            setQuestionNumber(
                data.question_number
            );

            setTotalQuestion(
                data.total_question
            );


            setHistory((current) => [
                ...current,
                {
                    role: "interviewer",
                    content: data.question
                }
            ]);

            setStatus(
                `Question ${data.question_number} of ${data.total_question}`
            );

        } catch (err) {

            setError(err.message);

            setStatus(
                "Answer submission failed."
            );

        } finally {

            setLoading(false);

        }
    }


    // =========================
    // INTERVIEW UI
    // =========================

    return (

        <div className="app-shell">

            <main className="chat-card">
                <p>
                    Session ID: {sessionId}
                </p>

                <div className="chat-header">

                    <div>

                        <p className="eyebrow">
                            Interview Flow
                        </p>

                        <h2>
                            Live interview
                        </h2>

                    </div>


                    <button
                        type="button"
                        className="primary"
                        onClick={startInterview}
                        disabled={!sessionId || loading}
                    >
                        Start Interview
                    </button>


                    <Webcame
                        start={interviewStarted}
                    />

                </div>


                {/* QUESTION */}

                <div className="question-panel">

                    <p className="question-label">
                        Current Question
                    </p>

                    <div className="question-box">

                        {question ||
                            'Press "Start Interview" to generate the first question.'}

                    </div>

                </div>


                {/* ERROR */}

                {error ? (

                    <div className="error-box">
                        {error}
                    </div>

                ) : null}


                {/* STATUS */}

                <div className="status-box">

                    <strong>
                        Status
                    </strong>

                    <p>
                        {status}
                    </p>

                </div>


                {/* CONVERSATION */}

                <div className="conversation-panel">

                    {history.length === 0 ? (

                        <p className="empty-state">

                            Your interview conversation
                            will appear here.

                        </p>

                    ) : (

                        history.map((item, index) => (

                            <div
                                key={`${item.role}-${index}`}
                                className={`message ${item.role}`}
                            >

                                <span>

                                    {item.role === "interviewer"
                                        ? "Interviewer"
                                        : "Candidate"}

                                </span>

                                <p>
                                    {item.content}
                                </p>

                            </div>

                        ))

                    )}

                </div>


                {/* ANSWER */}

                <form
                    className="answer-form"
                    onSubmit={submitAnswer}
                >

                    <div className="answer-box">

                        {answer ||
                            "Speak your answer..."}

                    </div>


                    <button
                        type="submit"
                        disabled={
                            !interviewStarted ||
                            loading ||
                            Boolean(summary)
                        }
                    >
                        Submit Answer
                    </button>


                    <SpeechToText
                        onTranscript={(transcript) => {

                            setAnswer((prev) => {

                                if (!prev.trim()) {
                                    return transcript;
                                }

                                return (
                                    prev +
                                    " " +
                                    transcript
                                );

                            });

                        }}
                    />


                    <TextToSpeech
                        sessionId={sessionId}
                        text={question}
                    />

                </form>


                {/* SUMMARY */}

                {summary ? (

                    <section className="summary-panel">

                        <p className="question-label">
                            Interview Summary
                        </p>

                        <div className="summary-box">

                            {summary}

                        </div>

                    </section>

                ) : null}

            </main>

        </div>
    );
}