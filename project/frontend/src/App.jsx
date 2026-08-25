import { useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom'
import './App.css'
// import SpeechToText from "./components/stt";
// import TextToSpeech from "./components/tts";
// import Webcame from './components/webcame';
// import HandleUploadResume from './components/resumeupload';
import InterviewPage from "./components/interviewpage";
import AdminPage from "./components/adminepage";
import MainApp from "./components/mainapp";
const BACKEND_URL = 'http://localhost:8000'

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<AdminPage />}
        />

        <Route
          path="/interview/:interview_id"
          element={<InterviewPage />}
        />

        <Route
          path="/ai-interview/:session_id"
          element={<MainApp />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;