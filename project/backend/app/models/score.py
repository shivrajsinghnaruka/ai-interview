from sqlalchemy import String,JSON,Column,Float,Integer
from database import Base

class scoring_data(Base):
    __tablename__ = "scoring_sheet"
    id = Column(Integer,primary_key=True,index =True)
    session_id = Column(String,unique=True,nullable=False,index=True)
    candidate_name = Column(String(100))
    score = Column(Float,nullable =False)
    chat_feedback =Column(JSON)
    suggestion =Column(String(100))
    