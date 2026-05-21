from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.dependencies import get_db, get_current_admin
from app.models.models import User, Document, AuditLog
from app.schemas.schemas import UserOut, AdminUserUpdate, DocumentOut

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return db.query(User).all()


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: str,
    payload: AdminUserUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()


@router.get("/documents", response_model=List[DocumentOut])
def list_all_documents(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return db.query(Document).all()


@router.get("/stats")
def stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    from app.models.models import ChatSession, ChatMessage, Embedding
    from sqlalchemy import func

    # Basic counts
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()
    total_docs = db.query(Document).count()
    ready_docs = db.query(Document).filter(Document.status == "ready").count()
    failed_docs = db.query(Document).filter(Document.status == "failed").count()
    processing_docs = db.query(Document).filter(Document.status == "processing").count()
    total_sessions = db.query(ChatSession).count()
    total_messages = db.query(ChatMessage).count()
    total_embeddings = db.query(Embedding).count()

    # Storage
    storage_result = db.query(func.sum(Document.file_size_bytes)).scalar()
    total_storage_bytes = int(storage_result or 0)

    # Role breakdown
    admin_count = db.query(User).filter(User.role == "admin").count()
    user_count = db.query(User).filter(User.role == "user").count()

    # Doc type breakdown
    doc_types_raw = db.query(Document.file_type, func.count(Document.id)).group_by(Document.file_type).all()
    doc_type_counts = {ft: cnt for ft, cnt in doc_types_raw}

    # Chunk breakdown per doc
    doc_chunk_info = db.query(
        Document.id,
        Document.original_filename,
        Document.file_type,
        Document.file_size_bytes,
        Document.status,
        Document.chunk_count,
        Document.created_at,
    ).order_by(Document.created_at.desc()).all()

    docs_detail = [
        {
            "id": r.id,
            "name": r.original_filename,
            "type": r.file_type,
            "size_bytes": r.file_size_bytes,
            "status": r.status,
            "chunks": r.chunk_count,
            "uploaded_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in doc_chunk_info
    ]

    # Recent users (last 5)
    recent_users_raw = db.query(User).order_by(User.created_at.desc()).limit(5).all()
    recent_users = [
        {
            "id": u.id,
            "name": u.full_name or u.email.split("@")[0],
            "email": u.email,
            "role": u.role,
            "is_active": u.is_active,
            "joined": u.created_at.isoformat() if u.created_at else None,
        }
        for u in recent_users_raw
    ]

    return {
        "overview": {
            "total_users": total_users,
            "active_users": active_users,
            "total_documents": total_docs,
            "ready_documents": ready_docs,
            "failed_documents": failed_docs,
            "processing_documents": processing_docs,
            "total_sessions": total_sessions,
            "total_messages": total_messages,
            "total_embeddings": total_embeddings,
            "total_storage_bytes": total_storage_bytes,
        },
        "user_roles": {"admin": admin_count, "user": user_count},
        "doc_types": doc_type_counts,
        "documents": docs_detail,
        "recent_users": recent_users,
    }
