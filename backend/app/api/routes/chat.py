import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.dependencies import get_db, get_current_user
from app.models.models import User, ChatSession, ChatMessage
from app.schemas.schemas import ChatRequest, ChatResponse, ChatSessionOut, ChatMessageOut
from app.services.rag_service import retrieve_relevant_chunks, generate_answer

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/", response_model=ChatResponse)
def send_message(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Create or load session
    if payload.session_id:
        session = db.query(ChatSession).filter(
            ChatSession.id == payload.session_id,
            ChatSession.user_id == current_user.id,
        ).first()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
    else:
        session = ChatSession(user_id=current_user.id)
        db.add(session)
        db.commit()
        db.refresh(session)

    # Store user message
    user_msg = ChatMessage(
        session_id=session.id,
        user_id=current_user.id,
        role="user",
        content=payload.message,
    )
    db.add(user_msg)

    # Auto-title first message
    if session.title == "New Chat":
        session.title = payload.message[:80]

    db.commit()

    # RAG retrieval — searches all admin-uploaded docs (shared knowledge base)
    results = retrieve_relevant_chunks(payload.message, db)
    sources = []
    context_chunks = []
    for emb, score in results:
        context_chunks.append(emb.chunk_text)
        sources.append({
            "document_id": emb.document_id,
            "chunk_text": emb.chunk_text[:200],
            "score": round(score, 4),
        })

    # Generate answer
    if context_chunks:
        answer, tokens = generate_answer(payload.message, context_chunks)
    else:
        answer = "I couldn't find information about that in the uploaded documents."
        tokens = 0

    # Store assistant message
    assistant_msg = ChatMessage(
        session_id=session.id,
        user_id=current_user.id,
        role="assistant",
        content=answer,
        sources=sources,
        tokens_used=tokens,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return {"session_id": session.id, "message": assistant_msg}


@router.get("/sessions", response_model=List[ChatSessionOut])
def list_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(ChatSession)
        .filter(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.updated_at.desc())
        .all()
    )


@router.get("/sessions/{session_id}/messages", response_model=List[ChatMessageOut])
def get_messages(
    session_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id, ChatSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    # Ensure messages are always returned in chronological order
    messages = db.query(ChatMessage).filter(
        ChatMessage.session_id == session.id
    ).order_by(ChatMessage.created_at.asc()).all()
    
    return messages


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(
    session_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id, ChatSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    db.delete(session)
    db.commit()
