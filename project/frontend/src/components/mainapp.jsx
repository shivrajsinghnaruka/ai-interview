import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";

import SpeechToText from "./stt";
import TextToSpeech from "./tts";
import Webcame from "./webcame";
const BACKEND_URL = "http://localhost:8000";

function MainApp() {
    // const [file, setFile] = useState(null)//
    const { session_id } = useParams();
    const [sessionId, setSessionId] = useState(session_id || '');
    // const [sessionId, setSessionId] = useState('')
    const [question, setQuestion] = useState('')
    const [questionNumber, setQuestionNumber] = useState(0)
    const [totalQuestion, setTotalQuestion] = useState(0)
    const [answer, setAnswer] = useState('')
    const [history, setHistory] = useState([])
    const [summary, setSummary] = useState('')
    const [status, setStatus] = useState('Upload your resume to begin the interview.')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    // const [showInterview, setShowInterview] = useState(false) //new
    const audioRef = useRef(null)
    const mediaRecorderRef = useRef(null);
    const streamRef = useRef(null);
    const audioContextRef = useRef(null);
    const sttWsRef = useRef(null);
    const conversationRef = useRef(null);


    useEffect(() => {
        if (conversationRef.current) {
            conversationRef.current.scrollTo({
                top: conversationRef.current.scrollHeight,
                behavior: "smooth",
            });
        }
    }, [history]);

    function getWebSocketUrl(path) {
        const protocol = BACKEND_URL.startsWith('https') ? 'wss' : 'ws';
        return `${protocol}://${BACKEND_URL.replace(/^https?:\/\//, '')}${path}`;
    }

    const interviewStarted = useMemo(() => Boolean(sessionId && question), [sessionId, question])


    async function startInterview() {

        try {
            await document.documentElement.requestFullscreen();
        } catch (error) {
            console.log("Fullscreen failed:", error);
        }
        if (!sessionId) {
            setError('Please upload a resume before starting the interview.')
            return


        }
        try {
            setLoading(true)
            setError('')
            setStatus('Generating the first interview question...')

            const response = await fetch(`${BACKEND_URL}/interview/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ session_id: sessionId }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.detail || 'Unable to start the interview.')
            }

            setQuestion(data.question)

            setQuestionNumber(data.question_number)
            setTotalQuestion(data.total_question)
            console.log("QUESTION RECEIVED:", data.question);

            setHistory((current) => [...current, { role: 'interviewer', content: data.question }])
            setStatus(`Question ${data.question_number} of ${data.total_question}`)
        } catch (err) {
            setError(err.message)
            setStatus('Interview could not be started.')
        } finally {
            setLoading(false)
        }
    }

    async function submitAnswer(event) {
        event.preventDefault()

        if (!answer.trim()) {
            setError('Please enter your answer before submitting.')
            return
        }

        try {
            setLoading(true)
            setError('')
            setStatus('Submitting your answer...')

            const response = await fetch(`${BACKEND_URL}/interview/answer`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ session_id: sessionId, answer }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.detail || 'Unable to submit your answer.')
            }

            setHistory((current) => [...current, { role: 'student', content: answer }])
            setAnswer('')

            if (data.done) {
                setSummary(data.summary)
                setQuestion('')
                setStatus('Interview complete. Here is your summary.')
                return
            }

            setQuestion(data.question)

            setQuestionNumber(data.question_number)
            setTotalQuestion(data.total_question)


            setHistory((current) => [...current, { role: 'interviewer', content: data.question }])
            setStatus(`Question ${data.question_number} of ${data.total_question}`)
        } catch (err) {
            setError(err.message)
            setStatus('Answer submission failed.')
        } finally {
            setLoading(false)
        }
    }



    function resetInterview() {

        setSessionId('')
        setQuestion('')
        setQuestionNumber(0)
        setTotalQuestion(0)
        setAnswer('')
        setHistory([])
        setSummary('')
        setError('')
        setStatus('Upload your resume to begin the interview.')
    }
    function enterFullscreen() {
        const element = document.documentElement;

        if (element.requestFullscreen) {
            element.requestFullscreen();
        }
    }
    return (
        <div className="app-shell">

            <main className="chat-card">

                {/* TOP HEADER */}
                <div className="chat-header">

                    <div>
                        <p className="eyebrow">
                            Interview Flow
                        </p>

                        <h2>
                            Live interview
                        </h2>

                        <p className="session-id">
                            Session ID: {sessionId}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="primary"
                        onClick={startInterview}
                        disabled={!sessionId || loading || interviewStarted}
                    >
                        {loading ? "Starting..." : "Start Interview"}
                    </button>

                </div>


                {/* LEFT + RIGHT */}
                <div className="interview-body">

                    {/* LEFT */}
                    <div className="interview-left">

                        {/* CAMERA */}
                        <div className="camera-box">
                            <Webcame start={interviewStarted} />
                        </div>


                        {/* ANSWER */}
                        <form
                            className="answer-form"
                            onSubmit={submitAnswer}
                        >

                            <div className="answer-box">
                                {answer || "Speak your answer..."}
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

                                        return prev + " " + transcript;
                                    });
                                }}
                            />

                            <TextToSpeech
                                sessionId={sessionId}
                                text={question}
                            />

                        </form>

                    </div>


                    {/* RIGHT */}
                    <div className="interview-right">

                        <p className="question-label">
                            Conversation
                        </p>

                        <div
                            className="conversation-panel"
                            ref={conversationRef}
                        >

                            {history.length === 0 ? (

                                <p className="empty-state">
                                    Your interview conversation will appear here.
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

                    </div>

                </div>


                {/* SUMMARY */}
                {summary && (

                    <section className="summary-panel">

                        <p className="question-label">
                            Interview Summary
                        </p>

                        <div className="summary-box">
                            {summary}
                        </div>

                    </section>

                )}

            </main>

        </div>
    );
}
// return (
//     <div className="app-shell">

//         {/* Upload screen
//         {!showInterview && (
//             <HandleUploadResume
//                 interviewId={interviewId}
//                 onResumeUploaded={onResumeUploaded}
//                 setSessionId={setSessionId}
//                 setHistory={setHistory}
//                 setSummary={setSummary}
//                 setQuestion={setQuestion}
//                 setQuestionNumber={setQuestionNumber}
//                 setTotalQuestion={setTotalQuestion}
//                 setStatus={setStatus}
//                 setError={setError}
//                 loading={loading}
//                 setLoading={setLoading}
//                 setShowInterview={setShowInterview}
//             />
//         )} */}

//         {/* Interview screen */}
//         {/* {showInterview && ( */}
//         <main className="chat-card">

//             {/* TOP HEADER */}
//             <div className="chat-header">

//                 <div>
//                     <p className="eyebrow">Interview Flow</p>
//                     <h2>Live interview</h2>

//                     <p className="session-id">
//                         Session ID: {sessionId}
//                     </p>

//                 </div>


//                 <button
//                     type="button"
//                     className="primary"
//                     onClick={startInterview}
//                     disabled={!sessionId || loading}
//                 >
//                     Start Interview
//                 </button>

//             </div>


//             {/* LEFT + RIGHT */}
//             <div className="interview-body">

//                 {/* ================= LEFT ================= */}
//                 <div className="interview-left">

//                     {/* CAMERA */}
//                     <div className="camera-box">
//                         <Webcame start={interviewStarted} />
//                     </div>

//                     {/* ANSWER */}
//                     <form
//                         className="answer-form"
//                         onSubmit={submitAnswer}
//                     >

//                         <div className="answer-box">
//                             {answer || "Speak your answer..."}
//                         </div>

//                         <button
//                             type="submit"
//                             disabled={
//                                 !interviewStarted ||
//                                 loading ||
//                                 Boolean(summary)
//                             }
//                         >
//                             Submit Answer
//                         </button>

//                         <SpeechToText
//                             onTranscript={(transcript) => {
//                                 setAnswer((prev) => {
//                                     if (!prev.trim()) {
//                                         return transcript;
//                                     }

//                                     return prev + " " + transcript;
//                                 });
//                             }}
//                         />

//                         <TextToSpeech
//                             sessionId={sessionId}
//                             text={question}
//                         />

//                     </form>

//                 </div>


//                 {/* ================= RIGHT ================= */}
//                 <div className="interview-right">

//                     <p className="question-label">
//                         Conversation
//                     </p>

//                     <div
//                         className="conversation-panel"
//                         ref={conversationRef}
//                     >
//                         {history.length === 0 ? (
//                             <p className="empty-state">
//                                 Your interview conversation will appear here.
//                             </p>
//                         ) : (
//                             history.map((item, index) => (
//                                 <div
//                                     key={`${item.role}-${index}`}
//                                     className={`message ${item.role}`}
//                                 >
//                                     <span>
//                                         {item.role === "interviewer"
//                                             ? "Interviewer"
//                                             : "Candidate"}
//                                     </span>

//                                     <p>{item.content}</p>
//                                 </div>
//                             ))
//                         )}
//                     </div>

//                 </div>

//             </div>


//             {/* SUMMARY */}
//             {summary && (
//                 <section className="summary-panel">

//                     <p className="question-label">
//                         Interview Summary
//                     </p>

//                     <div className="summary-box">
//                         {summary}
//                     </div>

//                 </section>
//             )}

//         </main>
//             )
// }

//         </div >
//     );
// }
export default MainApp;