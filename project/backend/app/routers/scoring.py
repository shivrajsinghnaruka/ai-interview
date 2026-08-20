from fastapi import APIRouter
from config import API_KEY,MODEL
from groq import Groq
import json

app = APIRouter()


def scoring_interview(History):


    interview_text = ""

    question_number = 1

    for turn in History:

        if turn["role"] == "interviewer":
            interview_text += f"\nQuestion {question_number}:\n"
            interview_text += turn["content"] + "\n"

        elif turn["role"] == "student":
            interview_text += "Candidate Answer:\n"
            interview_text += turn["content"] + "\n"
            question_number += 1

    print(interview_text)
    
    try:
        client =  Groq(api_key =API_KEY)
        
        prompt = f"""
You are an expert technical interview evaluator.

Evaluate the candidate's performance based ONLY on the interview
conversation provided below.

For every interviewer question, evaluate the corresponding
candidate answer.

Evaluate based on:

1. Correctness
2. Relevance
3. Completeness
4. Technical depth
5. Clarity

Give every valid answer a score from 0 to 10.

Scoring:
9-10 = Excellent
7-8 = Good
5-6 = Average
3-4 = Weak
0-2 = Very poor

IMPORTANT:
- Compare each answer with its corresponding question.
- Do not judge an answer without considering its question.
- Do not give a high score just because an answer is long.
- Do not penalize a short answer if it is correct.
- Ignore "repeat the question" and "end session" commands.
- Do not invent information.
- Calculate the final score as the arithmetic average of
  all valid answer scores.

Return ONLY valid JSON.

Format:

{{
    "question_scores": [
        {{
            "question_number": 1,
            "score": 7,
            "feedback": "Brief reason for the score."
        }}
    ],
    "final_score": 7.5,
    "overall_feedback": "Brief overall assessment."
}}

INTERVIEW CONVERSATION:

{interview_text}
"""
        response = client.chat.completions.create(
            model =MODEL,
            messages=[
                {
                    "role":"system",
                    "content":"you are an expert technical interview evaluator"
                },
                {
                    "role":"user",
                    "content":prompt
                }
            ],
            temperature= 0,
            max_tokens =1500,
            reasoning_format="hidden",
            reasoning_effort="none",
        
        )
        result = response.choices[0].message.content.strip()

        print("========== INTERVIEW SCORE ==========")
        print(repr(result))
        print("=====================================")

        score_data = json.loads(result)
        return score_data
    
    except Exception as e:
    
            print("========== GROQ ERROR ==========")
            print("TYPE:", type(e))
            print("ERROR:", repr(e))
            print("================================")
    
            raise  