
from typing import Literal
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

#importing routers

from routers.upload_resume import router as upload_resume
from routers.generate_summry_next_q import (
    router as interview_router,
    ask_next_question,
    generate_summary,
)


from routers.session_manager import get_session, SESSIONS
from config import ALLOWED_ORIGINS, TOTAL_QUESTION
from services.resume_parser import extract_text_from_pdf
""" from services.websocket import router as websocket_router """
from services.websocketstt import router as websocketstt_router

from services.websockettts import router as tts_router
#----------------------------------------------------------------------------
from models.interview_data import interviewdata_  #######to store thr coversation od table
from database import SessionLocal
from datetime import datetime
from routers.generate_summry_next_q import extract_name
#------------------------------------------------------------------------------------
#for calculating score 
from routers.scoring import scoring_interview
from models.score import scoring_data
#---------------------------------------
from services.interview_link import router as interview_access_router
app = FastAPI()
app.include_router(upload_resume)
""" app.include_router(websocket_router) """
app.include_router(interview_router)
app.include_router(websocketstt_router)
app.include_router(tts_router)
  # Include the Deepgram TTS router
  
app.include_router(interview_access_router)
app.add_middleware(  # this is for connecting to ui
    CORSMiddleware,
    allow_credentials=True,
    allow_headers=["*"],
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
)
 # this is for connecting to ui


class StartInterviewRequest(BaseModel):
    session_id: str


class QuestionResponse(BaseModel):
    session_id: str
    answer: str


class ChatTurn(BaseModel):
    role: Literal["interviewer", "student"]





#code for starting interview with sension id we provide  above 
@app.post("/interview/start")
def interviewstart(req: StartInterviewRequest):
    session = SESSIONS.get(req.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session["interview_start"] = datetime.now()
    first_question = ask_next_question(session)
 

    session["History"].append({"role": "interviewer", "content": first_question})
    session["question_count"] += 1

    return {
        "question": first_question,
        "question_number": session["question_count"],
        "total_question": TOTAL_QUESTION,
        "finished": session["finish"],
       
        
       
    }


def answer_question(session_id: str, answer: str):
    session = get_session(session_id)
    session["History"].append({"role": "student", "content": answer})
    clean_answer = answer.strip().lower().rstrip(".")
    if clean_answer =="end session":
       session["question_count"] =TOTAL_QUESTION
    if session["question_count"] >= TOTAL_QUESTION:
        session["finish"] = True
        session["interview_end"] = datetime.now()
        #----------for scroing------#
        score_data = scoring_interview(session["History"])
        session["final_score"] = score_data["final_score"]
        print("========== FINAL SCORE ==========")
        print(session["final_score"])
        print("=================================")
        
        #--------------suggestion----------------#
        
        if session["final_score"] >= 9:
         suggestion = "Strongly Recommended"
        elif session["final_score"] >= 7:
         suggestion = "Recommended"
        elif session["final_score"]>= 5:
         suggestion = "Borderline"
        else:
         suggestion = "Not Recommended"
         
         
         
        #_____________________________________________#
        #----------store the interviewdata------#
        db = SessionLocal()
        try:
         interview_record = interviewdata_(
          session_id =session_id,
          candidate_name =session["candidate_name"],
          conversation = session["History"],
          interview_start = session["interview_start"],
          interview_end = session["interview_end"] 
          
)
         db.add(interview_record)
         db.commit()
         db.refresh(interview_record)
        except Exception as e:

   
         db.rollback()

         raise HTTPException(
               status_code=500,
               detail="Failed to store resume in database."
           )
        finally:
           db.close() 
           
        #_________________________-_______________________#   
        #------------storing score_sheet------#
        db = SessionLocal()
        try:
         scoring_record = scoring_data(
            session_id = session_id,
            candidate_name =session["candidate_name"],
            score = session["final_score"],
            chat_feedback = score_data,
            suggestion = suggestion )
         db.add(scoring_record)
         db.commit()
         db.refresh(scoring_record)
        

        except Exception as e:
          db.rollback()

          raise HTTPException(
        status_code=500,
        detail="Failed to store scoring data."
    )

        finally:
         db.close()
        
      #---------------------------------------------------------#  
        summary = generate_summary(session_id)
        
        return {
            "done": True,
            "summary": summary,
        }

    next_question = ask_next_question(session)
    
    filename = f"question_{session['question_count'] + 1}.mp3"


    session["History"].append({
        "role": "interviewer",
        "content": next_question,
    })

    session["question_count"] += 1
    
    return {
        "question": next_question,
        "question_number": session["question_count"],
        "total_question": TOTAL_QUESTION,
        "finished": session["finish"],
        
    }
    



def get_summary(session_id: str):   
    session = get_session(session_id)
    if not session.get("finish"):
        raise HTTPException(status_code=400, detail="Interview not finished yet")

    summary = generate_summary(session_id)
    return {"summary": summary}
def history_to_message(history):

    messages=[]

    for turn in history:

        role = (
            "assistant"
            if turn["role"]=="interviewer"
            else "user"
        )

        messages.append({
            "role":role,
            "content":turn["content"]
        })

    return messages

@app.post("/interview/answer")
def submit_answer(req: QuestionResponse):

    return answer_question(
        req.session_id,
        req.answer
    )
@app.get("/interview/{session_id}/summary")
def summary(session_id: str):
    return get_summary(session_id)
