import os
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.environ.get("GROQ_API_KEY")
MODEL = os.environ.get("MODEL")
TOTAL_QUESTION = int(os.environ.get("NUMBER_OF_QUESTION", "6"))
#OREIGN = os.environ.get("CORE_OREGINE", "http://localhost:5173")
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

DEEPGRAM_API_KEY = os.environ.get("DEEPGRAM_API_KEY")
DEEPGRAM_MODEL_text_to_speech = os.environ.get("DEEPGRAM_MODEL_text_to_speech")
DEEPGRAM_MODEL_speech_to_text = os.environ.get("DEEPGRAM_MODEL_speech_to_text")
DATABASE_URL = os.environ.get("DATABASE_URL") 