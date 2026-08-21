from fastapi import APIRouter, File, HTTPException, UploadFile,Form
from services.resume_parser import extract_text_from_pdf
import uuid
from routers.session_manager import SESSIONS
from models.resume_table import resume_table
from routers.generate_summry_next_q import extract_name
from services.interview_link import create_interview_link,chack_interview_link
from services.interview_link import validate_interview
from database import SessionLocal

router = APIRouter()

@router.post("/upload_resume")
async def upload_resume( interview_id: str = Form(...),file: UploadFile = File(...)):
    print("1. Request received")
    validate_interview(interview_id)
    filename = (file.filename or "").lower()
    is_pdf = file.content_type == "application/pdf" or filename.endswith(".pdf")

    if not is_pdf:
        raise HTTPException(status_code=400, detail="No resume uploaded")

    file_bytes = await file.read()
    try:
        resume_text = extract_text_from_pdf(file_bytes)
        candidate_name = extract_name(resume_text)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    session_id = str(uuid.uuid4())
    
    SESSIONS[session_id] = {
        "resume_text": resume_text,
        "candidate_name": candidate_name,
        "History": [],
        "question_count": 0,
        "finish": False,
    }
    db = SessionLocal()
    try:
     resume_record =  resume_table(
            session_id =session_id,
            candidate_name = candidate_name,
            resume_text =resume_text
        )
     db.add(resume_record)
     db.commit()
     db.refresh(resume_record)
    except Exception as e:

        db.rollback()

        print("========== DATABASE ERROR ==========")
        print(type(e))
        print(repr(e))
        print("===================================")

        raise HTTPException(
            status_code=500,
            detail="Failed to store resume in database."
        )
    finally:
        db.close()
        
    return {"session_id": session_id}

