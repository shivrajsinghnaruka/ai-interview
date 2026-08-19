from fastapi import HTTPException

SESSIONS = {}

def get_session(session_id: str):
    session = SESSIONS.get(session_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return session