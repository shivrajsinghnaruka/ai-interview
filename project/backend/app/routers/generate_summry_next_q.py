from fastapi import APIRouter
from fastapi import HTTPException
from groq import Groq
from config import MODEL, API_KEY,TOTAL_QUESTION
from routers.session_manager import get_session,SESSIONS
import re
router = APIRouter()

def generate_summary(session_id: str):
    session = get_session(session_id)
    if not session.get("finish"):
        raise HTTPException(status_code=400, detail="Interview not finished yet")

    resume_text = session.get("resume_text", "")
    history = session.get("History", [])

    try:
        client = Groq(api_key=API_KEY)
        prompt = (
            "You are an interviewer. Based on the resume and the conversation history, "
            "generate a concise summary of the interview, highlighting key points and insights. "
            f"Resume:\n{resume_text}\n\nHistory:\n{history}\n\nReturn only the summary."
        )

        response = client.chat.completions.create(
            model=MODEL or "openai/gpt-oss-20b",
            messages=[
                {"role": "system", "content": "You are a helpful interview assistant."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.7,
            max_tokens=200,
            reasoning_format="hidden",
            reasoning_effort="none",
        )

        summary = response.choices[0].message.content.strip()
        if summary:
            return summary
    except Exception:
        pass

    return "No summary available."

    
    
    
    
def ask_next_question(session: dict) -> str:

    if session.get("finish"):
        raise HTTPException(
            status_code=400,
            detail="Interview already finished"
        )

    resume_text = session.get("resume_text", "")
    history = session.get("History", [])

    question_number = (
        session.get("question_count", 0) + 1
    )

    # Format previous conversation clearly
    history_text = "\n".join(
        f"{item['role'].upper()}: {item['content']}"
        for item in history
    )

    if not resume_text.strip():
        raise HTTPException(
            status_code=400,
            detail="Resume text is empty."
        )

    try:

        client = Groq(api_key=API_KEY)

        prompt = f"""
You are a professional technical interviewer.

Generate ONE clear and natural interview question based
STRICTLY on the candidate's resume.

================ RESUME ================
{resume_text}
============== END RESUME ==============


========== PREVIOUS CONVERSATION ==========
{history_text}
============ END CONVERSATION =============


CURRENT QUESTION: {question_number} of {TOTAL_QUESTION}


STRICT RULES:

1. Ask exactly ONE question.

2. The question MUST be based on something explicitly
mentioned in the resume.

3. NEVER invent:
   - projects
   - technologies
   - skills
   - companies
   - internships
   - responsibilities
   - achievements
   - experience

4. Do NOT ask generic questions such as:
   "Tell me about yourself"
   "What are your strengths?"
   "Why should we hire you?"

5. Do NOT mention "the resume" in your question.

6. Do NOT combine multiple questions.

7. Keep the question between 8 and 25 words.

8. Make the question natural for spoken conversation.

9. Do NOT repeat a previous question.

10. Return ONLY the question.

QUESTION PROGRESSION:

Question 1:
Ask about a specific project, internship, or experience
mentioned in the resume.

Question 2:
Ask about a specific technology or skill mentioned
in the resume.

Question 3:
Ask how the candidate used or implemented a
specific technology mentioned in the resume.

Question 4:
Ask a deeper technical question about a specific
project or technology.

Question 5:
Ask a practical problem-solving question related
to a project or technology in the resume.

Question 6:
Ask a final project-based or role-related question
connected to the resume.

The interview must never generate Question 7.


SPECIAL COMMANDS:

If the candidate asks to repeat the previous question,
return exactly:

REPEAT_QUESTION

If the candidate clearly asks to stop the interview,
return exactly:

INTERVIEW_STOPPED


Return ONLY the question,
REPEAT_QUESTION,
or INTERVIEW_STOPPED.
"""

        response = client.chat.completions.create(

            model=MODEL,

            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a concise professional "
                        "technical interviewer. "
                        "Ask one resume-based question at a time."
                    )
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],

            temperature=0.2,
            max_tokens=80,
            reasoning_format="hidden",
            reasoning_effort="none",
        )

        question = ( response.choices[0].message.content.strip())

        if question:
            return question

        raise HTTPException(
            status_code=500,
            detail="LLM returned an empty question."
        )

    except Exception as e:

        print("========== GROQ ERROR ==========")
        print("TYPE:", type(e))
        print("ERROR:", repr(e))
        print("================================")

        raise   





# fro extracting the name form resume ###########################
#---------------------------------------------------##

def extract_name(resume_text):
  client = Groq(api_key=API_KEY)
  
  prompt =f"""
Extract the candidate's full name from the resume.

IMPORTANT:
- Output ONLY the candidate's name.
- Do NOT show your reasoning.
- Do NOT output <think> tags.
- Do NOT explain anything.
- Do NOT output email, phone number, or other information.

RESUME:
{resume_text}"""


  response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": "You extract candidate information from resumes."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0,
        max_tokens=30,
        reasoning_effort="none"
    )
    #used to remove the llm thinking line
  raw = response.choices[0].message.content

  print("========== RAW LLM OUTPUT ==========")
  print(repr(raw))
  print("====================================")

  candidate_name = raw.strip()
  return candidate_name

 