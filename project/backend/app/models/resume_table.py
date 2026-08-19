from sqlalchemy  import TIMESTAMP,Column,Integer,String,DateTime,Text,func
from database import Base

class resume_table(Base):
 __tablename__ = "resumetable"
 id = Column(Integer,primary_key = True,index =True)
 session_id = Column(String(100),unique=True,nullable =False,index =True)
 candidate_name = Column(String(100))
 resume_text =Column(Text, nullable =False)
 created_at =Column(DateTime,server_default=func.now())