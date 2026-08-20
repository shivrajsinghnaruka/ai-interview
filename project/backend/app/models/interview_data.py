from sqlalchemy import  String,JSON,DateTime,Integer,Column
from database import Base

class interviewdata_(Base):
    __tablename__ ="interview_data"
    id = Column(Integer,primary_key=True,index=True)
    session_id = Column(String(100),unique=True,nullable=False,index=True) 
    candidate_name = Column(String(100))
    conversation = Column(JSON)
    interview_start = Column(DateTime)
    interview_end = Column(DateTime)
    