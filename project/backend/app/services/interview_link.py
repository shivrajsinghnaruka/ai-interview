from fastapi import APIRouter,HTTPException
from datetime import datetime,timedelta,timezone
import uuid
from pydantic import BaseModel
router = APIRouter(
    prefix="/access",
    tags=["Interview Access"]
)

INTERVIEW ={}
class interview_request(BaseModel):
    duration_minutes :int
    
#____________________________________________________________________________________________
#-----------------------------for creating link----------------------------------------------
#______________________________________________________________________________________________
@router.post("/create")
async def create_interview_link(req:interview_request):
    
    if req.duration_minutes <=0:
        raise HTTPException(
            status_code=400,
            detail = "Duration must be greater then zero miniute"
        )
    interview_id = str(uuid.uuid4())
     
    expire_at  = datetime.now(timezone.utc) +timedelta(minutes = req.duration_minutes)
    
    INTERVIEW[interview_id] = {
        "created_at":datetime.now(timezone.utc),
        "expires_at" :expire_at,
        "active" :True ,}
    
    return{
        "interview_id":interview_id,
        "expires_at" : expire_at.isoformat(),
        
    }
    
#_________________________________________________________________________________________________
#-----------------------------------for checking that it expire or not ------------------###
#_________________________________________________________________________________________________    
@router.get("/{interview_id}")
async def chack_interview_link(interview_id:str):
    if interview_id  not in INTERVIEW:
        raise HTTPException(
            status_code=404,
            detail="interview not found"
        )
    interview =    INTERVIEW[interview_id]
    
    
    if datetime.now(timezone.utc) >= interview["expires_at"]:
        interview["active"]= False
        return{
            "active":False,
            "message":"this enterview link is expired"
        }
    return {
        "active": True,
        "message": "Interview link is valid",
        "expires_at": interview["expires_at"].isoformat()
    }
    
    
    
    
    
    
    
def validate_interview(interview_id: str):

    if interview_id not in INTERVIEW:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    interview = INTERVIEW[interview_id]

    if datetime.now(timezone.utc) >= interview["expires_at"]:

        interview["active"] = False

        raise HTTPException(
            status_code=403,
            detail="Interview link has expired"
        )

    if not interview["active"]:
        raise HTTPException(
            status_code=403,
            detail="Interview link is inactive"
        )

    return interview